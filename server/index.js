"use strict";

/**
 * strapi-plugin-avdeb server: the three AVDEB custom fields, the admin preview and product search
 * routes, and (unless `renderHtml: false`) the rendered `html` on every AVDEB value in Content API
 * responses.
 *
 * Settings come from config/plugins.(js|ts) → avdeb.config, falling back to the AVDEB_SECRET_KEY
 * and AVDEB_REF_CODE environment variables. The secret key stays on the server.
 */

const FIELDS = ["products", "product", "button"];
const TYPE_BY_FIELD = { products: "avdebProducts", product: "avdebProduct", button: "avdebButton" };
const UID_PREFIX = "plugin::avdeb.";
const READ_ACTIONS = new Set(["findOne", "findFirst", "findMany"]);

let runtimeModule = null;
const loadRuntime = () => (runtimeModule ??= import("../src/runtime.js"));

/** True when a content type or component (recursively) has an AVDEB field. */
function usesAvdeb(strapi, schema, seen = new Set()) {
	if (!schema || seen.has(schema.uid)) return false;
	seen.add(schema.uid);
	for (const attr of Object.values(schema.attributes ?? {})) {
		if (typeof attr.customField === "string" && attr.customField.startsWith(UID_PREFIX)) return true;
		if (attr.type === "component" && usesAvdeb(strapi, strapi.components[attr.component], seen)) return true;
		if (attr.type === "dynamiczone" && (attr.components ?? []).some((c) => usesAvdeb(strapi, strapi.components[c], seen))) return true;
	}
	return false;
}

const service = ({ strapi }) => {
	let instance = null;
	let avdebModels = null;

	async function runtime() {
		if (!instance) {
			const { createAvdeb } = await loadRuntime();
			const config = strapi.config.get("plugin::avdeb") ?? {};
			instance = createAvdeb(config, {
				log: { info: (m) => strapi.log.info(`[avdeb] ${m}`), warn: (m) => strapi.log.warn(`[avdeb] ${m}`) },
			});
		}
		return instance;
	}

	return {
		runtime,

		/** Content types whose entries can contain AVDEB values (also through components). */
		models() {
			if (!avdebModels) {
				avdebModels = new Set(Object.values(strapi.contentTypes).filter((ct) => usesAvdeb(strapi, ct)).map((ct) => ct.uid));
			}
			return avdebModels;
		},

		/** Adds freshly rendered `html` to every AVDEB value in a document service result. */
		async addHtml(result) {
			if (!result || typeof result !== "object") return result;
			const { findBlocks } = await loadRuntime();
			const blocks = findBlocks(result);
			if (!blocks.length) return result;
			const avdeb = await runtime();
			await Promise.all(
				blocks.map(async (node) => {
					node.html = await avdeb.block(node);
				}),
			);
			return result;
		},

		async status() {
			const avdeb = await runtime();
			const config = strapi.config.get("plugin::avdeb") ?? {};
			return {
				secretKey: Boolean(avdeb.settings.apiKey),
				keyProblem: avdeb.settings.keyProblem ?? null,
				refCode: await avdeb.ref(),
				renderHtml: config.renderHtml !== false,
				cacheMinutes: avdeb.settings.cacheMinutes,
				warnings: avdeb.settings.warnings,
				stats: await avdeb.stats(),
			};
		},
	};
};

/** Accepts only what the stored value can hold, and types it from the field it came from. */
function cleanValue(field, value) {
	const out = {};
	if (value && typeof value === "object" && !Array.isArray(value)) {
		for (const [k, v] of Object.entries(value)) {
			if (k === "html" || k === "_type") continue;
			if (v === null || ["string", "number", "boolean"].includes(typeof v)) out[k] = v;
		}
	}
	out._type = TYPE_BY_FIELD[field] ?? "avdebProducts";
	return out;
}

const controller = ({ strapi }) => {
	const svc = () => strapi.plugin("avdeb").service("avdeb");
	return {
		/** POST /avdeb/preview { field, value } → { html } */
		async preview(ctx) {
			const { field, value } = ctx.request.body ?? {};
			if (!FIELDS.includes(field)) return ctx.badRequest("field must be products, product or button");
			const avdeb = await svc().runtime();
			ctx.body = { html: await avdeb.block(cleanValue(field, value)) };
		},

		/** GET /avdeb/search?q= → { products: [{ handle, title, image, price, creator, url }] } */
		async search(ctx) {
			const q = String(ctx.query.q ?? "").trim().slice(0, 100);
			if (q.length < 2) {
				ctx.body = { products: [] };
				return;
			}
			const avdeb = await svc().runtime();
			const d = await avdeb.data({ url: q, source: "search", limit: 8 });
			ctx.body = {
				products: d.products.map((p, i) => ({
					handle: p.handle,
					title: d.cards[i]?.title ?? p.title,
					image: d.cards[i]?.image ?? p.image,
					price: d.cards[i]?.price ?? "",
					creator: d.cards[i]?.creator ?? "",
				})),
				error: d.error,
			};
		},

		/** GET /avdeb/status → key, referral code and cache status for the settings page. */
		async status(ctx) {
			ctx.body = await svc().status();
		},

		/** POST /avdeb/refresh → drops every cached product query. */
		async refresh(ctx) {
			const avdeb = await svc().runtime();
			await avdeb.refresh();
			ctx.body = await svc().status();
		},
	};
};

const adminRoute = (method, path, handler) => ({
	method,
	path,
	handler: `avdeb.${handler}`,
	config: { policies: ["admin::isAuthenticatedAdmin"] },
});

module.exports = {
	register({ strapi }) {
		strapi.customFields.register(
			FIELDS.map((name) => ({ name, plugin: "avdeb", type: "json", inputSize: { default: 12, isResizable: false } })),
		);

		// Content API reads get the rendered HTML; the admin never does, so
		// `html` is never saved back into an entry.
		strapi.documents.use(async (context, next) => {
			const result = await next();
			if (!READ_ACTIONS.has(context.action)) return result;
			const config = strapi.config.get("plugin::avdeb") ?? {};
			if (config.renderHtml === false) return result;
			const ctx = strapi.requestContext.get();
			if (ctx?.state?.route?.info?.type !== "content-api") return result;
			const svc = strapi.plugin("avdeb").service("avdeb");
			if (!svc.models().size) return result;
			try {
				return await svc.addHtml(result);
			} catch (error) {
				strapi.log.warn(`[avdeb] rendering products failed: ${error instanceof Error ? error.message : error}`);
				return result;
			}
		});
	},

	bootstrap() {},

	destroy() {},

	config: {
		default: { renderHtml: true },
		validator(config) {
			if (config.apiKey !== undefined && typeof config.apiKey !== "string") throw new Error("avdeb: apiKey must be a string");
			if (config.refCode !== undefined && typeof config.refCode !== "string") throw new Error("avdeb: refCode must be a string");
		},
	},

	routes: {
		admin: {
			type: "admin",
			routes: [
				adminRoute("POST", "/preview", "preview"),
				adminRoute("GET", "/search", "search"),
				adminRoute("GET", "/status", "status"),
				adminRoute("POST", "/refresh", "refresh"),
			],
		},
	},

	controllers: { avdeb: controller },
	services: { avdeb: service },
	contentTypes: {},
	policies: {},
	middlewares: {},
};
