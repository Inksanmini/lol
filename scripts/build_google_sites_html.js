#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const DIST_DIR = path.join(ROOT_DIR, "dist");

const htmlRaw = fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf-8");
const cssRaw = fs.readFileSync(path.join(PUBLIC_DIR, "styles.css"), "utf-8");
const jsRaw = fs.readFileSync(path.join(PUBLIC_DIR, "app.js"), "utf-8");
const bootstrapRaw = fs.readFileSync(path.join(PUBLIC_DIR, "data", "bootstrap.json"), "utf-8");

fs.mkdirSync(DIST_DIR, { recursive: true });

// Escape "</script" inside JSON so inline <script> never terminates early
const safeBootstrapJson = bootstrapRaw.replace(/<\/script/gi, "<\\/script");

let bundled = htmlRaw.replace(
  /<link\s+rel="stylesheet"\s+href="\.\/styles\.css"\s*\/?>/i,
  () => `<style>\n${cssRaw}\n</style>`
);

bundled = bundled.replace(
  /<script\s+src="\.\/app\.js"><\/script>/i,
  () =>
    `<script>window.__HEX_INLINE_BOOTSTRAP__ = ${safeBootstrapJson};</script>\n<script>\n${jsRaw}\n</script>`
);

const outPath = path.join(DIST_DIR, "google-sites-embed.html");
fs.writeFileSync(outPath, bundled, "utf-8");
console.log(`Built single-file Google Sites embed HTML: ${outPath} (${Math.round(Buffer.byteLength(bundled) / 1024)} KB)`);
