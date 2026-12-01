/**
 * strapi-plugin-avdeb/react: React components for AVDEB field values.
 *
 * Values from the Strapi REST API already carry the rendered `html`, so <AvdebBlock> works in any
 * React app (client or server):
 *
 *   import { AvdebBlock } from "strapi-plugin-avdeb/react";
 *   import "strapi-plugin-avdeb/avdeb.css";
 *
 *   <AvdebBlock value={article.products} />
 *
 * Without server-rendered HTML (GraphQL, or `renderHtml: false`), pass a runtime and the async
 * server component (Next.js App Router, React Router with RSC…) fetches products on your server:
 *
 *   const avdeb = createAvdeb({ refCode: process.env.AVDEB_REF_CODE });
 *   <AvdebBlock value={article.products} avdeb={avdeb} />
 */

import { createElement as h, Fragment } from "react";

import { AvdebCarousel } from "./react-client.js";
import { hasCarousel } from "./runtime.js";

/** Embed HTML, plus the carousel script when needed. */
export function AvdebHtml({ html, className }) {
	if (!html) return null;
	return h(
		Fragment,
		null,
		h("div", {
			className: className ? `avdeb-embed ${className}` : "avdeb-embed",
			dangerouslySetInnerHTML: { __html: html },
		}),
		hasCarousel(html) ? h(AvdebCarousel) : null,
	);
}

async function AvdebLive({ value, avdeb, className, extra }) {
	const html = await avdeb.block(value, extra);
	return h(AvdebHtml, { html, className });
}

/**
 * One AVDEB field value (products, product or button). Uses the `html` the Strapi server rendered;
 * with `avdeb` (a runtime from createAvdeb) it renders on your server instead, as an async server
 * component.
 */
export function AvdebBlock({ value, avdeb, className, ...extra }) {
	if (!value || typeof value !== "object") return null;
	if (avdeb && typeof avdeb.block === "function") return h(AvdebLive, { value, avdeb, className, extra });
	return h(AvdebHtml, { html: typeof value.html === "string" ? value.html : "", className });
}

export { AvdebCarousel };
