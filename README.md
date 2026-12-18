# Bintex owner wallet tool

`bintex-owner-wallet-tool.html` is a single file the owner opens on their own computer (double-click, any browser).
It is kept on this branch, not on `bintex-site`, so it is never published on the website.

- Create a new wallet (24 words, shown once) or open an existing one.
- Shows the **xpub** for Admin → Crypto (path m/44'/195'/0'), member address #0 and the **fee wallet** (m/44'/195'/1'/0/0).
- Also shows the **EVM xpub** (m/44'/60'/0') for BNB Smart Chain + Ethereum, EVM member address #0 and the EVM fee wallet (m/44'/60'/1'/0/0).
- Pick the blockchain (TRON, BNB Smart Chain, Ethereum), check member addresses and move USDT/USDC to the company wallet. The fee wallet first tops up TRX / BNB / ETH for network fees.
- EVM transfers are signed in the page (legacy EIP-155) and sent to the public publicnode.com nodes.
- The recovery phrase stays in browser memory only; the page's Content-Security-Policy lets it talk only to TronGrid and the BNB Smart Chain / Ethereum nodes.

Rebuild: `npm i @scure/bip32@1.4.0 @scure/bip39@1.3.0 @noble/hashes@1.4.0 @noble/curves@1.4.0 @scure/base@1.1.6 esbuild@0.21.5`,
`npx esbuild src/tool.js --bundle --minify --format=iife --outfile=out-tool.js`, then put out-tool.js in place of `/*BUNDLE*/` in src/page.html.
Test: `npx esbuild src/test_evm.mjs --bundle --platform=node --format=esm --external:ethers --outfile=e.mjs && node e.mjs <mnemonic-file>` (needs `npm i ethers@6`), and `npx esbuild src/test.mjs --bundle --platform=node --format=esm --outfile=t.mjs && node t.mjs <mnemonic-file>`.
