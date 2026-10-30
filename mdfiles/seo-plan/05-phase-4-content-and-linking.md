# Phase 4 — Content, Internal Linking & Credibility (E-E-A-T)

| | |
|---|---|
| **Status** | Not started |
| **Goal** | Give Google something worth ranking: deep, original, sourced, trilingual articles about Sindh, organised in topic clusters and strongly interlinked, written by identifiable authors. |
| **Issues** | SEO-02 (content), 14 (linking), 22 (E-E-A-T) |
| **Depends on** | Engineering: Phase 2 (resolver, hubs, schema). Editorial work can start as soon as Phase 1 ships. Decision **D-7** (authors, references). |
| **Estimate** | Engineering 3–5 days. Editorial is ongoing (owner/editor). |
| **Owners** | Engineering: TBD · Editorial lead: **owner to assign** |

---

## Why this phase matters most for rankings

The audit found **0 published articles** in History, Culture, Geography and Posts. Technical fixes make the site crawlable, but rankings come from content that answers searchers better than the current results. Those results are led by Wikipedia (*Culture of Sindh*, *History of Sindh*), Arab News, LiveHistoryIndia and real-estate or tourism blogs (e.g. Graana). Their strengths are depth, citations and authority. TheSindh.com's advantages are **original, sourced coverage in Sindhi, Urdu and English** — Sindhi in particular is under-served — plus local expertise.

---

## Part A — Engineering tasks

### P4-T1 · Content model upgrade for articles

For History, Culture, Geography (and Literature/Places if added), make sure each content type has these fields (add any that are missing via the Content Type builder or a migration, coordinated with the CMS modernisation work):

| Field | Purpose |
|---|---|
| `title`, `slug` (editable, D-4) | Headline, URL |
| `summary` (160–300 chars) | Intro paragraph + default meta description |
| `body` (rich text / MDX) | Main article; H2/H3 structure |
| `featured_image` + `featured_image_alt` + `image_credit` | LCP, OG, image search, licensing |
| `author_id` (relation to authors) | E-E-A-T, Person schema |
| `reviewed_by_id`, `reviewed_at` (optional) | Expert review signal for historical accuracy |
| `references` (repeatable: title, author, publisher, year, URL) | Citations → `citation` schema, credibility |
| `related_entries` (relation, many) | Editorial internal links |
| `places` / `entities` (repeatable: name, Wikipedia/Wikidata URL) | `about` / `mentions` schema |
| `period` (e.g. "c. 2500 BCE", "Talpur era") for History | Timelines, hubs |
| `location` (lat/lng, district) for Places/Geography | `Place` schema, future maps |
| `seo_settings` (Phase 6 panel) | Overrides |

### P4-T2 · Authors and trust pages (SEO-22) — D-7

- `authors` (or extend `users`): `name`, `slug`, `bio` (per language), `avatar`, `role` / credentials, `same_as` (social/academic profiles), `is_public`.
- Replace the free-text `data['author_name']` in posts and the hard-coded "Admin" with the relation. Migrate existing values.
- Author pages `/author/{slug}`: bio, credentials, article list, `ProfilePage` + `Person` schema (wired into Phase 2 schema nodes).
- Rebuild the test "Page" type (D-6) as a real **Pages** type and publish: **About** (mission, who runs the site, funding), **Editorial policy** (sourcing, fact-checking, corrections, AI-translation disclosure), **Contact**, **Privacy policy**, **Terms**. Link them in the footer (P1-T10).
- Article template: show author byline (linked), published and updated dates, "reviewed by", a references list, and the image credit.

### P4-T3 · Internal linking system

- **Homepage:** render real content. Use `recentContent` (already passed by `FrontendController::home`, not rendered by `Public/Home.tsx`) plus featured items (`is_featured`) per section, and links to pillar pages and topic hubs. **Remove the fake fallback stats** (50/25/10/100); show real counts or hide the stats block until there's enough content.
- **Section landings** (`/history`, `/culture`, `/geography`): intro copy (≥ 300 words, translated), featured pillar articles, topic hub chips, latest items.
- **Article pages:** breadcrumbs (visible, matching the JSON-LD), "In this topic" (same category), editor-chosen related entries, previous/next (already: `ContentManagerNeighborResolver`), "Popular / recent" rails (already: `ContentManagerArticleDiscoveryResolver`) restricted to the same language.
- **Contextual links in the body:** encourage editors to link entity names on first mention (Phase 6 can suggest links automatically from the entity list).
- **Navigation:** add Literature / Places / People sections to the header once they have content. Avoid empty sections.
- Make sure all of the above render as real `<a href>` links (Inertia `<Link>` renders anchors) and are present in the fallback body (P1-T2) or SSR.

### P4-T4 · Timeline and place features (optional, high engagement)

- `/history/timeline`: chronological list of History entries by `period`, with `ItemList` schema.
- Places: district and site pages with `Place` / `TouristAttraction` schema and maps (lazy-loaded).

---

## Part B — Editorial plan (owner / editor)

### Pillar and cluster map (starting set)

Each **pillar** is a long, comprehensive guide (2,500–5,000 words) that links to every cluster article. Each **cluster** (1,200–2,500 words) answers one specific search intent and links back to its pillar and to 2–3 siblings.

| Pillar | Cluster articles (examples) |
|---|---|
| **History of Sindh** (`/history/history-of-sindh`) | Indus Valley Civilisation in Sindh · Mohenjo-daro: city, people, decline · Amri and Kot Diji cultures · Arab conquest of Sindh (712 CE) · Soomra and Samma dynasties · Makli Necropolis · Arghun and Tarkhan rule · Kalhora era · Talpur Mirs · British annexation (1843) and Bombay Presidency · Separation of Sindh (1936) · Partition and Sindh · Sindh since 1947 |
| **Sindhi Culture** (`/culture/sindhi-culture`) | Ajrak: history, motifs, making · Sindhi topi · Sindhi Culture Day · Sufi tradition and shrines (Bhit Shah, Sehwan) · Sindhi music and instruments (Alghoza, Yaktaro, Borindo) · Sindhi cuisine · Weddings and rituals · Handicrafts (Rilli, pottery of Hala) · Festivals and melas |
| **Geography of Sindh** (`/geography/geography-of-sindh`) | Indus River and delta · Thar Desert · Kirthar Range and Gorakh Hill · Lakes (Keenjhar, Manchar, Haleji) · Coastline and mangroves · Climate · Districts and divisions · Wildlife (Indus river dolphin) |
| **Sindhi Language & Literature** (new section, recommended) | Sindhi script history (Arabic-Sindhi, Devanagari, Khudabadi) · Shah Abdul Latif Bhittai and *Shah Jo Risalo* · Sachal Sarmast · Sami · Modern Sindhi literature · Sindhi proverbs |
| **Historic Places** (new section, recommended) | Mohenjo-daro site guide · Makli · Ranikot Fort · Chaukhandi tombs · Kot Diji Fort · Shah Jahan Mosque, Thatta · Sehwan Sharif · Bhambore |

**Publishing target before link-building:** at least 5 pillars and 30 clusters, each in Sindhi and English (Urdu as capacity allows). Re-check the list against Search Console queries every month after launch, and add articles for queries with impressions but no good page.

### Article quality checklist (for every piece)

- [ ] Answers the main question in the first 2–3 sentences; clear H2/H3 outline.
- [ ] Original writing (no copying from Wikipedia or books); AI-assisted drafts must be fact-checked and edited by a human (disclosed per the editorial policy).
- [ ] At least 3 credible references (academic, museum, government, reputable press) in the `references` field; dates and figures cited.
- [ ] Named author with a bio; reviewer for historical claims where possible.
- [ ] Featured image with real alt text, credit and licence; extra images with captions.
- [ ] Links: up to the pillar, across to 2–3 related clusters, out to 1–2 authoritative sources.
- [ ] Meta title ≤ 60 chars, meta description 120–160 chars, written per language (Phase 6 panel helps).
- [ ] Translation reviewed by a native speaker (AI translation output must be edited before publishing).
- [ ] Updated date changed only for substantive edits.

### Content operations

- Editorial calendar: 2–3 articles per week per language is a realistic start.
- Refresh cycle: review the top 20 pages quarterly (accuracy, links, images).
- Off-site (later): outreach to Sindhi cultural institutions, universities and museums for citations and links; Wikipedia references only where genuinely appropriate.

---

## Acceptance criteria

- [ ] Content model fields (P4-T1) available to editors.
- [ ] Authors with public profiles; no "Admin" bylines on public pages.
- [ ] About, Editorial policy, Contact, Privacy and Terms published and linked.
- [ ] Homepage, section pages and article pages show real internal links (homepage links to ≥ 12 articles once content exists); no fake stats.
- [ ] Editorial: 5 pillars + 30 clusters published (tracked in the status board, not a launch blocker for the engineering work).

## Measuring impact

GSC: impressions and clicks per pillar URL group (use URL-prefix filters `/history/`, `/culture/`, …), number of queries ranking in the top 10, and non-branded click share. GA4: engaged sessions, scroll depth, internal link click-through.

## Implementation notes

_Track content-model changes coordinated with the CMS modernisation session here._
