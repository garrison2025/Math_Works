# Adsterra Social Bar integration

Owner-requested change: production homepage and worksheet directory initiate Social Bar automatically, without a visitor click or a custom Cloudflare environment variable. The exact supplied URL `https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7` and `data-cfasync="false"` are retained. The loader appends one script to the end of the body only on the purchased HTTPS apex, without query parameters, unknown fragments, GPC or print mode. Ordinary in-page anchors #how-it-works and #main-content remain eligible. Worksheet generators, answers, PDFs, policy pages and previews remain excluded. Parameterized links provide an ad-free entry path, not persistent consent or legal compliance.

Adsterra publisher approval, mainstream/child-appropriate creative settings, contextual-only processing, consent requirements and actual delivery are not verified. MATH-12 audience suitability is still an outstanding operational responsibility. The owner must verify ad-network terms, applicable privacy and child-directed/mixed-audience rules, and disable the integration if unsuitable. Automatic script loading is not guaranteed ad rendering.

Tests intercept the vendor script and make no real ad requests or impressions. Live HTML verification checks loader placement and scope only. To disable for subsequent deployments, set SOCIAL_BAR_ENABLED=false in src/lib/social-bar.mjs and deploy main; no Cloudflare variables are needed.

No paid dependency, new index URL, or PDF changes.

2026-12-08: removed the blanket fragment restriction for ordinary navigation anchors; retained explicit ad-free links, unknown share fragments, GPC, print mode and all generator/child-use exclusions. No click-to-enable UI or new placement was added.
