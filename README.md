# Packrift Operations Resource Graph Public Source

This repository is the public source-of-record package for the Packrift Operations Resource Graph:

https://packrift-operations-resource-graph.vercel.app/

The graph is a read-only Packrift-owned public corpus that turns AI-approved product records into procurement, warehouse, packing, support, and AI-commerce operation pages. It is not a third-party backlink, directory submission, live quote, freight approval, checkout action, or product-fit guarantee.

## Included Public Corpus

- App source for the public Vercel graph generator: `api/app.js`
- Public Vercel routing config: `vercel.json`
- Public manifest: `data/manifest.json`
- 4,854 AI-approved public Packrift product records: `data/products.json`
- 413 operation taxonomy records: `data/operations.json`
- Public generated sidecars: sitemap, robots, `llms.txt`, OpenAPI JSON/YAML, Agent Manifest, AI plugin manifest, DataPackage, RO-Crate, DCAT, DataCite, CFF, Croissant metadata, JSONL exports, dataset card, and public checksum readback
- Five representative generated HTML samples for source/readback parity checks

The live sitemap currently contains 4,893 unique URLs, including 4,854 generated product operation pages and public support/data routes. The public manifest records 2,004,702 crawlable owned Packrift mentions.

## Boundary

This package contains only already-public source code, public data, and public generated sidecars for the Operations Resource Graph. It excludes Vercel project state, deployment receipts, IndexNow receipts, Wayback receipts, AgentShare/Not Human Search readbacks, local QA bodies/headers, original status files, local source paths, credentials, tokens, vendor pricing, internal margin math, customer records, order records, cart records, payment records, private freight data, private feed operations, checkout promises, live availability guarantees, live price guarantees, carrier-rule-compliance claims, solver-optimality claims, third-party endorsement claims, and search-ranking claims.

Current price, inventory, freight, checkout, and purchasing decisions stay on Packrift.com.

## Count Treatment

For the Packrift authority ledger, GitHub repo counts as one verified third-party source surface after public GitHub readback passes. Software Heritage counts as one verified non-GitHub archive/source surface only after the SWH request reaches `succeeded/full` with a non-null snapshot.

Do not count raw files, API views, README views, browser duplicates, the already-counted live Operations Resource Graph routes, the existing Operations Resource Graph Gateway source package, sitemap URLs, live sidecars, IndexNow receipts, Wayback captures, Packrift.com product pages, or this local package folder separately.

## Validation

The validation receipt for this package is `package-validation-2026-06-04-0602-UTC.json`.
