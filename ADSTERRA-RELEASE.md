# Adsterra Social Bar integration

Production main includes the optional adult-consent entry point on the homepage and worksheet directory automatically. No custom Cloudflare build variable is required. The publisher-supplied script at `https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7` with `data-cfasync="false"` is appended to the body only after the visitor's voluntary choice. Preview builds, generator pages, policies, query/hash URLs and non-apex domains do not load the script.

The owner has requested code-controlled production activation. Adsterra publisher approval, mixed-audience suitability and real delivery are not independently verified. The MATH-12 audience review remains an outstanding operational responsibility; the adult self-declaration is not verified age or parental consent. Confirm the publisher account, mainstream ad categories, provider acceptance of the delayed placement and applicable privacy rules. Disable the integration if it is unsuitable.

Verify real mobile and desktop behavior without clicking your own ads; check that refusing consent produces no vendor requests, and verify actual ad delivery separately from mocked CI. To disable on the next deployment, change SOCIAL_BAR_ENABLED to false in src/lib/social-bar.mjs and deploy main. No custom environment settings needed. Reloading stops the current page's loader but cannot reverse earlier third-party requests or delete cookies already set.

No paid dependency, new index URL, or PDF changes.
