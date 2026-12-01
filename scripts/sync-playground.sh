#!/usr/bin/env bash
# Copies the plugin into playground/node_modules (a real copy: Strapi's admin bundler resolves
# @strapi/* imports from the plugin's own folder, which a symlink would point outside of).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf playground/node_modules/strapi-plugin-avdeb
mkdir -p playground/node_modules/strapi-plugin-avdeb
cp -r package.json admin server src assets playground/node_modules/strapi-plugin-avdeb/
