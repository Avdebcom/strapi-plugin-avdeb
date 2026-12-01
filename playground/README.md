# strapi-plugin-avdeb playground

A Strapi 5 app for developing the plugin. The Article content type uses all three AVDEB fields and a dynamic zone with an AVDEB products component.

```sh
npm install
../scripts/sync-playground.sh   # copies the plugin into node_modules (run again after changes)
cp .env.example .env
npm run develop
```

`config/plugins.js` reads `AVDEB_SECRET_KEY` / `AVDEB_REF_CODE` (default `YOURCODE`), and `config/middlewares.js` allows product images from `cdn.avdeb.com` in the admin panel.
