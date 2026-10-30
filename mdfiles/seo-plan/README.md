# TheSindh.com — SEO Implementation Plan

This folder is the working plan for fixing TheSindh.com's search visibility. It turns the findings in [audit-2026-10-30.md](audit-2026-10-30.md) into phases an engineer (human or agent) can pick up and execute without repeating the investigation.

> **Status: PLANNING — not started.** No phase may begin until (1) the in-flight upgrade work by other sessions has landed, (2) the [readiness gate](00-readiness-gate.md) passes, and (3) the project owner approves the phase and its decisions in [01-decisions.md](01-decisions.md). Production deployment needs separate authorisation for every phase.

---

## Documents

| File | Purpose | Read when |
|---|---|---|
| [audit-2026-10-30.md](audit-2026-10-30.md) | Original audit: evidence, root causes, issue register (SEO-01 … SEO-27), baselines | Background for every phase |
| [00-readiness-gate.md](00-readiness-gate.md) | Entry criteria after the other agents finish; re-baseline every finding; overlap map | **First**, before any phase |
| [01-decisions.md](01-decisions.md) | Decision register (D-1 … D-10) for the owner to fill in | Before approving a phase |
| [02-phase-1-critical-fixes.md](02-phase-1-critical-fixes.md) | Crawlable HTML, status codes, redirects, test-content cleanup, titles, analytics | Phase 1 |
| [03-phase-2-technical-foundation.md](03-phase-2-technical-foundation.md) | URL resolver, sitemaps, canonicals, schema, redirects, taxonomy hubs | Phase 2 |
| [04-phase-3-performance.md](04-phase-3-performance.md) | Bundle size, payload, caching, images, fonts, optional SSR | Phase 3 |
| [05-phase-4-content-and-linking.md](05-phase-4-content-and-linking.md) | Content model, pillars and clusters, internal linking, E-E-A-T | Phase 4 (runs alongside editorial work) |
| [06-phase-5-multilingual.md](06-phase-5-multilingual.md) | Locale URLs, hreflang, per-language slugs and metadata | Phase 5 |
| [07-phase-6-cms-seo.md](07-phase-6-cms-seo.md) | Editor SEO panel, validation, redirect manager, permissions | Phase 6 |
| [08-phase-7-monitoring.md](08-phase-7-monitoring.md) | GSC, GA4, RUM, automated SEO regression tests, reporting | Phase 7 (starts in Phase 1, continues) |

---

## Sequencing

```
            ┌───────────────────────────────┐
 Other      │ CMS modernisation + design    │  (in flight — see 00-readiness-gate.md §2)
 sessions → │ refresh + language-font work  │
            └──────────────┬────────────────┘
                           ▼
                 00 Readiness gate (re-baseline, decisions, GSC access)
                           ▼
                 Phase 1  Critical fixes ──────────────┐
                           ▼                           │ Phase 7 measurement
                 Phase 2  Technical foundation         │ (GSC/GA4 set up in Phase 1,
                     ▼               ▼                 │  tests grow every phase)
          Phase 3 Performance   Phase 5 Multilingual   │
                     ▼               ▼                 │
                 Phase 6  CMS SEO tooling              │
                                                       │
 Phase 4 Content & linking: engineering after Phase 2; │
 editorial work can start as soon as Phase 1 ships ────┘
```

**Hard dependencies**
- Phase 2 needs Phase 1 (the server-rendered head is the vehicle for canonical, robots and hreflang tags).
- Phase 5 needs Phase 2 (the `PublicUrlResolver` and sitemap index), and decision D-3.
- Phase 6 needs Phase 2 (the redirects table) and Phase 5 (per-language SEO fields), or ships language-agnostic and is extended later.
- Phase 3 optional SSR needs decision D-1(b) and a hosting change.

---

## Status board

Update this table as work moves. One owner per phase. Link the PR or commit.

| Phase | Status | Owner | Approved by / date | Started | Shipped to prod | Notes |
|---|---|---|---|---|---|---|
| 00 Readiness gate | Not started | — | — | — | n/a | Waiting on other sessions |
| 1 Critical fixes | Not started | — | — | — | — | |
| 2 Technical foundation | Not started | — | — | — | — | |
| 3 Performance | Not started | — | — | — | — | |
| 4 Content & linking | Not started | — | — | — | — | Editorial owner needed |
| 5 Multilingual | Not started | — | — | — | — | Blocked by D-3 |
| 6 CMS SEO | Not started | — | — | — | — | |
| 7 Monitoring | Not started | — | — | — | — | GSC access needed |

Status values: `Not started` · `Ready` (gate passed + approved) · `In progress` · `In review` · `Done (staging)` · `Shipped`.

---

## Working rules for whoever implements

1. **Re-verify before you fix.** The audit is a snapshot from 30 Oct 2026. Other sessions are changing the same files. Run the phase's "pre-checks" first and record anything already fixed or changed.
2. **One phase per branch** (`seo/phase-1-critical-fixes`, …). Small commits per task ID (`P1-T3: return real 404 from fallback route`).
3. **Tests first where practical.** Every task lists its tests. Pest feature tests live in `tests/Feature/Seo/`.
4. **No production changes without sign-off.** That covers hosting, docroot, DB data cleanup and DNS. Each needs the decision recorded in `01-decisions.md`.
5. **Preserve existing behaviour.** The admin panel, preview mode, comments, chat, the language switcher and the page builder must keep working. Each phase lists its regression checks.
6. **Keep this folder current.** Tick acceptance criteria, update the status board, and add findings to the phase doc's "Implementation notes" section instead of creating new report files.

## Issue → phase map

| Issue | Title (short) | Severity | Phase |
|---|---|---|---|
| SEO-01 | Empty HTML for crawlers (no SSR / no server head) | Critical | 1 (head + body), 3 (optional SSR) |
| SEO-02 | No published content; test content indexed | Critical | 1 (cleanup), 4 (content) |
| SEO-03 | `/public/*` duplicates and trailing-slash redirects | Critical | 1 |
| SEO-04 | Soft 404 from fallback route | Critical | 1 |
| SEO-05 | Session-based language; invalid hreflang | High | 1 (stop-gap), 5 |
| SEO-06 | `__()` third argument misuse → English metadata | High | 1 |
| SEO-07 | Duplicated title suffix | High | 1 |
| SEO-08 | Sitemap accuracy; `/blog` vs `/posts` URLs | High | 1 (cleanup), 2 (rebuild) |
| SEO-09 | Broken default OG image / logo | High | 1 |
| SEO-10 | ID duplicates; pagination/filter canonicals | High | 2 |
| SEO-11 | Structured data misrepresents the site | High | 2 |
| SEO-12 | Placeholder GA ID; no measurement | High | 1, 7 |
| SEO-13 | Heavy bundles and payloads; no caching | High | 3 |
| SEO-14 | Weak internal linking; no topic hubs; 404 footer links | High | 1 (footer), 2 (hubs), 4 |
| SEO-15 | Entry SEO ignores translations | Medium | 2, 5 |
| SEO-16 | Expiring signed media URLs on public pages | Medium | 2 |
| SEO-17 | Unoptimised images and fonts | Medium | 3 |
| SEO-18 | Sindhi slugs; no redirect on slug change | Medium | 2 (redirects), 5 (slug policy) |
| SEO-19 | Production drifts from repo; no deploy process | Medium | 00 gate, 1 |
| SEO-20 | Two robots.txt sources | Medium | 2 |
| SEO-21 | Limited CMS SEO controls | Medium | 6 |
| SEO-22 | Weak E-E-A-T (authors, about, sources) | Medium | 4 |
| SEO-23 | CDN 403 to Googlebot UA (verify) | Verify | 00 gate |
| SEO-24 | Meta keywords output | Low | 2 |
| SEO-25 | `view_count` written on every hit incl. bots | Low | 3 |
| SEO-26 | Public manifest / API exposure | Low | 3 |
| SEO-27 | llms.txt, IndexNow, RSS | Enhancement | 7 |

## Effort summary (engineering, one developer)

| Phase | Estimate | Notes |
|---|---|---|
| 00 Gate | 0.5–1 day | Mostly verification and owner input |
| 1 | 4–6 days | |
| 2 | 6–8 days | Includes 2 migrations |
| 3 | 5–8 days | +2–4 days if true SSR is approved |
| 4 | 3–5 days engineering | Editorial work is ongoing and separate |
| 5 | 5–8 days | Highest regression risk |
| 6 | 4–6 days | |
| 7 | 2–3 days | Plus ongoing monthly review |
| **Total** | **≈30–45 engineering days** | Spread over 8–12 weeks with review cycles |
