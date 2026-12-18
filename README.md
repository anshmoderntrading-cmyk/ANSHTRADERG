# Bintex owner wallet tool

`bintex-owner-wallet-tool.html` is a single file the owner opens on their own computer (double-click, any browser).
It is kept on this branch, not on `bintex-site`, so it is never published on the website.

- Create a new wallet (24 words, shown once) or open an existing one.
- Shows the **xpub** for Admin → Crypto (path m/44'/195'/0'), member address #0 and the **fee wallet** (m/44'/195'/1'/0/0).
- Checks USDT/TRX on member addresses and moves USDT to the company wallet (the fee wallet tops up TRX first).
- The recovery phrase stays in browser memory only; the page's Content-Security-Policy lets it talk only to TronGrid.

Rebuild: `npm i @scure/bip32@1.4.0 @scure/bip39@1.3.0 @noble/hashes@1.4.0 @noble/curves@1.4.0 @scure/base@1.1.6 esbuild@0.21.5`,
`npx esbuild src/tool.js --bundle --minify --format=iife --outfile=out-tool.js`, then put out-tool.js in place of `/*BUNDLE*/` in src/page.html.
Test: `npx esbuild src/test.mjs --bundle --platform=node --format=esm --outfile=t.mjs && node t.mjs <mnemonic-file>`.
