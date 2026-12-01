/**
 * strapi-plugin-avdeb/render: render AVDEB field values from Strapi to HTML on your front end
 * (Node, edge, Deno, Bun) or in a browser. No framework needed.
 *
 * By default the Strapi server already adds the rendered `html` to every AVDEB value in REST
 * responses, so most sites just output `entry.products.html`. Use this module when you turned that
 * off, use GraphQL, or want to render with your own referral code or display settings.
 *
 *   import { createAvdeb } from "strapi-plugin-avdeb/render";
 *   const avdeb = createAvdeb({ refCode: process.env.AVDEB_REF_CODE });
 *
 *   const html = await avdeb.block(entry.products);   // one value
 *   await avdeb.withHtml(entry);                       // adds `html` to every AVDEB value in the entry
 */

import { AVDEB_TYPES, createAvdeb, findBlocks, hasCarousel, isAvdebBlock } from "./runtime.js";

export { AVDEB_TYPES, createAvdeb, findBlocks, hasCarousel, isAvdebBlock };
export { initCarousels } from "./carousel.js";
