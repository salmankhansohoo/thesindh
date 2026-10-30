# Phase 7 — Monitoring, Measurement & Regression Protection

| | |
|---|---|
| **Status** | Not started (set-up tasks start in Phase 1; this phase completes and automates them) |
| **Goal** | Know whether SEO work is paying off, catch regressions before Google does, and give the owner a simple monthly view. |
| **Issues** | SEO-12, 27; supports all phases |
| **Depends on** | GA4 and GSC access (gate §1). Decision **D-8** (`web-vitals`). |
| **Estimate** | 2–3 engineering days + about 1 hour per month of review |
| **Branch** | `seo/phase-7-monitoring` |

---

## Tasks

### P7-T1 · Search Console and Bing set-up (start in Phase 1)

- GSC **Domain property** via DNS TXT (covers http/https, www and non-www). Add users: owner (full), developers (restricted).
- Submit `/sitemap.xml` (the index after Phase 2). Remove stale sitemaps (`news-sitemap.xml` if dropped).
- Bing Webmaster Tools: import from GSC; submit the sitemap; enable **IndexNow** (SEO-27). Ping on publish from a queued job with a key file at `/{key}.txt`.
- Optional (Phase 5): URL-prefix properties for `/en/` and `/ur/`.

### P7-T2 · GA4 measurement plan

| Item | Definition |
|---|---|
| Page views | Initial load plus Inertia navigations (P1-T9) |
| Custom dimensions | `content_language`, `content_section` (history/culture/geography/posts/page), `content_type`, `author`, `published_year` |
| Events | `language_switch`, `share` (method), `comment_submit`, `chat_open`, `internal_search` (if built), `outbound_reference_click` |
| Conversions | Engaged session (default), `comment_submit`, newsletter (future) |
| Channel | Organic Search report filtered by landing-page group |

- Push the dimensions from page props via a small `analytics.ts` helper on navigation (no PII).
- Link GA4 ↔ GSC for the Search Console reports in GA4.
- Consent mode per D-10 / owner decision.

### P7-T3 · Real-user Core Web Vitals

- Add `web-vitals` (D-8). Report `LCP`, `INP`, `CLS`, `TTFB`, `FCP` to GA4 as events with `metric_value`, `metric_rating`, `page_template` (Inertia component name) and `content_language`.
- GA4 exploration "CWV by template" (p75 per metric).
- Complement with PageSpeed Insights / CrUX for origin-level field data once traffic allows.

### P7-T4 · Automated SEO regression tests (CI)

Consolidate the tests written in earlier phases into a suite run on every PR (`php artisan test --testsuite=Feature --filter=Seo`):

| Test | Asserts |
|---|---|
| `StatusCodesTest` | 200/301/404/410 matrix (P1-T6, P2-T2) |
| `HeadTagsTest` | One title, description, canonical, robots, OG, valid JSON-LD for every public template (P1-T1) |
| `SitemapIntegrityTest` | Valid XML; every `loc` 200 + self-canonical; exclusions (P2-T3) |
| `CanonicalPolicyTest` | Pagination, filters, ID URLs (P2-T2) |
| `RedirectsTest` | Redirect middleware behaviour (P2-T5) |
| `RobotsTest` | Production vs non-production output (P2-T8) |
| `HreflangTest`, `LocaleRoutingTest` | Phase 5 |
| `StructuredDataSnapshotTest` | JSON-LD per template matches the snapshot (P2-T4) |

Add a **Lighthouse CI** job (or `unlighthouse`) against staging for `/`, `/history`, an entry and `/posts`, with budgets: performance ≥ 85, SEO = 100, JS ≤ 200 KB gzip. Fail the build on regression.

### P7-T5 · Production monitors

- Uptime and status monitors (any uptime service): `/`, `/history`, `/sitemap.xml` (expects XML with ≥ N URLs), `/robots.txt` (expects `Sitemap:` line, and **no** `Disallow: /` in production).
- Weekly scheduled command `php artisan seo:health` (emails or logs): sitemap URL sample status check, pages missing descriptions (`seo:audit` from P6-T3), redirect chains, top 404s from the 404 log, SSR fallback rate (if SSR).
- Alert on: robots.txt changes in production, a sudden drop in sitemap URL count (> 20%), and a spike in 5xx responses.

### P7-T6 · Reporting cadence and KPIs

**Weekly (during Phases 1–3):** GSC Pages report (indexed vs not indexed reasons), crawl stats, sitemap status, any manual actions or security issues.

**Monthly report** (one page; template at `mdfiles/seo-plan/reports/YYYY-MM.md`):

| KPI | Source | Baseline (gate) | Target (6 months) |
|---|---|---|---|
| Indexed pages (valid) | GSC Pages | TBD at gate | ≥ 90% of sitemap URLs |
| Organic clicks / impressions | GSC Performance | TBD | Growth month-on-month; set targets after 2 months of data |
| Non-branded queries in top 10 | GSC (exclude "thesindh", "the sindh") | TBD | ≥ 50 queries |
| Clicks per language (`/`, `/en/`, `/ur/`) | GSC page filter | n/a until Phase 5 | Each language contributing |
| CWV pass rate (p75) | CrUX / RUM | TBD | ≥ 75% good URLs |
| Coverage errors (soft 404, redirect errors, server errors) | GSC | Soft 404 present | 0 |
| Published cornerstone articles | CMS | 0 | 5 pillars + 30 clusters |
| Engaged sessions from organic | GA4 | none (no GA) | Baseline after 1 month, then growth |

**Annotate** every release that touches SEO (GA4 annotations, or a changelog in the monthly report) so changes can be linked to movements.

### P7-T7 · Enhancements (SEO-27, optional)

- `llms.txt` at the root summarising the site's sections (cheap; low certainty of value).
- RSS/Atom feeds per section (`/history/feed.xml`) for aggregators and discovery.
- IndexNow (P7-T1).

---

## Acceptance criteria

- [ ] GSC and Bing verified; sitemaps submitted with no errors.
- [ ] GA4 collecting page views with custom dimensions; GSC linked.
- [ ] RUM CWV data flowing, with a report by template.
- [ ] SEO test suite and Lighthouse CI run on every PR.
- [ ] Production monitors and the weekly `seo:health` job active.
- [ ] The first monthly report is produced against the gate baselines.

## Implementation notes

_Record property IDs (not secrets), dashboards and report links here._
