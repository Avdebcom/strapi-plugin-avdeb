/**
 * strapi-plugin-avdeb admin: three custom fields (AVDEB products, AVDEB product, AVDEB button) with
 * a live preview of the real products, and a settings page with the key status.
 *
 * Plain ESM with React.createElement (no JSX, no build step); Strapi's admin bundler compiles it.
 */

import { Cursor, ShoppingCart, Store } from "@strapi/icons";

const PLUGIN_ID = "avdeb";

const FIELDS = [
	{
		name: "products",
		label: "AVDEB products",
		description: "A grid, carousel or list of AVDEB products: a creator's shop, a category, a search or the newest.",
		icon: Store,
	},
	{
		name: "product",
		label: "AVDEB product",
		description: "One featured AVDEB product, searchable right in the editor.",
		icon: ShoppingCart,
	},
	{
		name: "button",
		label: "AVDEB button",
		description: "A referral button to any avdeb.com page.",
		icon: Cursor,
	},
];

export default {
	register(app) {
		app.registerPlugin({ id: PLUGIN_ID, name: "AVDEB Products" });

		for (const f of FIELDS) {
			app.customFields.register({
				name: f.name,
				pluginId: PLUGIN_ID,
				type: "json",
				intlLabel: { id: `${PLUGIN_ID}.${f.name}.label`, defaultMessage: f.label },
				intlDescription: { id: `${PLUGIN_ID}.${f.name}.description`, defaultMessage: f.description },
				icon: f.icon,
				components: { Input: () => import("./Input.js").then((m) => ({ default: m.AvdebInput })) },
				options: { base: [], advanced: [] },
			});
		}

		app.addSettingsLink("global", {
			id: PLUGIN_ID,
			to: PLUGIN_ID,
			intlLabel: { id: `${PLUGIN_ID}.settings.link`, defaultMessage: "AVDEB Products" },
			Component: () => import("./Settings.js").then((m) => ({ default: m.Settings })),
			permissions: [],
		});
	},

	bootstrap() {},

	async registerTrads() {
		return [];
	},
};
