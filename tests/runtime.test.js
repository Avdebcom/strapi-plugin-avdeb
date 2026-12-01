import assert from "node:assert/strict";
import { test } from "node:test";

import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AvdebBlock, AvdebHtml } from "../src/react.js";
import { createAvdeb, findBlocks, isAvdebBlock } from "../src/render.js";
import { fakeApi, scriptedFetch, silent } from "./helpers.js";

const make = (options = {}, api = fakeApi()) => ({
	avdeb: createAvdeb({ refCode: "ABC12345", ...options }, { fetch: api.fetch, env: {}, log: silent }),
	api,
});

// An entry as the Strapi REST API returns it: custom field values are plain JSON objects.
const entry = () => ({
	id: 1,
	documentId: "abc",
	title: "Post",
	products: { _type: "avdebProducts", _key: "p1", url: "https://avdeb.com/category/stickers/", layout: "carousel", heading: "Stickers", limit: 2 },
	featured: { _type: "avdebProduct", _key: "p2", product: "https://avdeb.com/store/cat-sticker/", variant: "hero", badge: "Pick" },
	shopButton: { _type: "avdebButton", _key: "p3", href: "/creators/cleo/", label: "Visit my shop", variant: "outline" },
	sections: [
		{ __component: "blocks.rich-text", id: 1, body: [{ type: "paragraph", children: [{ type: "text", text: "Hi" }] }] },
		{ __component: "blocks.avdeb-products", id: 2, products: { _type: "avdebProducts", _key: "p4", url: "keychain" } },
	],
});

test("isAvdebBlock and findBlocks", () => {
	const e = entry();
	assert.equal(isAvdebBlock(e.products), true);
	assert.equal(isAvdebBlock(e.sections[0]), false);
	assert.equal(isAvdebBlock(null), false);
	assert.deepEqual(findBlocks(e).map((b) => b._key), ["p1", "p2", "p3", "p4"]);
	assert.deepEqual(findBlocks({ data: [e, e] }).length, 4, "the same object is found once");
});

test("block(): products map field values to the catalog query and render", async () => {
	const { avdeb, api } = make();
	const html = await avdeb.block(entry().products);
	assert.match(html, /^<section class="avdeb avdeb--carousel/);
	assert.match(html, /<h2 class="avdeb__heading">Stickers<\/h2>/);
	assert.match(html, /\?ref=ABC12345/);
	const url = new URL(api.calls[0].url);
	assert.equal(url.searchParams.get("tag"), "stickers");
	assert.equal(url.searchParams.get("limit"), "2");
});

test("block(): product and button", async () => {
	const { avdeb, api } = make();
	const e = entry();
	const hero = await avdeb.block(e.featured);
	assert.match(hero, /avdeb-card--hero/);
	assert.match(hero, /avdeb-badge--pick">Pick/);
	assert.equal(new URL(api.calls[0].url).searchParams.get("handle"), "cat-sticker");
	const btn = await avdeb.block(e.shopButton);
	assert.match(btn, /href="https:\/\/avdeb.com\/creators\/cleo\/\?ref=ABC12345"/);
	assert.match(btn, /avdeb-btn--outline/);
	assert.equal(await avdeb.block({ type: "paragraph" }), "");
});

test("block(): unset display options fall back to the site defaults; a stale html key is ignored", async () => {
	const { avdeb, api } = make({ layout: "list", cardStyle: "outline" });
	const html = await avdeb.block({ _type: "avdebProducts", _key: "x", url: "", theme: null, html: "<b>old</b>" });
	assert.match(html, /avdeb--list avdeb--outline/);
	assert.equal(new URL(api.calls[0].url).searchParams.get("html"), null);
});

test("withHtml() adds html to every AVDEB value in an entry and keeps html that is already there", async () => {
	const { avdeb } = make();
	const e = entry();
	e.shopButton.html = "<p>from the server</p>";
	const out = await avdeb.withHtml({ data: e });
	assert.equal(out.data, e);
	assert.match(e.products.html, /avdeb--carousel/);
	assert.match(e.sections[1].products.html, /^<section class="avdeb/);
	assert.equal(e.shopButton.html, "<p>from the server</p>");
});

test("prerender() keys HTML by _key", async () => {
	const { avdeb } = make();
	const out = await avdeb.prerender(entry());
	assert.deepEqual(Object.keys(out).sort(), ["p1", "p2", "p3", "p4"]);
});

test("<AvdebBlock> uses server-rendered html, or renders with a runtime", async () => {
	const value = { _type: "avdebProducts", _key: "a", html: '<section class="avdeb">x</section>' };
	assert.equal(renderToStaticMarkup(h(AvdebBlock, { value })), '<div class="avdeb-embed"><section class="avdeb">x</section></div>');
	assert.equal(renderToStaticMarkup(h(AvdebBlock, { value: null })), "");
	assert.equal(renderToStaticMarkup(h(AvdebHtml, { html: "" })), "");
	const { avdeb } = make();
	const el = AvdebBlock({ value: entry().products, avdeb, className: "x" });
	const resolved = await el.type(el.props);
	assert.match(renderToStaticMarkup(resolved), /^<div class="avdeb-embed x"><section class="avdeb avdeb--carousel/);
});

test("an unreachable API renders a comment, never throws", async () => {
	const { avdeb } = make({}, scriptedFetch(() => new Error("offline")));
	assert.match(await avdeb.block(entry().products), /^<!-- AVDEB Products:/);
});

test("secret key: Bearer header, no ref in the URL; User-Agent names the plugin", async () => {
	const key = `avdeb_sk_${"a".repeat(32)}`;
	const { avdeb, api } = make({ apiKey: key, refCode: "" });
	await avdeb.block(entry().products);
	assert.equal(api.calls[0].headers.Authorization, `Bearer ${key}`);
	assert.match(api.calls[0].headers["User-Agent"], /^strapi-plugin-avdeb\//);
	assert.equal(new URL(api.calls[0].url).searchParams.get("ref"), null);
});

test("credentials fall back to AVDEB_* environment variables", async () => {
	const api = fakeApi();
	const avdeb = createAvdeb({}, { fetch: api.fetch, env: { AVDEB_REF_CODE: "ENVCODE" }, log: silent });
	assert.equal(avdeb.settings.refCode, "ENVCODE");
});
