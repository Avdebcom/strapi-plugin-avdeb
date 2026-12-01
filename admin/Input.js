/**
 * Edit view input for the three AVDEB custom fields. The value is a small JSON object
 * (`{ _type, _key, url, layout, … }`); the Strapi server turns it into HTML for your API.
 */

import {
	Box,
	Button,
	Checkbox,
	Field,
	Flex,
	Grid,
	Loader,
	NumberInput,
	SingleSelect,
	SingleSelectOption,
	Textarea,
	TextInput,
	Typography,
} from "@strapi/design-system";
import { useFetchClient } from "@strapi/strapi/admin";
import { createElement as h, useEffect, useState } from "react";

import { KINDS, kindOf } from "./fields.js";
import { Preview } from "./Preview.js";

function parse(raw) {
	if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
	if (typeof raw === "string" && raw.trim().startsWith("{")) {
		try {
			return JSON.parse(raw);
		} catch {
			return null;
		}
	}
	return null;
}

const newKey = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

function Control({ field, value, onSet, disabled, idPrefix }) {
	const id = `${idPrefix}-${field.name}`;
	const v = value?.[field.name];
	if (field.type === "toggle") {
		return h(
			Field.Root,
			{ name: field.name, id, hint: field.hint },
			h(Box, { paddingTop: 6 }, h(Checkbox, { checked: Boolean(v), disabled, onCheckedChange: (c) => onSet(field.name, c === true) }, field.label)),
		);
	}
	let input;
	if (field.type === "select") {
		input = h(
			SingleSelect,
			{ value: v ?? "", disabled, onChange: (next) => onSet(field.name, next), placeholder: field.options[0]?.label },
			field.options.map((o) => h(SingleSelectOption, { key: o.value || "default", value: o.value }, o.label)),
		);
	} else if (field.type === "number") {
		input = h(NumberInput, {
			value: typeof v === "number" ? v : undefined,
			disabled,
			onValueChange: (n) => onSet(field.name, typeof n === "number" && Number.isFinite(n) ? Math.max(field.min ?? n, Math.min(field.max ?? n, Math.round(n))) : undefined),
		});
	} else if (field.type === "textarea") {
		input = h(Textarea, { value: v ?? "", disabled, onChange: (e) => onSet(field.name, e.target.value) });
	} else {
		input = h(TextInput, {
			value: v ?? "",
			disabled,
			placeholder: field.placeholder,
			maxLength: field.maxLength,
			onChange: (e) => onSet(field.name, e.target.value),
			"data-avdeb-field": field.name,
		});
	}
	return h(Field.Root, { name: field.name, id, hint: field.hint }, h(Field.Label, null, field.label), input, h(Field.Hint));
}

function Fields({ fields, value, onSet, disabled, idPrefix }) {
	return h(
		Grid.Root,
		{ gap: 4 },
		fields.map((f) =>
			h(Grid.Item, { key: f.name, col: f.wide ? 12 : 6, s: 12, direction: "column", alignItems: "stretch" }, h(Control, { field: f, value, onSet, disabled, idPrefix })),
		),
	);
}

function useSearch(query) {
	const { get } = useFetchClient();
	const [state, setState] = useState({ products: [], loading: false, done: false });
	useEffect(() => {
		const q = query.trim();
		if (q.length < 2) {
			setState({ products: [], loading: false, done: false });
			return undefined;
		}
		let live = true;
		setState((s) => ({ ...s, loading: true }));
		const timer = setTimeout(() => {
			get(`/avdeb/search?q=${encodeURIComponent(q)}`)
				.then(({ data }) => live && setState({ products: data?.products ?? [], loading: false, done: true }))
				.catch(() => live && setState({ products: [], loading: false, done: true }));
		}, 350);
		return () => {
			live = false;
			clearTimeout(timer);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [query]);
	return state;
}

function ProductSearch({ current, onPick, disabled, idPrefix }) {
	const [query, setQuery] = useState("");
	const { products, loading, done } = useSearch(query);
	return h(
		Flex,
		{ direction: "column", alignItems: "stretch", gap: 2 },
		h(
			Field.Root,
			{ name: `${idPrefix}-search`, id: `${idPrefix}-search` },
			h(Field.Label, null, "Search AVDEB products"),
			h(TextInput, {
				value: query,
				disabled,
				placeholder: "Stickers, keychains, a creator…",
				onChange: (e) => setQuery(e.target.value),
				endAction: loading ? h(Loader, { small: true }) : undefined,
				"data-avdeb-search": "",
			}),
		),
		products.length
			? h(
					Grid.Root,
					{ gap: 2 },
					products.map((p) => {
						const selected = typeof current === "string" && current.includes(`/store/${p.handle}/`);
						return h(
							Grid.Item,
							{ key: p.handle, col: 6, s: 12 },
							h(
								Box,
								{
									tag: "button",
									type: "button",
									width: "100%",
									padding: 2,
									hasRadius: true,
									borderStyle: "solid",
									borderWidth: "1px",
									borderColor: selected ? "primary600" : "neutral200",
									background: selected ? "primary100" : "neutral0",
									cursor: "pointer",
									overflow: "hidden",
									style: { textAlign: "left", display: "block" },
									onClick: () => {
										onPick(p);
										setQuery("");
									},
									"aria-label": `Choose ${p.title}`,
									"data-avdeb-result": p.handle,
								},
								h(
									Flex,
									{ gap: 3, alignItems: "center" },
									p.image
										? h("img", { src: p.image, alt: "", width: 44, height: 44, style: { width: 44, height: 44, borderRadius: 4, objectFit: "cover", flex: "none" } })
										: h(Box, { width: "44px", height: "44px" }),
									h(
										Flex,
										{ direction: "column", alignItems: "stretch", gap: 1, style: { minWidth: 0, flex: 1, overflow: "hidden" } },
										h(Typography, { variant: "omega", fontWeight: "semiBold", ellipsis: true }, p.title),
										h(Typography, { variant: "pi", textColor: "neutral600", ellipsis: true }, [p.price, p.creator].filter(Boolean).join(" · ")),
									),
								),
							),
						);
					}),
				)
			: done && !loading
				? h(Typography, { variant: "pi", textColor: "neutral600" }, "No products found.")
				: null,
	);
}

/** Custom field input for plugin::avdeb.products, plugin::avdeb.product and plugin::avdeb.button. */
export function AvdebInput(props) {
	const { name, attribute, label, hint, required, disabled, error, onChange } = props;
	const kind = kindOf(attribute);
	const def = KINDS[kind];
	const value = parse(props.value);
	const hasDisplay = def.display.some((f) => value?.[f.name] !== undefined);
	const [showDisplay, setShowDisplay] = useState(hasDisplay);

	const write = (next) => onChange(name, next);
	const onSet = (field, v) => {
		const next = { ...(value ?? def.initial), [field]: v, _type: def.type };
		if (!next._key) next._key = newKey();
		delete next.html;
		for (const [k, x] of Object.entries(next)) if (x === "" || x === undefined || x === null) delete next[k];
		write(next);
	};

	const header = h(
		Flex,
		{ justifyContent: "space-between", alignItems: "center", gap: 2 },
		h(Field.Label, { action: undefined }, label),
		value && !disabled ? h(Button, { variant: "tertiary", size: "S", onClick: () => write(null) }, "Remove") : null,
	);

	if (!value) {
		return h(
			Field.Root,
			{ name, id: name, error, hint, required },
			h(
				Flex,
				{ direction: "column", alignItems: "stretch", gap: 2 },
				header,
				h(
					Box,
					{ padding: 4, hasRadius: true, borderStyle: "dashed", borderWidth: "1px", borderColor: "neutral300", background: "neutral100" },
					h(
						Flex,
						{ direction: "column", gap: 3 },
						h(Typography, { variant: "omega", textColor: "neutral600" }, kind === "button" ? "No button yet." : kind === "product" ? "No product chosen yet." : "No products yet."),
						h(
							Button,
							{
								variant: "secondary",
								disabled,
								onClick: () => write({ _type: def.type, _key: newKey(), ...def.initial }),
								"data-avdeb-add": kind,
							},
							`Add ${def.label}`,
						),
					),
				),
				h(Field.Hint),
				h(Field.Error),
			),
		);
	}

	return h(
		Field.Root,
		{ name, id: name, error, hint, required },
		h(
			Flex,
			{ direction: "column", alignItems: "stretch", gap: 4, "data-avdeb-input": kind },
			header,
			h(Field.Hint),
			h(Field.Error),
			def.search
				? h(ProductSearch, { current: value.product, disabled, idPrefix: `avdeb-${name}`, onPick: (p) => onSet("product", `https://avdeb.com/store/${p.handle}/`) })
				: null,
			h(Fields, { fields: def.main, value, onSet, disabled, idPrefix: `avdeb-${name}` }),
			def.display.length
				? h(
						Box,
						null,
						h(
							Button,
							{ variant: "ghost", size: "S", onClick: () => setShowDisplay((s) => !s), "aria-expanded": showDisplay, "data-avdeb-display-toggle": "" },
							showDisplay ? "Hide display options" : "Display options",
						),
						showDisplay
							? h(
									Box,
									{ paddingTop: 3 },
									h(Typography, { variant: "pi", textColor: "neutral600", tag: "p" }, "Overrides for this embed. Empty fields use your site defaults from config/plugins."),
									h(Box, { paddingTop: 3 }, h(Fields, { fields: def.display, value, onSet, disabled, idPrefix: `avdeb-${name}` })),
								)
							: null,
					)
				: null,
			h(Typography, { variant: "sigma", textColor: "neutral600" }, "Preview"),
			h(Preview, { kind, value }),
		),
	);
}
