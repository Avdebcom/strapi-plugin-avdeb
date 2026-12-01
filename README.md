# AVDEB Products for Strapi

Show [AVDEB](https://avdeb.com/developers/#strapi) products in your Strapi content (a creator's shop, a category, a search or a single product) with **your affiliate referral code on every link**.

![AVDEB products in the Strapi 5 editor: a carousel field with a live preview](https://raw.githubusercontent.com/Avdebcom/strapi-plugin-avdeb/main/.github/screenshot.jpg)

- **Three custom fields with a live preview:** *AVDEB products*, *AVDEB product* and *AVDEB button*. Add them to any content type or component (including dynamic zones). Editors see the real products while they edit, and can search AVDEB to pick a product.
- **HTML in your API:** the REST API returns the rendered `html` with every AVDEB value, so any front end (Next.js, Nuxt, Astro, SvelteKit, a mobile web view…) only has to output it. Or render on your front end with the React components or the framework-free renderer.
- **Four layouts:** grid, carousel (scroll-snap with keyboard and arrow buttons), list ("shop the post") and spotlight. Single products render as a horizontal card, a hero or a compact card, with your own badge and note.
- **Fits your design:** container queries let embeds adapt to the column they sit in. Choose inherit, light, dark or system theme, plus card style, accent colour, radius and image shape. Styles use `:where()` (zero specificity), so your CSS always wins, and `--avdeb-*` custom properties restyle everything.
- **Fast and resilient:** products are fetched by your Strapi server and cached in memory. If AVDEB can't be reached, the last good copy is shown for a week.
- **Honest links:** referral links get `rel="sponsored"`, and an optional affiliate disclosure appears under embeds that carry a code.
- **Private by default:** no third-party scripts, cookies, iframes or tracking. The secret key stays on your server.

## Requirements

- Strapi 5
- Node 20.19+ (Strapi 5 itself needs Node 22+ in recent versions)

## Installation

```sh
npm install strapi-plugin-avdeb
```

Strapi picks the plugin up automatically. Add your referral code or secret key:

```sh
# .env
AVDEB_SECRET_KEY=avdeb_sk_…   # or: AVDEB_REF_CODE=YOURCODE
```

Then rebuild the admin panel and restart: `npm run build && npm run develop`.

### Allow product images in the editor

Strapi's Content Security Policy blocks images from other hosts in the admin panel. Allow `cdn.avdeb.com` in `config/middlewares.js` by replacing `'strapi::security'` with:

```js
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
},
```

Keep any hosts you already list there (for example your upload provider). The editor shows a reminder if images are blocked. This only affects the admin panel: your site loads the images directly.

## Adding products to your content

In the **Content-Type Builder**, add a field to a content type or component, open the **Custom** tab and pick one of:

- **AVDEB products:** an AVDEB creator, category or product link (`https://avdeb.com/category/stickers/`) or search words, a layout, the number of products, a heading, an intro and a "View all" link. *Display options* override columns, card style, theme, accent colour, radius, image shape, button text, prices, creator names and new tabs.
- **AVDEB product:** search AVDEB and click a product, or paste a product link. Choose horizontal, hero or compact card, and add a badge ("Editor's pick") and your note.
- **AVDEB button:** a referral button to any avdeb.com page, with a label, style and alignment.

For products between paragraphs, create a component (for example *AVDEB products* with one AVDEB products field) and add it to a dynamic zone next to your rich text component.

Each field stores a small JSON object (the source, layout and display choices), never product data, so entries stay small and products are always current.

## Front end

### Using the HTML from the API

Fetch your entries as usual. Each AVDEB value comes with `html`:

```json
{
  "title": "Best sticker gifts for coffee lovers",
  "products": {
    "_type": "avdebProducts",
    "url": "coffee",
    "layout": "carousel",
    "html": "<section class=\"avdeb avdeb--carousel …\">…</section>"
  }
}
```

Output it as HTML, and load the stylesheet (and, for carousel arrows, the small script) once:

```html
<link rel="stylesheet" href="https://unpkg.com/strapi-plugin-avdeb/assets/avdeb.css" />
<script src="https://unpkg.com/strapi-plugin-avdeb/assets/avdeb.js" defer></script>
```

Or `import "strapi-plugin-avdeb/avdeb.css"` if you bundle your front end. Components and dynamic zones need `populate` as usual (`?populate=*` or a populate object).

### React

```tsx
import { AvdebBlock } from "strapi-plugin-avdeb/react";
import "strapi-plugin-avdeb/avdeb.css"; // once, for example in your root layout

export default function Article({ article }) {
	return (
		<>
			<h1>{article.title}</h1>
			<AvdebBlock value={article.products} />
			{article.sections.map((s) =>
				s.__component === "blocks.avdeb-products" ? <AvdebBlock key={s.id} value={s.products} /> : null,
			)}
		</>
	);
}
```

`<AvdebBlock>` outputs the server-rendered HTML and sets up carousel arrows. It works in client and server components.

### Rendering on your front end

Turn off the server-rendered HTML with `renderHtml: false` (see below), or use GraphQL, and render on your front end instead, with your own referral code or display settings:

```ts
import { createAvdeb } from "strapi-plugin-avdeb/render";

const avdeb = createAvdeb({ refCode: process.env.AVDEB_REF_CODE });

const html = await avdeb.block(article.products); // one value
await avdeb.withHtml(article);                    // adds `html` to every AVDEB value in the entry
```

In React server components (Next.js App Router): `<AvdebBlock value={article.products} avdeb={avdeb} />`.

For your own markup, `await avdeb.data(article.products)` returns render-ready `cards` (`href` with your referral code, `rel`, `target`, `title`, `image`, `width`, `height`, `price`, `compareAt`, `discount`, `isNew`, `creator`), the raw `products`, the `viewAll` link and the `disclosure`.

## Configuration

`config/plugins.js` (or `.ts`):

```js
module.exports = ({ env }) => ({
  avdeb: {
    config: {
      apiKey: env('AVDEB_SECRET_KEY'),
      // refCode: env('AVDEB_REF_CODE'),
      // layout: 'carousel', accentColor: '#7c3aed', …
    },
  },
});
```

| Option | Default | |
| --- | --- | --- |
| `apiKey` | `AVDEB_SECRET_KEY` | Secret key (`avdeb_sk_…`). Links carry your code; up to 48 products per embed |
| `refCode` | `AVDEB_REF_CODE` | Your referral code, added as `?ref=` to every link (without a secret key) |
| `renderHtml` | `true` | Add the rendered `html` to AVDEB values in REST API responses |
| `layout` | `'grid'` | `grid`, `carousel`, `list`, `spotlight` |
| `columns` | `3` | 1–6 (narrow columns get fewer automatically) |
| `cardStyle` | `'elevated'` | `elevated`, `outline`, `minimal` |
| `theme` | `'site'` | `site` (inherit your colours and fonts), `light`, `dark`, `auto` |
| `accentColor` | AVDEB green | Hex colour for buttons and highlights |
| `radius` | `16` | Corner radius in px (0–32) |
| `imageRatio` | `'square'` | `square`, `portrait`, `landscape` |
| `ctaLabel` | `'View product'` | Button text on cards |
| `showPrice`, `showCreator`, `showBadges` | `true` | Card details |
| `newTab` | `false` | Open product links in a new tab |
| `showDisclosure` | `true` | Affiliate disclosure under embeds that carry a code |
| `disclosureText` | "As an AVDEB affiliate, I earn a commission from qualifying purchases." | |
| `cacheMinutes` | `360` | How long fetched products stay fresh (5–2880) |
| `locale` | `'en-US'` | Price formatting |

Settings on a field in the editor win over these defaults. **Settings → AVDEB Products** shows whether your key works, which referral code links carry, and has a button to refresh products now.

### Become an AVDEB affiliate

Free to join: 5% commission, 30-day cookie, monthly PayPal payouts in USD ($50 minimum), open worldwide.
Apply at [avdeb.com/affiliate/apply](https://avdeb.com/affiliate/apply/). After approval, copy your referral code (or create a secret key) in the [partner dashboard](https://avdeb.com/affiliate/dashboard/developers/).

## Styling

Every rule is `:where()`-wrapped, so your CSS wins. Set tokens in your stylesheet:

```css
.avdeb {
	--avdeb-accent: #7c3aed;
	--avdeb-radius: 4px;
	--avdeb-card-bg: #fff;
	--avdeb-font-title: Georgia, serif;
}
```

Tokens: `--avdeb-accent`, `--avdeb-accent-contrast`, `--avdeb-surface`, `--avdeb-card-bg`, `--avdeb-card-pad`, `--avdeb-border`, `--avdeb-muted`,
`--avdeb-badge-bg`, `--avdeb-badge-text`, `--avdeb-shadow`, `--avdeb-shadow-hover`, `--avdeb-radius`, `--avdeb-ratio`, `--avdeb-gap`, `--avdeb-pad`,
`--avdeb-font-title`, `--avdeb-heading-size`, `--avdeb-title-size`, `--avdeb-price-size`, `--avdeb-btn-bg`, `--avdeb-btn-color`, `--avdeb-btn-shadow`.

The markup uses stable BEM classes (`.avdeb`, `.avdeb--{layout}`, `.avdeb-card`, `.avdeb-card__title`, `.avdeb-card__price`, `.avdeb-btn`…). `<AvdebBlock>` wraps each embed in `<div class="avdeb-embed">`; pass `className` to add your own class.

## How it works

- Your Strapi server calls `https://api.avdeb.com/v1/catalog/products`. With a secret key, requests send `Authorization: Bearer avdeb_sk_…` and the API returns links that already carry your code; without one, `?ref=` is added to every link.
- Each query is cached in memory for `cacheMinutes`; a failed request falls back to the last good result (up to a week old) and retries after 15 minutes. Identical embeds rendered at the same time share one request.
- The HTML is added to Content API responses only. The admin panel never receives it, so it is never saved into your entries.
- The editor preview and product search go through admin-only routes on your Strapi server (`/avdeb/preview`, `/avdeb/search`), so they use your key and site defaults and need an admin login.
- All product data is validated before rendering: only `https://avdeb.com` links and `https://` images get through, and every value is escaped.

## Development

```sh
npm test               # unit tests: catalog client, options, renderer, server routes and middleware, React component
npm run typecheck      # the type declarations against a usage sample
npm run build:css      # after editing assets/avdeb.css: refreshes the admin preview's copy
```

`playground/` is a Strapi 5 app with an Article content type that uses all three fields. Run `npm install` in it, `../scripts/sync-playground.sh` to copy the plugin in, then `npm run develop`.

## Support

Issues and ideas: [github.com/Avdebcom/strapi-plugin-avdeb/issues](https://github.com/Avdebcom/strapi-plugin-avdeb/issues). More integrations: [avdeb.com/developers](https://avdeb.com/developers/).

## License

MIT © AVDEB
