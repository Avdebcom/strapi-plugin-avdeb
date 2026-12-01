import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

import { fakeApi } from "./helpers.js";

const require = createRequire(import.meta.url);
const plugin = require("../server/index.js");

/** Just enough of Strapi for the plugin: custom fields, document middlewares, request context. */
function fakeStrapi({ config = { refCode: "ABC12345" }, routeType = "content-api" } = {}) {
	const fields = [];
	const middlewares = [];
	const services = {};
	const strapi = {
		customFields: { register: (f) => fields.push(...f) },
		documents: { use: (m) => middlewares.push(m) },
		requestContext: { get: () => ({ state: { route: { info: { type: routeType } } } }) },
		config: { get: (k) => (k === "plugin::avdeb" ? config : undefined) },
		log: { info() {}, warn() {} },
		contentTypes: {
			"api::article.article": { uid: "api::article.article", attributes: { title: { type: "string" }, sections: { type: "dynamiczone", components: ["blocks.avdeb"] } } },
			"api::page.page": { uid: "api::page.page", attributes: { title: { type: "string" } } },
		},
		components: {
			"blocks.avdeb": { uid: "blocks.avdeb", attributes: { products: { type: "json", customField: "plugin::avdeb.products" } } },
		},
		plugin: () => ({ service: () => services.avdeb, controller: () => services.controller }),
	};
	services.avdeb = plugin.services.avdeb({ strapi });
	services.controller = plugin.controllers.avdeb({ strapi });
	plugin.register({ strapi });
	return { strapi, fields, middlewares, service: services.avdeb, controller: services.controller };
}

async function withFetch(fn) {
	const api = fakeApi();
	const original = globalThis.fetch;
	globalThis.fetch = api.fetch;
	try {
		return await fn(api);
	} finally {
		globalThis.fetch = original;
	}
}

const doc = () => ({
	documentId: "a",
	title: "Post",
	sections: [{ __component: "blocks.avdeb", id: 1, products: { _type: "avdebProducts", _key: "k", url: "keychain", html: "<b>stale</b>" } }],
});

test("registers three JSON custom fields", () => {
	const { fields } = fakeStrapi();
	assert.deepEqual(
		fields.map((f) => [f.name, f.plugin, f.type]),
		[
			["products", "avdeb", "json"],
			["product", "avdeb", "json"],
			["button", "avdeb", "json"],
		],
	);
});

test("finds content types that use AVDEB fields through components and dynamic zones", () => {
	const { service } = fakeStrapi();
	assert.deepEqual([...service.models()], ["api::article.article"]);
});

test("Content API reads get freshly rendered html", () =>
	withFetch(async () => {
		const { middlewares } = fakeStrapi();
		const result = await middlewares[0]({ action: "findMany", uid: "api::article.article" }, async () => [doc()]);
		const html = result[0].sections[0].products.html;
		assert.match(html, /^<section class="avdeb/);
		assert.match(html, /\?ref=ABC12345/);
	}));

test("admin reads, writes and renderHtml: false are left alone", () =>
	withFetch(async (api) => {
		const admin = fakeStrapi({ routeType: "admin" });
		const a = await admin.middlewares[0]({ action: "findOne" }, async () => doc());
		assert.equal(a.sections[0].products.html, "<b>stale</b>");

		const write = fakeStrapi();
		const w = await write.middlewares[0]({ action: "update" }, async () => doc());
		assert.equal(w.sections[0].products.html, "<b>stale</b>");

		const off = fakeStrapi({ config: { renderHtml: false } });
		const o = await off.middlewares[0]({ action: "findMany" }, async () => [doc()]);
		assert.equal(o[0].sections[0].products.html, "<b>stale</b>");
		assert.equal(api.calls.length, 0);
	}));

test("preview controller renders a cleaned value typed by its field", () =>
	withFetch(async (api) => {
		const { controller } = fakeStrapi();
		const ctx = { request: { body: { field: "product", value: { _type: "avdebButton", product: "https://avdeb.com/store/cat-sticker/", html: "x", nested: { a: 1 } } } } };
		await controller.preview(ctx);
		assert.match(ctx.body.html, /avdeb--single/);
		assert.equal(new URL(api.calls[0].url).searchParams.get("handle"), "cat-sticker");

		const bad = { request: { body: { field: "nope" } }, badRequest: (m) => (bad.error = m) };
		await controller.preview(bad);
		assert.match(bad.error, /field must be/);
	}));

test("search controller returns cards with handles", () =>
	withFetch(async () => {
		const { controller } = fakeStrapi();
		const ctx = { query: { q: "sticker" } };
		await controller.search(ctx);
		assert.equal(ctx.body.products[0].handle, "cat-sticker");
		assert.equal(ctx.body.products[0].title, "Cat Sticker");
		const short = { query: { q: "a" } };
		await controller.search(short);
		assert.deepEqual(short.body, { products: [] });
	}));

test("status reports the referral code and cache", () =>
	withFetch(async () => {
		const { controller } = fakeStrapi();
		const ctx = {};
		await controller.status(ctx);
		assert.equal(ctx.body.secretKey, false);
		assert.equal(ctx.body.refCode, "ABC12345");
		assert.equal(ctx.body.renderHtml, true);
		assert.equal(typeof ctx.body.stats.cachedQueries, "number");
	}));
