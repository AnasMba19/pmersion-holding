# PMersion : privacy / HTTPS release gate (2026-11-21)

**Status: review only, DO NOT merge `docs/privacy-https-20261121` into live `main` without express approval.**

## Published baseline (verified 2026-11-21 on Anas86)

- `http://pmersion.com/` -> **301** `https://pmersion.com/`.
- `http://pmersion.com/beta/` -> **301** `https://pmersion.com/beta/`.
- The HTTPS paths answer **200** and **no HSTS response header was observed**.
- `https://pmersion.com/confidentialite` and `https://pmersion.com/beta/privacy` returned 404 before this branch.
- The hostname currently returns **GitHub Pages**. Never claim HSTS is active until it is present in an actual HTTPS response.

## Paired source branch

Source branch `AnasMba19/pmersion:feat/p1-platform-privacy-identity` adds a static `/beta/confidentialite.html`, an installable PWA manifest with PNG icons, links to the policy draft, a lightweight product-specific visual and an automated HTTPS checker. All functionality remains **unpublished**.

This holding branch stages `/confidentialite.html` for the root site; its content matches the beta draft. It is **noindex** and visibly unfinished. Keep all policy declarations factual and review them against the code and providers, not generated assumptions.

## Blockers before publication

1. Confirm the legal identity and usable GDPR contact of the responsible controller and the separate legal notice.
2. Confirm legal bases by purpose, retention periods, subcontractor list, provider locations and international transfers.
3. Audit all actually delivered cookies/trackers in a clean browser and collect consent only where required by law.
4. Review P-Mero remote inference disclosures and contract/privacy terms. Check that simulated professional data is not sent as real personal data.
5. Remove noindex and all provisional warnings only after legal review, retaining a version/date and update process.
6. Validate release SHA, CI/Linux/security, the two static document URLs, link accessibility and HTTPS after deployment.
7. Keep GitHub Pages HTTPS redirect; HSTS is a later hosting/HTTP-layer action requiring explicit infrastructure authorization. Do not change DNS automatically.

No payment, production deployment or DNS update was executed to prepare this branch.
