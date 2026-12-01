/** Settings → AVDEB Products: key and referral status, where to configure it, and a cache refresh. */

import { Box, Button, Flex, Link, Loader, Typography } from "@strapi/design-system";
import { Layouts, Page, useFetchClient } from "@strapi/strapi/admin";
import { createElement as h, useEffect, useState } from "react";

import { DOCS_URL, PARTNER_DASHBOARD_URL } from "../src/core/constants.js";

const CSP_SNIPPET = `// config/middlewares.js: replace 'strapi::security' with
{
  name: 'strapi::security',
  config: {
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io', 'cdn.avdeb.com'],
      },
    },
  },
},`;

const CONFIG_SNIPPET = `// config/plugins.js
module.exports = ({ env }) => ({
  avdeb: {
    config: {
      apiKey: env("AVDEB_SECRET_KEY"),   // or refCode: env("AVDEB_REF_CODE")
      layout: "grid",                    // site defaults, optional
    },
  },
});`;

function Row({ label, children }) {
	return h(
		Flex,
		{ gap: 4, paddingBottom: 3, alignItems: "baseline" },
		h(Box, { width: "16rem", style: { flex: "none" } }, h(Typography, { variant: "omega", fontWeight: "semiBold" }, label)),
		h(Typography, { variant: "omega", tag: "div" }, children),
	);
}

export function Settings() {
	const { get, post } = useFetchClient();
	const [status, setStatus] = useState(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		get("/avdeb/status")
			.then(({ data }) => setStatus(data))
			.catch((e) => setError(e?.message || "Could not load the status."));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const refresh = () => {
		setBusy(true);
		post("/avdeb/refresh", {})
			.then(({ data }) => setStatus(data))
			.finally(() => setBusy(false));
	};

	let body;
	if (error) body = h(Typography, { textColor: "danger600" }, error);
	else if (!status) body = h(Loader, null, "Loading");
	else {
		const key = status.secretKey
			? "Set (avdeb_sk_…). Links carry your referral code; up to 48 products per embed."
			: status.keyProblem === "publishable"
				? "That's a publishable key (avdeb_pk_…). Use the secret key."
				: status.keyProblem === "malformed"
					? "Doesn't look like an AVDEB secret key; it is ignored."
					: "Not set";
		body = h(
			Box,
			null,
			h(Row, { label: "Secret key" }, key),
			h(Row, { label: "Referral code on links" }, status.refCode || "None: links won't earn commission"),
			h(Row, { label: "HTML in API responses" }, status.renderHtml ? "On: AVDEB fields include rendered html" : "Off (renderHtml: false)"),
			h(Row, { label: "Product cache" }, `${status.cacheMinutes} minutes · ${status.stats?.cachedQueries ?? 0} cached queries`),
			status.warnings?.length ? h(Row, { label: "Warnings" }, status.warnings.join(" ")) : null,
			h(Box, { paddingTop: 2, paddingBottom: 6 }, h(Button, { variant: "secondary", loading: busy, onClick: refresh }, "Refresh products now")),
			h(Typography, { variant: "delta", tag: "h2" }, "Configure"),
			h(
				Box,
				{ paddingTop: 2 },
				h(
					Typography,
					{ variant: "omega", tag: "p" },
					"Get your secret key in the ",
					h(Link, { href: PARTNER_DASHBOARD_URL, isExternal: true }, "AVDEB partner dashboard"),
					", then set it in the AVDEB_SECRET_KEY environment variable or in config/plugins.js. Restart Strapi after changing it.",
				),
			),
			h(
				Box,
				{ tag: "pre", marginTop: 3, padding: 4, hasRadius: true, background: "neutral100", style: { overflowX: "auto", fontSize: 13 } },
				CONFIG_SNIPPET,
			),
			h(
				Box,
				{ paddingTop: 6 },
				h(Typography, { variant: "omega", tag: "p" }, "Product images in the editor preview load from cdn.avdeb.com. If they're blocked, allow the host in Strapi's Content Security Policy:"),
			),
			h(
				Box,
				{ tag: "pre", marginTop: 3, padding: 4, hasRadius: true, background: "neutral100", style: { overflowX: "auto", fontSize: 13 } },
				CSP_SNIPPET,
			),
			h(Box, { paddingTop: 3 }, h(Link, { href: DOCS_URL, isExternal: true }, "Documentation")),
		);
	}

	return h(
		Page.Main,
		null,
		h(Layouts.Header, { title: "AVDEB Products", subtitle: "Affiliate product embeds with your referral code on every link." }),
		h(Layouts.Content, null, h(Box, { background: "neutral0", padding: 6, shadow: "filterShadow", hasRadius: true }, body)),
	);
}
