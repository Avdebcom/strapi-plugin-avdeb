// Type smoke test (npm run typecheck): the public API as users write it.
import { AvdebBlock } from "strapi-plugin-avdeb/react";
import { createAvdeb, findBlocks, type AvdebBlockValue } from "strapi-plugin-avdeb/render";

const runtime = createAvdeb({ refCode: "YOURCODE", theme: "site" });
const value: AvdebBlockValue = { _type: "avdebProducts", url: "https://avdeb.com/category/stickers/" };
export const html: Promise<string> = runtime.block(value);
export const entry = runtime.withHtml({ title: "Post", products: value });
export const found: AvdebBlockValue[] = findBlocks({ data: [] });
export const fromServer = AvdebBlock({ value: { _type: "avdebProduct", html: "<section></section>" } });
export const live = AvdebBlock({ value, avdeb: runtime, className: "my-embed" });
