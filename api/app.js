const crypto = require("crypto");
const products = require("../data/products.json");
const operations = require("../data/operations.json");
const manifest = require("../data/manifest.json");
const indexNowKey = "1697c6f1c4239a6775244fac04d0d322";
const agentManifestUpdatedAt = "2026-05-31T19:03:16Z";
const relatedPackriftAssets = [
  {
    title: "Packrift SKU Fit + Substitution Matrix",
    url: "https://packrift-fit-substitution-matrix.vercel.app/",
    description: "Same-family Packrift SKU fit and substitution review candidates with downloadable relationship files.",
  },
  {
    title: "Packrift packaging tools hub",
    url: "https://packrift.com/pages/tools",
    description: "Buyer-facing calculators, tools, and Packrift resource links on the live commerce domain.",
  },
];

const productBySlug = new Map(products.map((product) => [product.slug, product]));
const productsByFamily = products.reduce((acc, product) => {
  if (!acc[product.family]) acc[product.family] = [];
  acc[product.family].push(product);
  return acc;
}, {});

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || "packrift";
}

function money(value) {
  return Number.isFinite(value) ? `$${value.toFixed(2)}` : "source missing";
}

function json(value) {
  return JSON.stringify(value, null, 2);
}

function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function dims(product) {
  const parts = [product.length, product.width, product.height].filter(Boolean);
  return parts.length ? `${parts.join(" x ")} in` : "source missing";
}

function cube(product) {
  return product.length && product.width && product.height ? product.length * product.width * product.height : null;
}

function dimWeight(product, divisor) {
  const c = cube(product);
  return c ? Math.ceil(c / divisor) : null;
}

function operationNote(product, op) {
  const base = `Packrift ${product.sku}: ${op.label}.`;
  const live = " Live price, inventory, checkout, freight, and approval stay on Packrift.com.";
  const missing = product.missing.length ? ` Missing source fields: ${product.missing.join(", ")}.` : " Source graph has the core fields for this check.";
  const facts = {
    "dimensions-check": ` Listed dimensions: ${dims(product)}.`,
    "weight-check": ` Source weight: ${product.weight ? `${product.weight} ${product.weightUnit || "lb"}` : "source missing"}.`,
    "pack-count-normalization": ` Pack count signal: ${product.packCount || "source missing"}.`,
    "product-url-canonical": ` Canonical product URL: ${product.productUrl}.`,
    "source-status-readback": ` Status: ${product.status || "source missing"}; merchant: ${product.merchantStatus || "source missing"} / ${product.merchantAvailability || "source missing"}.`,
    "family-route": ` Family route: ${product.familyLabel}; product type: ${product.productType}.`,
    "material-review": ` Material must be verified from the product title/type before any substitution claim.`,
    "color-selection": ` Color or finish must be verified from the visible product page before use.`,
    "closure-review": ` Closure or assembly is a human-verification field unless stated in the product title.`,
    "inventory-snapshot": ` Source inventory snapshot: ${product.inventory ?? "source missing"}.`,
    "price-snapshot": ` Source price snapshot: ${money(product.price)}.`,
    "unit-economics": ` Unit hints require price and pack count; source price ${money(product.price)}, pack count ${product.packCount || "missing"}.`,
    "quote-readiness": ` Quote packet fields: SKU, title, family, dimensions ${dims(product)}, source URL, and needed quantity.`,
    "substitute-approval": ` Substitute screen must match family, dimensions, material, pack count, and buyer use case.`,
    "receiving-inspection": ` Receive against SKU ${product.sku}, title, family, dimensions ${dims(product)}, and Packrift URL.`,
    "bin-slotting": ` Slotting signal: ${product.familyLabel}, dimensions ${dims(product)}, weight ${product.weight || "missing"}.`,
    "pick-label": ` Picker label: ${product.sku} / ${product.title} / ${product.familyLabel}.`,
    "replenishment": ` Replenishment key: ${product.sku}; source inventory snapshot ${product.inventory ?? "missing"}.`,
    "pallet-storage": ` Pallet planning remains a prompt; no pallet count is inferred from this source graph.`,
    "cube-utilization": ` Cube benchmark: ${cube(product) ? `${cube(product).toFixed(2)} cubic inches` : "blocked until three dimensions are present"}.`,
    "dim-weight": ` DIM planning values: divisor 139 ${dimWeight(product, 139) || "missing"} lb, divisor 166 ${dimWeight(product, 166) || "missing"} lb.`,
    "length-girth": ` Length plus girth requires three dimensions; current dimensions ${dims(product)}.`,
    "void-fill": ` Void-fill review starts from family and dimensions; contents and dunnage are not inferred.`,
    "damage-risk": ` Damage-risk screen uses family ${product.familyLabel}, weight, and dimensions as prompts only.`,
    "returns-repack": ` Returns or repack use needs a real workflow test before approval.`,
    "marketplace-prep": ` Marketplace prep should verify label, pack, routing, and compliance needs against the product page.`,
    "buyer-comparison": ` Compare same-family alternatives by dimensions, material, pack count, price snapshot, and source URL.`,
    "ai-retrieval": ` Retrieval key: SKU ${product.sku}, offer ${product.offerId}, handle ${product.handle}.`,
    "implementation-handoff": ` Handoff bundle: SKU, title, dimensions ${dims(product)}, family, product URL, and missing fields.`,
    "qa-exception": missing,
    "live-commerce-deferral": live,
    "source-hash-record": ` Source-row trace uses product ${product.productId}, variant ${product.variantId}, offer ${product.offerId || "missing"}, and handle ${product.handle}.`,
    "variant-id-check": ` Shopify IDs: product ${product.productId || "missing"}, variant ${product.variantId || "missing"}.`,
    "offer-id-check": ` Merchant offer ID: ${product.offerId || "source missing"}.`,
    "image-status-check": ` Image status from source graph: ${product.imageStatus || "source missing"}.`,
    "availability-caveat": ` Source merchant availability: ${product.merchantAvailability || "source missing"}; live availability still requires Packrift.com.`,
    "dimension-conflict-check": ` Dimension status: ${product.dimensionsStatus || "source missing"}; listed dimensions ${dims(product)}.`,
    "family-hub-linking": ` Family hub: ${product.familyLabel}; family route /families/${slugify(product.family)}.`,
    "tool-router": ` Tool routing starts from family ${product.familyLabel}, dimensions ${dims(product)}, and weight ${product.weight || "missing"}.`,
    "agent-prompt-context": ` Prompt context: Packrift SKU ${product.sku}, ${product.familyLabel}, ${dims(product)}, ${product.productUrl}.`,
    "procurement-note": ` Buyer note should verify ${product.title}, pack count ${product.packCount || "missing"}, source price ${money(product.price)}, and live terms on Packrift.com.`,
    "operations-note": ` Ops note should verify family ${product.familyLabel}, dimensions ${dims(product)}, weight ${product.weight || "missing"}, and source caveats.`,
    "support-note": ` Support note should point customers to ${product.productUrl} for current price, stock, freight, and checkout behavior.`,
    "sales-handoff": ` Sales handoff fields: SKU ${product.sku}, product URL, family ${product.familyLabel}, dimensions ${dims(product)}, source price ${money(product.price)}.`,
    "bundle-compatibility": ` Bundle compatibility needs real workflow review; source pack count is ${product.packCount || "missing"}.`,
    "carton-selection-prompt": ` Carton-selection prompt starts with dimensions ${dims(product)}, weight ${product.weight || "missing"}, and family ${product.familyLabel}.`,
    "carrier-rule-prompt": ` Carrier rule checks require current carrier limits; this page only gives source dimensions ${dims(product)} and weight ${product.weight || "missing"}.`,
    "handling-label-prompt": ` Handling-label needs should be verified from product family ${product.familyLabel}, contents, and workflow exposure.`,
    "storage-temperature-prompt": ` Storage environment assumptions are not sourced; use product page and supplier guidance before applying temperature rules.`,
    "printability-prompt": ` Printability is only relevant after checking product type ${product.productType} and the intended printer/workflow.`,
    "adhesive-prompt": ` Adhesive fit is a verification task; do not infer adhesive behavior from title alone.`,
    "film-gauge-prompt": ` Film-gauge review is source-gated; family ${product.familyLabel} and title must explicitly support any gauge claim.`,
    "board-grade-prompt": ` Board-grade review is source-gated; product type ${product.productType} and title must support any strength claim.`,
    "edge-protection-prompt": ` Edge-protection review depends on contents and handling; this source record does not infer product fragility.`,
    "returns-policy-caveat": ` Returns policy is not derived here; use current Packrift policy and product-page terms.`,
    "purchase-intent-map": ` Purchase-intent fields: SKU ${product.sku}, family ${product.familyLabel}, dimensions ${dims(product)}, source price ${money(product.price)}.`,
    "query-intent-map": ` Query-intent fields: ${product.sku}, ${product.title}, ${product.familyLabel}, ${dims(product)}.`,
    "indexability-record": ` Indexable because the row is AI_APPROVE with SKU, handle, title, product ID, variant ID, and canonical Packrift product URL.`,
    "ledger-accounting": ` Count this as one owned public product-resource page plus one source-backed owned mention row, not as an external backlink.`,
  };
  return `${base}${facts[op.taskId] || ""}${op.taskId === "qa-exception" ? "" : missing}`;
}

function baseUrl(req) {
  const host = req.headers.host || "localhost";
  const proto = req.headers["x-forwarded-proto"] || (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function datasetPaths(base) {
  return [
    { path: "/data/products.json", title: "AI-approved Packrift product records", type: "application/json" },
    { path: "/data/products.jsonl", title: "AI-approved Packrift product records as JSONL", type: "application/x-ndjson" },
    { path: "/data/operations.json", title: "Packrift operation taxonomy", type: "application/json" },
    { path: "/data/operation-records-sample.jsonl", title: "Sample product-operation records", type: "application/x-ndjson" },
    { path: "/data/dataset-card.md", title: "Dataset card", type: "text/markdown" },
    { path: "/metadata.json", title: "MLCommons Croissant 1.1 metadata", type: 'application/ld+json; profile="http://mlcommons.org/croissant/1.1"' },
    { path: "/datapackage.json", title: "Frictionless Data Package metadata", type: "application/json" },
    { path: "/ro-crate-metadata.json", title: "RO-Crate metadata", type: "application/json" },
    { path: "/dcat.jsonld", title: "DCAT JSON-LD metadata", type: "application/ld+json" },
    { path: "/datacite.json", title: "DataCite-ready metadata", type: "application/json" },
    { path: "/CITATION.cff", title: "Citation metadata", type: "text/plain" },
    { path: "/checksums.sha256", title: "SHA-256 checksums", type: "text/plain" },
  ].map((item) => ({ ...item, url: `${base}${item.path}` }));
}

function agentManifest(base) {
  return {
    spec_version: "agentmanifest-0.3",
    name: "Packrift Operations Resource Graph",
    version: "1.0.1",
    description:
      "Packrift Operations Resource Graph is a free, no-auth public reference asset that turns AI-approved Packrift product records into source-backed procurement, warehouse, packing, support, and AI-commerce operation pages. Agents can inspect static product-operation records, family pages, and dataset sidecars without treating them as live quotes, freight approvals, checkout actions, or third-party endorsements.",
    homepage: `${base}/`,
    documentation: `${base}/llms.txt`,
    categories: ["commerce", "logistics", "engineering", "computing"],
    primary_category: "reference",
    endpoints: [
      {
        path: "/llms.txt",
        method: "GET",
        description: "Fetch the compact agent-readable overview, counts, data downloads, and safe-use notes.",
        parameters: [],
        response_description: "Plain text guide for using the Packrift Operations Resource Graph safely.",
      },
      {
        path: "/api",
        method: "GET",
        description: "Fetch a JSON index of public resource-graph endpoints and dataset counts.",
        parameters: [],
        response_description: "JSON endpoint catalog with manifest, OpenAPI, downloads, sitemap, related assets, and count treatment.",
      },
      {
        path: "/openapi.json",
        method: "GET",
        description: "Fetch the OpenAPI map for read-only operations resource graph routes.",
        parameters: [],
        response_description: "OpenAPI 3.1 document for home, operations, family, product, and dataset routes.",
      },
      {
        path: "/sitemap.xml",
        method: "GET",
        description: "Enumerate crawlable operation graph pages and metadata sidecars.",
        parameters: [],
        response_description: "XML sitemap covering support paths, family pages, and AI-approved product operation pages.",
      },
      {
        path: "/data/manifest.json",
        method: "GET",
        description: "Fetch graph counts, source scope, guardrails, and owned mention totals.",
        parameters: [],
        response_description: "JSON manifest with product, operation, family, skipped-row, and crawlable Packrift mention counts.",
      },
      {
        path: "/data/products.json",
        method: "GET",
        description: "Download AI-approved Packrift product records used by the operation graph.",
        parameters: [],
        response_description: "JSON array of Packrift SKU records with dimensions, family, source URL, source state, and missing-field notes.",
      },
      {
        path: "/data/operations.json",
        method: "GET",
        description: "Download the operation taxonomy applied to each product page.",
        parameters: [],
        response_description: "JSON array of operation taxonomy records for procurement, warehouse, packing, support, and AI retrieval prompts.",
      },
      {
        path: "/products/1066-10x6x6-ect-32-kraft-long-corrugated-boxes-25-bundle",
        method: "GET",
        description: "Read a representative SKU operation graph page.",
        parameters: [],
        response_description: "HTML SKU page with source-backed operation records and Packrift.com live-commerce caveats.",
      },
    ],
    authentication: {
      required: false,
      type: "none",
      instructions: null,
    },
    pricing: {
      model: "free",
      free_tier: {
        queries_per_day: null,
        queries_per_month: null,
      },
      paid_tier: null,
      support_url: "https://packrift.com/pages/contact",
    },
    payment: null,
    rate_limits: {
      requests_per_minute: null,
      requests_per_day: null,
    },
    reliability: {
      maintained_by: "organization",
      status_url: null,
      expected_uptime_pct: null,
    },
    agent_notes:
      `Use this manifest as a read-only entry point for ${manifest.products} AI-approved Packrift product pages, ${manifest.operations} operation records per product, and ${manifest.crawlablePackriftMentions} source-backed Packrift mentions. Access is free, and no account, credential, token, API key, password, checkout, carrier account, or payment is required for the public files listed here. Static operation notes are retrieval and workflow prompts only; verify live price, inventory, freight, cart, product fit, buyer requirements, and checkout state on Packrift.com or Packrift MCP before making a buyer-facing recommendation.`,
    contact: {
      email: "farhan@packrift.com",
      support_url: "https://packrift.com/pages/contact",
      github: "https://github.com/Packrift",
    },
    listing_requested: true,
    last_updated: agentManifestUpdatedAt,
  };
}

function relatedAssetHtml() {
  return `<section class="panel"><h2>Related Packrift-owned resources</h2><ul>${relatedPackriftAssets.map((asset) => `<li><a href="${esc(asset.url)}">${esc(asset.title)}</a> - ${esc(asset.description)}</li>`).join("")}</ul><p class="muted">These are Packrift-owned discovery resources. They should not be counted as third-party referring-domain wins.</p></section>`;
}

function relatedAssetText() {
  return relatedPackriftAssets.map((asset) => `- ${asset.title}: ${asset.url} - ${asset.description}`).join("\n");
}

function page(title, description, body, canonical, extraSchema = []) {
  const siteRoot = canonical.replace(/\/(?:operations|families(?:\/[^/]+)?|products\/[^/]+|404)$/, "/");
  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description,
      url: canonical,
      publisher: {
        "@type": "Organization",
        name: "Packrift",
        url: "https://packrift.com/",
      },
      isPartOf: {
        "@type": "WebSite",
        name: "Packrift operations resource graph",
        url: siteRoot,
      },
      relatedLink: relatedPackriftAssets.map((asset) => asset.url),
    },
    ...extraSchema,
  ];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="alternate" type="application/json" href="${esc(siteRoot.replace(/\/$/, ""))}/openapi.json">
  ${schemas.map((schema) => `<script type="application/ld+json">${jsonForScript(schema)}</script>`).join("\n  ")}
  <style>
    body{font-family:Arial,Helvetica,sans-serif;margin:0;color:#172026;background:#f7f8fa;line-height:1.5}
    header,main,footer{max-width:1120px;margin:0 auto;padding:20px}
    header{display:flex;gap:16px;align-items:center;justify-content:space-between}
    nav a{margin-left:14px;color:#1d4f91;text-decoration:none}
    h1{font-size:32px;line-height:1.15;margin:20px 0 10px}
    h2{font-size:22px;margin-top:28px}
    .panel{background:#fff;border:1px solid #d9dee7;border-radius:8px;padding:18px;margin:16px 0}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
    .metric{background:#eef3f8;border:1px solid #d5dde8;border-radius:6px;padding:12px}
    table{width:100%;border-collapse:collapse;background:#fff}
    th,td{border-bottom:1px solid #e3e8ef;padding:8px;text-align:left;vertical-align:top;font-size:14px}
    th{background:#eef3f8}
    code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.95em}
    a{color:#1d4f91}
    .muted{color:#5b6673}
  </style>
</head>
<body>
  <header><a href="/">Packrift operations resource graph</a><nav><a href="/operations">Operations</a><a href="/families">Families</a><a href="https://packrift-fit-substitution-matrix.vercel.app/">Fit Matrix</a><a href="/sitemap.xml">Sitemap</a><a href="https://packrift.com/">Packrift.com</a></nav></header>
  <main>${body}</main>
  <footer><p class="muted">Owned Packrift resource corpus. Count as crawlable owned mentions, not third-party backlinks or referring domains.</p></footer>
</body>
</html>`;
}

function send(res, status, body, type = "text/html; charset=utf-8") {
  res.statusCode = status;
  res.setHeader("content-type", type);
  res.setHeader("cache-control", "public, max-age=3600, s-maxage=86400");
  res.end(body);
}

function home(req, res) {
  const base = baseUrl(req);
  const sampleRows = products.slice(0, 20).map((p) => `<tr><td><a href="/products/${esc(p.slug)}">${esc(p.sku)}</a></td><td>${esc(p.title)}</td><td>${esc(p.familyLabel)}</td><td><a href="${esc(p.productUrl)}">Packrift product</a></td></tr>`).join("");
  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Packrift Operations Resource Graph",
    description: "Source-backed Packrift product operation pages for procurement, warehouse, packing, and AI-commerce workflows.",
    url: `${base}/`,
    creator: {
      "@type": "Organization",
      name: "Packrift",
      url: "https://packrift.com/",
    },
    dateModified: manifest.artifactDate,
    license: "https://packrift.com/policies/terms-of-service",
    citation: relatedPackriftAssets.map((asset) => asset.url),
    distribution: [
      {
        "@type": "DataDownload",
        name: "Packrift Operations Resource Graph manifest",
        encodingFormat: "application/json",
        contentUrl: `${base}/data/manifest.json`,
      },
      {
        "@type": "DataDownload",
        name: "Packrift Operations Resource Graph product records",
        encodingFormat: "application/json",
        contentUrl: `${base}/data/products.json`,
      },
      {
        "@type": "DataDownload",
        name: "Packrift Operations Resource Graph operation taxonomy",
        encodingFormat: "application/json",
        contentUrl: `${base}/data/operations.json`,
      },
      {
        "@type": "DataDownload",
        name: "Packrift Operations Resource Graph Croissant metadata",
        encodingFormat: 'application/ld+json; profile="http://mlcommons.org/croissant/1.1"',
        contentUrl: `${base}/metadata.json`,
      },
      {
        "@type": "DataDownload",
        name: "Packrift Operations Resource Graph OpenAPI descriptor",
        encodingFormat: "application/json",
        contentUrl: `${base}/openapi.json`,
      },
      {
        "@type": "DataDownload",
        name: "Packrift Operations Resource Graph llms.txt",
        encodingFormat: "text/plain",
        contentUrl: `${base}/llms.txt`,
      },
    ],
    variableMeasured: [
      "Packrift SKU",
      "Packrift product family",
      "Packrift product dimensions",
      "Packrift source URL",
      "AI-approved operation record",
    ],
  };
  const body = `<h1>Packrift packaging operations resource graph</h1>
    <p>This public resource graph turns Packrift product-source records into crawlable operation records for procurement, warehouse, packing, and AI-commerce workflows.</p>
    <section class="grid">
      <div class="metric"><strong>${manifest.products.toLocaleString("en-US")}</strong><br>crawlable AI-approved product pages</div>
      <div class="metric"><strong>${manifest.operations}</strong><br>operation records per product</div>
      <div class="metric"><strong>${manifest.crawlablePackriftMentions.toLocaleString("en-US")}</strong><br>source-backed Packrift mentions</div>
      <div class="metric"><strong>${Object.keys(manifest.families).length}</strong><br>product families</div>
    </section>
    <section class="panel"><h2>Guardrails</h2><ul>${manifest.guardrails.map((g) => `<li>${esc(g)}</li>`).join("")}</ul><p class="muted">Skipped rows stay out of the sitemap: ${(manifest.skippedRows || 0).toLocaleString("en-US")} source rows were excluded by the AI_APPROVE gate.</p></section>
    ${relatedAssetHtml()}
    <section class="panel"><h2>Sample product pages</h2><table><thead><tr><th>SKU</th><th>Product</th><th>Family</th><th>Source</th></tr></thead><tbody>${sampleRows}</tbody></table></section>`;
  send(res, 200, page("Packrift operations resource graph", "Source-backed Packrift product operation pages for procurement, warehouse, packing, and AI-commerce workflows.", body, `${base}/`, [datasetSchema]));
}

function operationsPage(req, res) {
  const base = baseUrl(req);
  const rows = operations.map((op) => `<tr><td><code>${esc(op.id)}</code></td><td>${esc(op.label)}</td><td>${esc(op.intent)}</td></tr>`).join("");
  const body = `<h1>Packrift operation records</h1><p>Each product page contains these ${operations.length} operation records.</p><table><thead><tr><th>ID</th><th>Label</th><th>Purpose</th></tr></thead><tbody>${rows}</tbody></table>`;
  send(res, 200, page("Packrift operation records", "The operation taxonomy used by the Packrift packaging operations resource graph.", body, `${base}/operations`));
}

function familiesPage(req, res) {
  const base = baseUrl(req);
  const rows = Object.entries(productsByFamily).sort((a, b) => b[1].length - a[1].length).map(([family, rows]) => `<tr><td><a href="/families/${slugify(family)}">${esc(rows[0].familyLabel)}</a></td><td>${rows.length.toLocaleString("en-US")}</td><td>${(rows.length * operations.length).toLocaleString("en-US")}</td></tr>`).join("");
  const body = `<h1>Packrift product families</h1><table><thead><tr><th>Family</th><th>Product pages</th><th>Crawlable operation mentions</th></tr></thead><tbody>${rows}</tbody></table>`;
  send(res, 200, page("Packrift product families", "Packrift product-family index for the operations resource graph.", body, `${base}/families`));
}

function familyPage(req, res, slug) {
  const base = baseUrl(req);
  const entry = Object.entries(productsByFamily).find(([family]) => slugify(family) === slug);
  if (!entry) return notFound(req, res);
  const [family, rows] = entry;
  const productRows = rows.slice(0, 500).map((p) => `<tr><td><a href="/products/${esc(p.slug)}">${esc(p.sku)}</a></td><td>${esc(p.title)}</td><td>${esc(dims(p))}</td><td><a href="${esc(p.productUrl)}">Packrift</a></td></tr>`).join("");
  const body = `<h1>Packrift ${esc(rows[0].familyLabel)} operation pages</h1><p>${rows.length.toLocaleString("en-US")} product pages and ${(rows.length * operations.length).toLocaleString("en-US")} crawlable operation mentions. Showing the first 500 products for scanability; the sitemap lists every product page.</p><table><thead><tr><th>SKU</th><th>Product</th><th>Dimensions</th><th>Source</th></tr></thead><tbody>${productRows}</tbody></table>`;
  send(res, 200, page(`Packrift ${rows[0].familyLabel} operation pages`, `Packrift ${rows[0].familyLabel} product operation pages in the public resource graph.`, body, `${base}/families/${slugify(family)}`));
}

function productPage(req, res, slug) {
  const base = baseUrl(req);
  const product = productBySlug.get(slug);
  if (!product) return notFound(req, res);
  const opRows = operations.map((op) => `<tr><td>${esc(op.phaseLabel)}</td><td><code>${esc(op.taskId)}</code></td><td>${esc(operationNote(product, op))}</td></tr>`).join("");
  const body = `<h1>${esc(product.title)}</h1>
    <p>Packrift SKU <strong>${esc(product.sku)}</strong> operation graph with ${operations.length} crawlable source-backed records. This page is a public resource record, not a live quote or substitute approval.</p>
    <section class="grid">
      <div class="metric"><strong>Family</strong><br>${esc(product.familyLabel)}</div>
      <div class="metric"><strong>Dimensions</strong><br>${esc(dims(product))}</div>
      <div class="metric"><strong>Weight</strong><br>${esc(product.weight ? `${product.weight} ${product.weightUnit || "lb"}` : "source missing")}</div>
      <div class="metric"><strong>Source</strong><br><a href="${esc(product.productUrl)}">Packrift product page</a></div>
    </section>
    <section class="panel"><h2>Source caveats</h2><p>Missing fields: ${esc(product.missing.length ? product.missing.join(", ") : "none from the compact source gate")}. Current price, inventory, checkout, freight, and buyer approval remain on Packrift.com.</p></section>
    <h2>Operation records</h2><table><thead><tr><th>Phase</th><th>Task</th><th>Source-backed record</th></tr></thead><tbody>${opRows}</tbody></table>`;
  send(res, 200, page(`${product.sku} Packrift operation graph`, `Source-backed Packrift operation records for ${product.sku}: procurement, warehouse, packing, and AI-commerce checks.`, body, `${base}/products/${product.slug}`));
}

function sitemap(req, res) {
  const base = baseUrl(req);
  const urls = [
    `${base}/`,
    `${base}/operations`,
    `${base}/families`,
    `${base}/api`,
    `${base}/api/v1`,
    `${base}/openapi.json`,
    `${base}/openapi.yaml`,
    `${base}/.well-known/openapi.json`,
    `${base}/.well-known/ai-plugin.json`,
    `${base}/agent-manifest.json`,
    `${base}/.well-known/agent-manifest.json`,
    `${base}/llms.txt`,
    `${base}/data/manifest.json`,
    ...datasetPaths(base).map((item) => item.url),
    `${base}/${indexNowKey}.txt`,
    ...Object.keys(productsByFamily).map((family) => `${base}/families/${slugify(family)}`),
    ...products.map((product) => `${base}/products/${product.slug}`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((loc) => `  <url><loc>${esc(loc)}</loc><lastmod>${manifest.artifactDate}</lastmod></url>`).join("\n")}\n</urlset>\n`;
  send(res, 200, body, "application/xml; charset=utf-8");
}

function robots(req, res) {
  const base = baseUrl(req);
  send(res, 200, `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`, "text/plain; charset=utf-8");
}

function llms(req, res) {
  const base = baseUrl(req);
  const datasets = datasetPaths(base).map((item) => `- ${item.title}: ${item.url}`).join("\n");
  const body = `# Packrift operations resource graph\n\n- Home: ${base}/\n- Operations: ${base}/operations\n- Families: ${base}/families\n- API index: ${base}/api\n- OpenAPI: ${base}/openapi.json\n- Agent plugin manifest: ${base}/.well-known/ai-plugin.json\n- Agent Manifest: ${base}/.well-known/agent-manifest.json\n- Manifest: ${base}/data/manifest.json\n- Sitemap: ${base}/sitemap.xml\n- AI-approved products in sitemap: ${manifest.products}\n- Excluded non-approved source rows: ${manifest.skippedRows}\n- Operations per product: ${manifest.operations}\n- Crawlable Packrift mentions: ${manifest.crawlablePackriftMentions}\n\n## Related Packrift-owned resources\n\n${relatedAssetText()}\n\n## Dataset release sidecars\n\n${datasets}\n\nThis is an owned source-backed Packrift resource graph. It is not a third-party backlink corpus.\n`;
  send(res, 200, body, "text/plain; charset=utf-8");
}

function manifestJson(res) {
  send(res, 200, JSON.stringify(manifest, null, 2), "application/json; charset=utf-8");
}

function productJson(res) {
  send(res, 200, json(products), "application/json; charset=utf-8");
}

function productJsonl(res) {
  send(res, 200, `${products.map((product) => JSON.stringify(product)).join("\n")}\n`, "application/x-ndjson; charset=utf-8");
}

function operationsJson(res) {
  send(res, 200, json(operations), "application/json; charset=utf-8");
}

function operationRecordsSample(res) {
  const rows = [];
  for (const product of products.slice(0, 25)) {
    for (const op of operations) {
      rows.push(JSON.stringify({
        sku: product.sku,
        handle: product.handle,
        family: product.family,
        product_url: product.productUrl,
        operation_id: op.id,
        task_id: op.taskId,
        phase: op.phaseLabel,
        label: op.label,
        record: operationNote(product, op),
      }));
    }
  }
  send(res, 200, `${rows.join("\n")}\n`, "application/x-ndjson; charset=utf-8");
}

function datasetCard(base) {
  return `# Packrift Operations Resource Graph Dataset Card

## Summary

Packrift Operations Resource Graph is a source-backed public resource corpus generated from current Packrift catalog records that passed the AI_APPROVE gate. It exposes ${manifest.products.toLocaleString("en-US")} product-resource pages, ${manifest.operations} operation records per product, and ${manifest.crawlablePackriftMentions.toLocaleString("en-US")} crawlable owned Packrift mentions.

## Intended use

- Packaging procurement research
- Warehouse and fulfillment workflow prompts
- AI-commerce retrieval tests
- Packrift catalog quality and source-field audits
- Dataset-venue review packets

## Guardrails

${manifest.guardrails.map((guardrail) => `- ${guardrail}`).join("\n")}

## Files

${datasetPaths(base).map((item) => `- [${item.title}](${item.url})`).join("\n")}
- [Sitemap](${base}/sitemap.xml)
- [OpenAPI descriptor](${base}/openapi.json)

## Related Packrift-owned resources

${relatedPackriftAssets.map((asset) => `- [${asset.title}](${asset.url}) - ${asset.description}`).join("\n")}

## Provenance

- Artifact date: ${manifest.artifactDate}
- Source rows: ${manifest.sourceRows.toLocaleString("en-US")}
- AI_APPROVE rows published: ${manifest.sourceStatusCounts.AI_APPROVE.toLocaleString("en-US")}
- AI_FIX / AI_HOLD rows skipped: ${manifest.skippedRows.toLocaleString("en-US")}

## License and reuse

This release is an owned Packrift resource and discovery asset. Reuse is subject to Packrift's published terms unless Packrift separately approves a dataset license for a third-party repository.
`;
}

function datapackage(base) {
  return {
    profile: "data-package",
    name: "packrift-operations-resource-graph",
    title: "Packrift Operations Resource Graph",
    description: "Source-backed Packrift product operation records for procurement, warehouse, packing, and AI-commerce workflows.",
    homepage: `${base}/`,
    version: manifest.artifactDate,
    created: manifest.artifactDate,
    contributors: [{ title: "Packrift", path: "https://packrift.com/", role: "publisher" }],
    licenses: [{
      name: "LicenseRef-Packrift-Terms",
      title: "Packrift Terms of Service; separate open-data license not yet asserted",
      path: "https://packrift.com/policies/terms-of-service",
    }],
    sources: [{
      title: "Packrift catalog and product source graph",
      path: "https://packrift.com/",
    }],
    resources: [
      { name: "manifest", path: `${base}/data/manifest.json`, format: "json", mediatype: "application/json" },
      { name: "products", path: `${base}/data/products.json`, format: "json", mediatype: "application/json" },
      { name: "products-jsonl", path: `${base}/data/products.jsonl`, format: "jsonl", mediatype: "application/x-ndjson" },
      { name: "operations", path: `${base}/data/operations.json`, format: "json", mediatype: "application/json" },
      { name: "operation-records-sample", path: `${base}/data/operation-records-sample.jsonl`, format: "jsonl", mediatype: "application/x-ndjson" },
      { name: "dataset-card", path: `${base}/data/dataset-card.md`, format: "md", mediatype: "text/markdown" },
    ],
    related_assets: relatedPackriftAssets,
    packrift_counts: {
      products: manifest.products,
      operations_per_product: manifest.operations,
      crawlable_packrift_mentions: manifest.crawlablePackriftMentions,
      skipped_rows: manifest.skippedRows,
    },
  };
}

function roCrate(base) {
  return {
    "@context": "https://w3id.org/ro/crate/1.1/context",
    "@graph": [
      {
        "@id": "ro-crate-metadata.json",
        "@type": "CreativeWork",
        conformsTo: { "@id": "https://w3id.org/ro/crate/1.1" },
        about: { "@id": `${base}/` },
      },
      {
        "@id": `${base}/`,
        "@type": ["Dataset", "WebSite"],
        name: "Packrift Operations Resource Graph",
        description: "Source-backed Packrift product operation records for procurement, warehouse, packing, and AI-commerce workflows.",
        datePublished: manifest.artifactDate,
        publisher: { "@id": "https://packrift.com/#organization" },
        hasPart: datasetPaths(base).map((item) => ({ "@id": item.url })),
        mentions: relatedPackriftAssets.map((asset) => ({ "@id": asset.url })),
      },
      {
        "@id": "https://packrift.com/#organization",
        "@type": "Organization",
        name: "Packrift",
        url: "https://packrift.com/",
      },
      ...relatedPackriftAssets.map((asset) => ({
        "@id": asset.url,
        "@type": ["Dataset", "CreativeWork"],
        name: asset.title,
        description: asset.description,
      })),
      ...datasetPaths(base).map((item) => ({
        "@id": item.url,
        "@type": "File",
        name: item.title,
        encodingFormat: item.type,
      })),
    ],
  };
}

function dcat(base) {
  return {
    "@context": {
      dcat: "http://www.w3.org/ns/dcat#",
      dct: "http://purl.org/dc/terms/",
      foaf: "http://xmlns.com/foaf/0.1/",
      vcard: "http://www.w3.org/2006/vcard/ns#",
    },
    "@id": `${base}/`,
    "@type": "dcat:Dataset",
    "dct:title": "Packrift Operations Resource Graph",
    "dct:description": "Source-backed Packrift product operation records for procurement, warehouse, packing, and AI-commerce workflows.",
    "dct:publisher": {
      "@id": "https://packrift.com/#organization",
      "@type": "foaf:Organization",
      "foaf:name": "Packrift",
    },
    "dct:modified": manifest.artifactDate,
    "dct:relation": relatedPackriftAssets.map((asset) => asset.url),
    "dcat:keyword": ["Packrift", "packaging", "procurement", "warehouse", "AI commerce", "operations graph"],
    "dcat:distribution": datasetPaths(base).map((item) => ({
      "@type": "dcat:Distribution",
      "dct:title": item.title,
      "dcat:mediaType": item.type,
      "dcat:downloadURL": item.url,
    })),
  };
}

function datacite(base) {
  return {
    data: {
      type: "dois",
      attributes: {
        event: "draft",
        titles: [{ title: "Packrift Operations Resource Graph" }],
        creators: [{ name: "Packrift", nameType: "Organizational" }],
        publisher: "Packrift",
        publicationYear: 2026,
        types: { resourceTypeGeneral: "Dataset", resourceType: "Operations resource graph" },
        url: `${base}/`,
        descriptions: [{
          descriptionType: "Abstract",
          description: "Source-backed Packrift product operation records for procurement, warehouse, packing, and AI-commerce workflows.",
        }],
        subjects: [
          { subject: "Packaging procurement" },
          { subject: "AI commerce" },
          { subject: "Warehouse operations" },
          { subject: "Product catalog quality" },
        ],
        relatedIdentifiers: relatedPackriftAssets.map((asset) => ({
          relatedIdentifier: asset.url,
          relatedIdentifierType: "URL",
          relationType: "IsSupplementedBy",
        })),
        rightsList: [{
          rights: "Packrift Terms of Service; separate open-data license not yet asserted",
          rightsUri: "https://packrift.com/policies/terms-of-service",
        }],
      },
    },
  };
}

function fileObject(path, name, encodingFormat, body) {
  return {
    "@id": path,
    "@type": "cr:FileObject",
    name,
    contentUrl: path,
    encodingFormat,
    sha256: sha256(body),
  };
}

function croissant(base) {
  const productsJson = json(products);
  const productsJsonl = `${products.map((product) => JSON.stringify(product)).join("\n")}\n`;
  const operationsJson = json(operations);
  const sampleRows = [];
  for (const product of products.slice(0, 25)) {
    for (const op of operations) {
      sampleRows.push(JSON.stringify({
        sku: product.sku,
        handle: product.handle,
        family: product.family,
        product_url: product.productUrl,
        operation_id: op.id,
        task_id: op.taskId,
        phase: op.phaseLabel,
        label: op.label,
        record: operationNote(product, op),
      }));
    }
  }
  const sampleJsonl = `${sampleRows.join("\n")}\n`;
  return {
    "@context": {
      "@language": "en",
      "@vocab": "https://schema.org/",
      cr: "http://mlcommons.org/croissant/",
      sc: "https://schema.org/",
      dct: "http://purl.org/dc/terms/",
    },
    "@type": "sc:Dataset",
    "@id": `${base}/`,
    conformsTo: "http://mlcommons.org/croissant/1.1",
    name: "Packrift Operations Resource Graph",
    description: "Source-backed Packrift product operation records for procurement, warehouse, packing, and AI-commerce workflows.",
    url: `${base}/`,
    version: manifest.artifactDate,
    dateCreated: manifest.artifactDate,
    datePublished: manifest.artifactDate,
    dateModified: manifest.artifactDate,
    license: "https://packrift.com/policies/terms-of-service",
    citation: relatedPackriftAssets.map((asset) => asset.url),
    "cr:citeAs": `Packrift. (${manifest.artifactDate}). Packrift Operations Resource Graph. ${base}/data/dataset-card.md`,
    creator: {
      "@type": "sc:Organization",
      name: "Packrift",
      url: "https://packrift.com/",
    },
    publisher: {
      "@type": "sc:Organization",
      name: "Packrift",
      url: "https://packrift.com/",
    },
    keywords: ["Packrift", "packaging", "procurement", "warehouse operations", "AI commerce", "operations graph"],
    isAccessibleForFree: true,
    "dct:accessRights": "Public read-only metadata and compact source records; live price, freight, checkout, and order placement remain on Packrift.com.",
    distribution: [
      fileObject(`${base}/data/products.json`, "AI-approved Packrift product records", "application/json", productsJson),
      fileObject(`${base}/data/products.jsonl`, "AI-approved Packrift product records as JSONL", "application/x-ndjson", productsJsonl),
      fileObject(`${base}/data/operations.json`, "Packrift operation taxonomy", "application/json", operationsJson),
      fileObject(`${base}/data/operation-records-sample.jsonl`, "Sample product-operation records", "application/x-ndjson", sampleJsonl),
      fileObject(`${base}/data/dataset-card.md`, "Dataset card", "text/markdown", datasetCard(base)),
    ],
    "cr:recordSet": [
      {
        "@type": "cr:RecordSet",
        name: "products",
        description: `${manifest.products.toLocaleString("en-US")} AI-approved Packrift product records used to generate public product-operation pages.`,
        key: { "@id": "products/sku" },
        field: [
          { "@type": "cr:Field", "@id": "products/sku", name: "sku", dataType: "sc:Text", description: "Packrift SKU." },
          { "@type": "cr:Field", name: "title", dataType: "sc:Text", description: "Product title from the approved source graph." },
          { "@type": "cr:Field", name: "family", dataType: "sc:Text", description: "Normalized Packrift product family." },
          { "@type": "cr:Field", name: "productUrl", dataType: "sc:URL", description: "Canonical Packrift product URL for live commerce checks." },
          { "@type": "cr:Field", name: "length", dataType: "sc:Float", description: "Source length in inches when available." },
          { "@type": "cr:Field", name: "width", dataType: "sc:Float", description: "Source width in inches when available." },
          { "@type": "cr:Field", name: "height", dataType: "sc:Float", description: "Source height in inches when available." },
          { "@type": "cr:Field", name: "price", dataType: "sc:Float", description: "Source price snapshot, not a live quote." },
        ],
      },
      {
        "@type": "cr:RecordSet",
        name: "operations",
        description: `${manifest.operations} operation taxonomy records used on each product page.`,
        key: { "@id": "operations/id" },
        field: [
          { "@type": "cr:Field", "@id": "operations/id", name: "id", dataType: "sc:Text", description: "Operation record identifier." },
          { "@type": "cr:Field", name: "taskId", dataType: "sc:Text", description: "Task identifier used in generated operation notes." },
          { "@type": "cr:Field", name: "phaseLabel", dataType: "sc:Text", description: "Workflow phase label." },
          { "@type": "cr:Field", name: "label", dataType: "sc:Text", description: "Human-readable operation label." },
        ],
      },
    ],
    packriftCounts: {
      products: manifest.products,
      operationsPerProduct: manifest.operations,
      crawlablePackriftMentions: manifest.crawlablePackriftMentions,
      skippedRows: manifest.skippedRows,
    },
    guardrails: manifest.guardrails,
    relatedAssets: relatedPackriftAssets,
  };
}

function citationCff(base) {
  return `cff-version: 1.2.0
message: "If you use this Packrift resource graph, cite the public dataset card and Packrift source URL."
title: "Packrift Operations Resource Graph"
type: dataset
authors:
  - name: "Packrift"
    website: "https://packrift.com/"
date-released: "${manifest.artifactDate}"
url: "${base}/"
abstract: "Source-backed Packrift product operation records for procurement, warehouse, packing, and AI-commerce workflows."
keywords:
  - packaging
  - procurement
  - warehouse operations
  - AI commerce
  - Packrift
references:
${relatedPackriftAssets.map((asset) => `  - type: dataset\n    title: "${asset.title}"\n    url: "${asset.url}"`).join("\n")}
`;
}

function checksumBody(base) {
  const files = [
    ["/data/manifest.json", json(manifest)],
    ["/data/products.json", json(products)],
    ["/data/products.jsonl", `${products.map((product) => JSON.stringify(product)).join("\n")}\n`],
    ["/data/operations.json", json(operations)],
    ["/data/operation-records-sample.jsonl", `${products.slice(0, 25).flatMap((product) => operations.map((op) => JSON.stringify({
      sku: product.sku,
      handle: product.handle,
      family: product.family,
      product_url: product.productUrl,
      operation_id: op.id,
      task_id: op.taskId,
      phase: op.phaseLabel,
      label: op.label,
      record: operationNote(product, op),
    }))).join("\n")}\n`],
    ["/data/dataset-card.md", datasetCard(base)],
    ["/metadata.json", json(croissant(base))],
    ["/datapackage.json", json(datapackage(base))],
    ["/ro-crate-metadata.json", json(roCrate(base))],
    ["/dcat.jsonld", json(dcat(base))],
    ["/datacite.json", json(datacite(base))],
    ["/CITATION.cff", citationCff(base)],
  ];
  return files.map(([path, body]) => `${sha256(body)}  ${path}`).join("\n") + "\n";
}

function apiIndex(req, res) {
  const base = baseUrl(req);
  send(res, 200, json({
    name: "Packrift Operations Resource Graph API",
    description: "Read-only public Packrift resource graph endpoints for owned operation pages, manifest metadata, and crawlable AI-approved product-resource URLs.",
    base_url: base,
    guardrail: "This API describes an owned Packrift resource corpus. It is not a third-party backlink corpus and it does not place orders.",
    openapi: `${base}/openapi.json`,
    agent_manifest: `${base}/.well-known/agent-manifest.json`,
    llms_txt: `${base}/llms.txt`,
    endpoints: {
      home: `${base}/`,
      operations: `${base}/operations`,
      families: `${base}/families`,
      manifest: `${base}/data/manifest.json`,
      dataset_card: `${base}/data/dataset-card.md`,
      croissant: `${base}/metadata.json`,
      datapackage: `${base}/datapackage.json`,
      ro_crate: `${base}/ro-crate-metadata.json`,
      dcat: `${base}/dcat.jsonld`,
      datacite: `${base}/datacite.json`,
      citation: `${base}/CITATION.cff`,
      checksums: `${base}/checksums.sha256`,
      product_page_template: `${base}/products/{slug}`,
      sitemap: `${base}/sitemap.xml`,
    },
    related_assets: relatedPackriftAssets,
    counts: {
      products: manifest.products,
      operations_per_product: manifest.operations,
      crawlable_packrift_mentions: manifest.crawlablePackriftMentions,
      skipped_rows: manifest.skippedRows,
    },
  }), "application/json; charset=utf-8");
}

function openApiSpec(req) {
  const base = baseUrl(req);
  return {
    openapi: "3.1.0",
    info: {
      title: "Packrift Operations Resource Graph",
      version: "2026-05-28",
      description: "Read-only public Packrift resource graph for AI-approved packaging product operation records. It does not place orders or provide live quotes.",
      termsOfService: "https://packrift.com/policies/terms-of-service",
    },
    servers: [{ url: base }],
    paths: {
      "/": {
        get: {
          summary: "Human-readable Packrift Operations Resource Graph home",
          responses: { "200": { description: "HTML page with corpus counts and sample product links" } },
        },
      },
      "/operations": {
        get: {
          summary: "Operation taxonomy",
          responses: { "200": { description: "HTML table of operation records used on each product page" } },
        },
      },
      "/families": {
        get: {
          summary: "Product-family index",
          responses: { "200": { description: "HTML table of Packrift families and operation mention counts" } },
        },
      },
      "/products/{slug}": {
        get: {
          summary: "Product operation page",
          parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "HTML page with source-backed Packrift operation records for one AI-approved product" },
            "404": { description: "Unknown product slug" },
          },
        },
      },
      "/data/manifest.json": {
        get: {
          summary: "Corpus manifest",
          responses: {
            "200": {
              description: "JSON manifest with product, operation, family, skipped-row, and crawlable-mention counts",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      products: { type: "integer" },
                      operations: { type: "integer" },
                      crawlablePackriftMentions: { type: "integer" },
                      skippedRows: { type: "integer" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/data/products.json": {
        get: {
          summary: "AI-approved Packrift product records",
          responses: { "200": { description: "JSON array of AI-approved Packrift product records" } },
        },
      },
      "/data/products.jsonl": {
        get: {
          summary: "AI-approved Packrift product records as JSONL",
          responses: { "200": { description: "Newline-delimited JSON Packrift product records" } },
        },
      },
      "/data/operations.json": {
        get: {
          summary: "Packrift operation taxonomy",
          responses: { "200": { description: "JSON array of operation taxonomy records" } },
        },
      },
      "/data/operation-records-sample.jsonl": {
        get: {
          summary: "Sample product-operation records",
          responses: { "200": { description: "JSONL sample of source-backed product-operation records" } },
        },
      },
      "/metadata.json": {
        get: {
          summary: "MLCommons Croissant 1.1 metadata",
          responses: { "200": { description: "Croissant JSON-LD metadata for the Packrift Operations Resource Graph" } },
        },
      },
      "/datapackage.json": {
        get: {
          summary: "Frictionless Data Package metadata",
          responses: { "200": { description: "Data Package metadata for the Packrift Operations Resource Graph" } },
        },
      },
      "/ro-crate-metadata.json": {
        get: {
          summary: "RO-Crate metadata",
          responses: { "200": { description: "RO-Crate metadata for the Packrift Operations Resource Graph" } },
        },
      },
      "/dcat.jsonld": {
        get: {
          summary: "DCAT JSON-LD metadata",
          responses: { "200": { description: "DCAT JSON-LD dataset metadata" } },
        },
      },
      "/datacite.json": {
        get: {
          summary: "DataCite-ready metadata",
          responses: { "200": { description: "DataCite-style metadata for a future human-auth DOI deposit" } },
        },
      },
    },
  };
}

function openApiJson(req, res) {
  send(res, 200, json(openApiSpec(req)), "application/json; charset=utf-8");
}

function openApiYaml(req, res) {
  const base = baseUrl(req);
  const body = `openapi: 3.1.0
info:
  title: Packrift Operations Resource Graph
  version: "2026-05-28"
  description: Read-only public Packrift resource graph for AI-approved packaging product operation records. It does not place orders or provide live quotes.
servers:
  - url: ${base}
paths:
  /:
    get:
      summary: Human-readable Packrift Operations Resource Graph home
      responses:
        "200":
          description: HTML page with corpus counts and sample product links
  /operations:
    get:
      summary: Operation taxonomy
      responses:
        "200":
          description: HTML table of operation records used on each product page
  /families:
    get:
      summary: Product-family index
      responses:
        "200":
          description: HTML table of Packrift families and operation mention counts
  /products/{slug}:
    get:
      summary: Product operation page
      parameters:
        - name: slug
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: HTML page with source-backed Packrift operation records for one AI-approved product
        "404":
          description: Unknown product slug
  /data/manifest.json:
    get:
      summary: Corpus manifest
      responses:
        "200":
          description: JSON manifest with product, operation, family, skipped-row, and crawlable-mention counts
  /data/products.json:
    get:
      summary: AI-approved Packrift product records
      responses:
        "200":
          description: JSON array of AI-approved Packrift product records
  /data/products.jsonl:
    get:
      summary: AI-approved Packrift product records as JSONL
      responses:
        "200":
          description: Newline-delimited JSON Packrift product records
  /data/operations.json:
    get:
      summary: Packrift operation taxonomy
      responses:
        "200":
          description: JSON array of operation taxonomy records
  /datapackage.json:
    get:
      summary: Frictionless Data Package metadata
      responses:
        "200":
          description: Data Package metadata for the Packrift Operations Resource Graph
  /metadata.json:
    get:
      summary: MLCommons Croissant 1.1 metadata
      responses:
        "200":
          description: Croissant JSON-LD metadata for the Packrift Operations Resource Graph
  /ro-crate-metadata.json:
    get:
      summary: RO-Crate metadata
      responses:
        "200":
          description: RO-Crate metadata for the Packrift Operations Resource Graph
  /dcat.jsonld:
    get:
      summary: DCAT JSON-LD metadata
      responses:
        "200":
          description: DCAT JSON-LD dataset metadata
`;
  send(res, 200, body, "application/yaml; charset=utf-8");
}

function aiPlugin(req, res) {
  const base = baseUrl(req);
  send(res, 200, json({
    schema_version: "v1",
    name_for_human: "Packrift Operations Resource Graph",
    name_for_model: "packrift_operations_resource_graph",
    description_for_human: "Read-only Packrift packaging operations resource graph for AI-approved product records.",
    description_for_model: "Use this read-only Packrift resource graph to inspect source-backed packaging product operation pages, family indexes, and manifest counts. It does not provide live price, freight, checkout, or order placement.",
    auth: { type: "none" },
    api: {
      type: "openapi",
      url: `${base}/openapi.json`,
      is_user_authenticated: false,
    },
    logo_url: "https://packrift.com/favicon.ico",
    contact_email: "support@packrift.com",
    legal_info_url: "https://packrift.com/policies/terms-of-service",
  }), "application/json; charset=utf-8");
}

function notFound(req, res) {
  const base = baseUrl(req);
  send(res, 404, page("Packrift resource not found", "The requested Packrift operation resource page was not found.", "<h1>Not found</h1><p>The sitemap lists the current public Packrift operation pages.</p>", `${base}/404`));
}

module.exports = (req, res) => {
  const url = new URL(req.url, baseUrl(req));
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return home(req, res);
  if (path === "/operations") return operationsPage(req, res);
  if (path === "/families") return familiesPage(req, res);
  if (path.startsWith("/families/")) return familyPage(req, res, decodeURIComponent(path.split("/").pop()));
  if (path.startsWith("/products/")) return productPage(req, res, decodeURIComponent(path.split("/").pop()));
  if (path === "/sitemap.xml") return sitemap(req, res);
  if (path === "/robots.txt") return robots(req, res);
  if (path === "/llms.txt") return llms(req, res);
  if (path === "/api" || path === "/api/v1") return apiIndex(req, res);
  if (path === "/openapi.json" || path === "/.well-known/openapi.json" || path === "/swagger.json") return openApiJson(req, res);
  if (path === "/openapi.yaml") return openApiYaml(req, res);
  if (path === "/.well-known/ai-plugin.json" || path === "/ai-plugin.json") return aiPlugin(req, res);
  if (path === "/agent-manifest.json" || path === "/.well-known/agent-manifest.json") return send(res, 200, json(agentManifest(baseUrl(req))), "application/json; charset=utf-8");
  if (path === "/data/manifest.json") return manifestJson(res);
  if (path === "/data/products.json") return productJson(res);
  if (path === "/data/products.jsonl") return productJsonl(res);
  if (path === "/data/operations.json") return operationsJson(res);
  if (path === "/data/operation-records-sample.jsonl") return operationRecordsSample(res);
  if (path === "/data/dataset-card.md" || path === "/README.md") return send(res, 200, datasetCard(baseUrl(req)), "text/markdown; charset=utf-8");
  if (path === "/metadata.json" || path === "/croissant.jsonld") return send(res, 200, json(croissant(baseUrl(req))), 'application/ld+json; profile="http://mlcommons.org/croissant/1.1"; charset=utf-8');
  if (path === "/datapackage.json") return send(res, 200, json(datapackage(baseUrl(req))), "application/json; charset=utf-8");
  if (path === "/ro-crate-metadata.json") return send(res, 200, json(roCrate(baseUrl(req))), "application/json; charset=utf-8");
  if (path === "/dcat.jsonld") return send(res, 200, json(dcat(baseUrl(req))), "application/ld+json; charset=utf-8");
  if (path === "/datacite.json") return send(res, 200, json(datacite(baseUrl(req))), "application/json; charset=utf-8");
  if (path === "/CITATION.cff") return send(res, 200, citationCff(baseUrl(req)), "text/plain; charset=utf-8");
  if (path === "/checksums.sha256") return send(res, 200, checksumBody(baseUrl(req)), "text/plain; charset=utf-8");
  if (path === `/${indexNowKey}.txt`) return send(res, 200, indexNowKey, "text/plain; charset=utf-8");
  return notFound(req, res);
};
