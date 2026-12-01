import type { ReactElement } from "react";

import type { Avdeb, AvdebBlockValue } from "./render.js";

/** Embed HTML, plus the carousel script when needed. */
export declare function AvdebHtml(props: { html: string; className?: string }): ReactElement | null;
/**
 * One AVDEB field value. Uses the `html` the Strapi server rendered; with `avdeb` it renders on
 * your server instead (async server component).
 */
export declare function AvdebBlock(props: {
	value: AvdebBlockValue | null | undefined;
	avdeb?: Avdeb;
	className?: string;
	headingLevel?: number;
	locale?: string;
}): ReactElement | null;
/** Client component that sets up carousel arrows. AvdebHtml adds it for you. */
export declare function AvdebCarousel(): null;
