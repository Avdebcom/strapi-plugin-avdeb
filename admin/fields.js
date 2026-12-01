/** What each AVDEB field edits. Rendered by Input.js. */

import { ALIGNMENTS, BUTTON_VARIANTS, CARD_STYLES, IMAGE_RATIOS, LAYOUTS, MAX_LIMIT_ANONYMOUS, MAX_LIMIT_SECRET, PRODUCT_VARIANTS, THEMES } from "../src/core/constants.js";

const label = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (values, rename = {}) => values.map((v) => ({ value: v, label: rename[v] ?? label(v) }));
const DEFAULT = { value: "", label: "Site default" };

/** Card and colour options shared by products and product. */
function display({ columns = false } = {}) {
	return [
		...(columns ? [{ name: "columns", label: "Columns", type: "number", min: 1, max: 6, hint: "1–6. Narrow screens get fewer automatically." }] : []),
		{ name: "cardStyle", label: "Card style", type: "select", options: [DEFAULT, ...list(CARD_STYLES)] },
		{
			name: "theme",
			label: "Theme",
			type: "select",
			options: [DEFAULT, ...list(THEMES, { site: "Inherit your site's colours", auto: "System (light or dark)" })],
		},
		{ name: "accentColor", label: "Accent colour", type: "text", placeholder: "#7c3aed", hint: "Hex colour for buttons and highlights." },
		{ name: "radius", label: "Corner radius (px)", type: "number", min: 0, max: 32 },
		{ name: "imageRatio", label: "Image shape", type: "select", options: [DEFAULT, ...list(IMAGE_RATIOS)] },
		{ name: "ctaLabel", label: "Button text", type: "text", placeholder: "View product" },
		{ name: "hidePrice", label: "Hide prices", type: "toggle" },
		{ name: "hideCreator", label: "Hide creator names", type: "toggle" },
		{ name: "newTab", label: "Open links in a new tab", type: "toggle" },
	];
}

export const KINDS = {
	products: {
		label: "AVDEB products",
		type: "avdebProducts",
		initial: { layout: "grid", limit: 6, viewAll: true },
		main: [
			{
				name: "url",
				label: "Products",
				type: "text",
				wide: true,
				placeholder: "https://avdeb.com/creators/… or search words",
				hint: "An AVDEB creator, category or product link (https://avdeb.com/category/stickers/), or search words. Leave empty for the newest products.",
			},
			{ name: "layout", label: "Layout", type: "select", options: list(LAYOUTS) },
			{
				name: "limit",
				label: "Number of products",
				type: "number",
				min: 1,
				max: MAX_LIMIT_SECRET,
				hint: `1–${MAX_LIMIT_ANONYMOUS} (up to ${MAX_LIMIT_SECRET} with a secret key)`,
			},
			{ name: "heading", label: "Heading", type: "text" },
			{ name: "viewAll", label: "Show the “View all” link", type: "toggle" },
			{ name: "intro", label: "Intro", type: "textarea", wide: true },
		],
		display: display({ columns: true }),
	},
	product: {
		label: "AVDEB product",
		type: "avdebProduct",
		initial: { variant: "horizontal" },
		search: true,
		main: [
			{ name: "product", label: "Product link", type: "text", wide: true, placeholder: "https://avdeb.com/store/…", hint: "Search above, or paste a product link." },
			{ name: "variant", label: "Style", type: "select", options: list(PRODUCT_VARIANTS, { card: "Compact card" }) },
			{ name: "badge", label: "Badge", type: "text", placeholder: "Editor's pick", maxLength: 40 },
			{ name: "note", label: "Your note", type: "textarea", wide: true },
		],
		display: display(),
	},
	button: {
		label: "AVDEB button",
		type: "avdebButton",
		initial: { href: "", variant: "solid", align: "start" },
		main: [
			{
				name: "href",
				label: "Link",
				type: "text",
				wide: true,
				placeholder: "/creators/cleo/",
				hint: "Any avdeb.com page: /creators/cleo/ or https://avdeb.com/category/stickers/. Your referral code is added.",
			},
			{ name: "label", label: "Label", type: "text", placeholder: "Shop on AVDEB" },
			{ name: "variant", label: "Style", type: "select", options: list(BUTTON_VARIANTS) },
			{ name: "align", label: "Alignment", type: "select", options: list(ALIGNMENTS) },
		],
		display: [],
	},
};

/** "plugin::avdeb.product" → "product" */
export function kindOf(attribute) {
	const name = String(attribute?.customField ?? "").split(".").pop();
	return KINDS[name] ? name : "products";
}
