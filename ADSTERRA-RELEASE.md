# Adsterra Social Bar release gate

The owner supplied the publisher snippet for `https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7` with `data-cfasync="false"`. The integration appends that exact script element as the last body child, after a voluntary choice. It is not a raw auto-executing script in static HTML.

Default: off, including preview builds. The existing project plan MATH-12 requires an audience/child suitability review before advertising goes live.

Before enabling:
1. Confirm the domain and code in the Adsterra publisher dashboard; confirm that the ad categories are mainstream, suitable for the educational audience, and that this consent-delayed placement is accepted by Adsterra. Ask the provider about child-directed/mixed-audience traffic, tracking, and applicable privacy requirements. Obtain any required policy/consent review. Do not assume an adult self-declaration is sufficient legal compliance.
2. In Cloudflare Pages math-works > Settings > Variables and Secrets, set the production build variable ADSTERRA_SOCIAL_BAR_APPROVED=true and redeploy main only after completing the above. The optional panel appears only on the owned HTTPS apex homepage and /worksheets/ without search/hash, never on generators, grade drills, policies or previews.
3. Verify an actual adult opt-in on a real browser with the provider's approved settings, no ad network calls before consent, and no ad interference with the worksheet navigation. Do not click your own ads. Test mobile, withdrawal by reload, and real ad creative suitability. The source/static tests use no real vendor calls and cannot establish real impressions or legal compliance.
4. To disable immediately for subsequent deployments, remove the variable or set it to false and redeploy. A reload or navigation stops the site's loader for that page; it cannot reverse third-party requests or cookies already set.

No paid dependency, new index URL, or PDF changes. Real ad delivery and provider approval are NOT RUN / UNVERIFIED.
