# Changelog

## 0.1.0 - 2026-11-30

- First release for Strapi 5: *AVDEB products*, *AVDEB product* and *AVDEB button* custom fields with a live preview in the editor and a product search for single products. They work in content types, components and dynamic zones.
- REST API responses include the rendered `html` for every AVDEB value (`renderHtml: false` turns it off). Nothing extra is stored in your entries.
- Settings → AVDEB Products: key and referral code status, cache refresh.
- Front end: `strapi-plugin-avdeb/react` (`<AvdebBlock>`) and `strapi-plugin-avdeb/render` (`createAvdeb`, `block`, `withHtml`, `prerender`, `data`).
- Grid, carousel, list and spotlight layouts; horizontal, hero and compact single products; referral buttons.
- Products cached in memory; the last good copy is used for a week if AVDEB can't be reached.
