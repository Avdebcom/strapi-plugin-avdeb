/**
 * Live preview of an AVDEB field: the Strapi server renders the same HTML your API returns (with
 * your secret key and site defaults), shown in a shadow root so admin styles and the embed's
 * styles don't mix.
 */

import { Box, Flex, Loader, Typography } from "@strapi/design-system";
import { useFetchClient } from "@strapi/strapi/admin";
import { createElement as h, useEffect, useRef, useState } from "react";

import { initCarousels } from "../src/carousel.js";
import CSS from "./css.js";

const FRAME_CSS = `
:host { display: block; }
.frame { max-height: 34rem; overflow: auto; padding: 4px 2px; }
.frame .avdeb, .frame .avdeb-cta { margin: 0; }
.frame .avdeb--single .avdeb-card__media { max-height: 16rem; }
.frame a { pointer-events: none; }
`;

const isEmptyHtml = (html) => !html || /^\s*<!--/.test(html);

function hint(kind) {
	if (kind === "product") return "Search for a product or paste a product link.";
	if (kind === "button") return "Add an avdeb.com link.";
	return "Nothing to show for these settings. Try another link or search.";
}

const CSP_FIX = `'img-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io', 'cdn.avdeb.com']`;

/** True once the browser blocked an AVDEB image (Strapi's default Content Security Policy). */
function useImagesBlocked() {
	const [blocked, setBlocked] = useState(false);
	useEffect(() => {
		const onViolation = (e) => {
			if (/(^|\.)avdeb\.com/.test(String(e.blockedURI || "").replace(/^https?:\/\//, "").split("/")[0])) setBlocked(true);
		};
		document.addEventListener("securitypolicyviolation", onViolation);
		return () => document.removeEventListener("securitypolicyviolation", onViolation);
	}, []);
	return blocked;
}

function ShadowHtml({ html }) {
	const host = useRef(null);
	useEffect(() => {
		const el = host.current;
		if (!el) return;
		const root = el.shadowRoot ?? el.attachShadow({ mode: "open" });
		root.innerHTML = `<style>${CSS}${FRAME_CSS}</style><div class="frame">${html}</div>`;
		initCarousels(root);
	}, [html]);
	return h("div", { ref: host, "data-avdeb-preview": "" });
}

/** Products and buttons need their main field before there is anything to preview. */
function isIncomplete(kind, value) {
	if (kind === "product") return !String(value?.product ?? "").trim();
	if (kind === "button") return !String(value?.href ?? "").trim();
	return false;
}

export function Preview({ kind, value }) {
	const { post } = useFetchClient();
	const [state, setState] = useState({ html: "", loading: true, error: "" });
	const key = JSON.stringify(value ?? null);
	const incomplete = isIncomplete(kind, value);

	useEffect(() => {
		if (incomplete) {
			setState({ html: "", loading: false, error: "" });
			return undefined;
		}
		let live = true;
		setState((s) => ({ ...s, loading: true }));
		const timer = setTimeout(() => {
			post("/avdeb/preview", { field: kind, value })
				.then(({ data }) => live && setState({ html: data?.html ?? "", loading: false, error: "" }))
				.catch((e) => live && setState({ html: "", loading: false, error: e?.message || "Preview failed" }));
		}, 350);
		return () => {
			live = false;
			clearTimeout(timer);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [kind, key, incomplete]);

	const empty = isEmptyHtml(state.html);
	const imagesBlocked = useImagesBlocked();
	const box = h(
		Box,
		{
			padding: 3,
			hasRadius: true,
			borderColor: empty && !state.loading ? "warning200" : "neutral200",
			background: empty && !state.loading ? "warning100" : "neutral0",
			borderStyle: "solid",
			borderWidth: "1px",
			"data-avdeb-preview-box": "",
		},
		state.loading && empty
			? h(Flex, { gap: 2, padding: 2 }, h(Loader, { small: true }), h(Typography, { variant: "pi", textColor: "neutral600" }, "Loading products…"))
			: empty
				? h(Typography, { variant: "pi", textColor: "neutral700" }, state.error || hint(kind))
				: h(ShadowHtml, { html: state.html }),
	);
	if (!imagesBlocked) return box;
	return h(
		Flex,
		{ direction: "column", alignItems: "stretch", gap: 2 },
		box,
		h(
			Box,
			{ padding: 3, hasRadius: true, background: "warning100", borderColor: "warning200", borderStyle: "solid", borderWidth: "1px", "data-avdeb-csp": "" },
			h(
				Typography,
				{ variant: "pi", tag: "p" },
				"Product images are blocked by Strapi's Content Security Policy. Add cdn.avdeb.com to img-src in config/middlewares.js (strapi::security → contentSecurityPolicy.directives), then restart Strapi:",
			),
			h(Box, { tag: "pre", paddingTop: 2, style: { fontSize: 12, whiteSpace: "pre-wrap" } }, CSP_FIX),
		),
	);
}
