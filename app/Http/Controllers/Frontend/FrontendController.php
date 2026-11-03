<?php

namespace App\Http\Controllers\Frontend;

use App\Services\Entries\EntryTable;
use App\Http\Controllers\Controller;
use App\Services\TableSchema;
use App\Models\ContentType;
use App\PageBuilder\Models\PageBuilderData;
use App\Services\ContentManagerArticleDiscoveryResolver;
use App\Services\ContentManagerFrontendPresenter;
use App\Services\ContentManagerNeighborResolver;
use App\Services\ContentManagerPublicChatPolicy;
use App\Services\PublicAuthors;
use App\Services\PublicEntryVisibility;
use App\Services\SeoService;
use App\Services\UrlStructureService;
use App\Services\UserContentVisibilityService;
use App\Models\Category;
use App\Models\Tag;
use Carbon\Carbon;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class FrontendController extends Controller
{
    protected UrlStructureService $urlService;

    protected SeoService $seoService;

    protected ContentManagerFrontendPresenter $contentManagerPresenter;

    protected ContentManagerNeighborResolver $contentManagerNeighborResolver;

    protected ContentManagerArticleDiscoveryResolver $contentManagerArticleDiscoveryResolver;

    protected UserContentVisibilityService $userContentVisibility;

    protected PublicEntryVisibility $publicEntries;

    protected PublicAuthors $authors;

    public function __construct(
        UrlStructureService $urlService,
        SeoService $seoService,
        ContentManagerFrontendPresenter $contentManagerPresenter,
        ContentManagerNeighborResolver $contentManagerNeighborResolver,
        ContentManagerArticleDiscoveryResolver $contentManagerArticleDiscoveryResolver,
        UserContentVisibilityService $userContentVisibility,
        PublicEntryVisibility $publicEntries,
        PublicAuthors $authors,
    ) {
        $this->urlService = $urlService;
        $this->seoService = $seoService;
        $this->contentManagerPresenter = $contentManagerPresenter;
        $this->contentManagerNeighborResolver = $contentManagerNeighborResolver;
        $this->contentManagerArticleDiscoveryResolver = $contentManagerArticleDiscoveryResolver;
        $this->userContentVisibility = $userContentVisibility;
        $this->publicEntries = $publicEntries;
        $this->authors = $authors;
    }

    /**
     * Resolve the collection content type used for /blogs (admin often uses api_id like "api::post").
     */
    protected function resolveBlogCollectionContentType(): ?ContentType
    {
        $preferred = ['blog', 'blogs', 'post', 'posts', 'api::post', 'api::posts'];

        $ct = ContentType::query()
            ->where('kind', 'collection')
            ->whereIn('api_id', $preferred)
            ->orderBy('id')
            ->first();

        if ($ct) {
            return $ct;
        }

        $ct = ContentType::query()
            ->where('kind', 'collection')
            ->where(function ($q) {
                $q->where('api_id', 'like', 'api::post%')
                    ->orWhere('api_id', 'like', '%::post');
            })
            ->orderBy('id')
            ->first();

        if ($ct) {
            return $ct;
        }

        return ContentType::query()
            ->where('kind', 'collection')
            ->where(function ($q) {
                $q->whereRaw('LOWER(singular_name) IN (?, ?)', ['post', 'blog'])
                    ->orWhereRaw('LOWER(plural_name) IN (?, ?)', ['posts', 'blogs']);
            })
            ->orderBy('id')
            ->first();
    }

    /**
     * When no content type row matches, try common legacy table names (seed used content_posts).
     */
    protected function legacyBlogTableFallback(): ?ContentType
    {
        foreach (['content_posts', 'content_post'] as $table) {
            if (TableSchema::hasTable($table)) {
                return new ContentType([
                    'api_id' => 'post',
                    'table_name' => $table,
                ]);
            }
        }

        return null;
    }

    /**
     * Resolve a collection content type for a specific public page.
     */
    protected function resolveCollectionContentType(array $preferredApiIds): ?ContentType
    {
        $ct = ContentType::query()
            ->where('kind', 'collection')
            ->whereIn('api_id', $preferredApiIds)
            ->orderBy('id')
            ->first();

        if ($ct) {
            return $ct;
        }

        // Try matching api::prefix variants (api::history, etc.)
        $needles = collect($preferredApiIds)
            ->map(fn ($id) => str_contains($id, '::') ? $id : "api::{$id}")
            ->unique()
            ->values()
            ->all();

        return ContentType::query()
            ->where('kind', 'collection')
            ->whereIn('api_id', $needles)
            ->orderBy('id')
            ->first();
    }

    protected function legacyTableFallback(array $candidateTables, string $apiId): ?ContentType
    {
        foreach ($candidateTables as $table) {
            if (TableSchema::hasTable($table)) {
                return new ContentType([
                    'api_id' => $apiId,
                    'table_name' => $table,
                ]);
            }
        }

        return null;
    }

    protected function transformListingItems($paginator): array
    {
        $items = collect($paginator->items())->map(function ($row) {
            $data = is_string($row->data ?? null) ? json_decode($row->data, true) : ($row->data ?? []);

            $rawExcerpt = $row->excerpt
                ?? $row->description
                ?? ($data['excerpt'] ?? ($data['description'] ?? ''));

            $excerpt = trim(preg_replace('/\s+/', ' ', strip_tags((string) $rawExcerpt)));
            if (strlen($excerpt) > 260) {
                $excerpt = mb_substr($excerpt, 0, 260).'…';
            }

            return [
                'id' => $row->id,
                'title' => $row->title ?? ($data['title'] ?? 'Untitled'),
                'slug' => $row->slug ?? (string) $row->id,
                'excerpt' => $excerpt,
                'featured_image' => $row->featured_image
                    ?? ($data['featured_image'] ?? ($data['image'] ?? null)),
                'published_at' => $row->published_at ?? null,
                'created_at' => $row->created_at ?? null,
            ];
        })->values();

        return [
            'data' => $items,
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }

    protected function attachCategoriesAndTags(string $contentTypeApiId, array $entryIds): array
    {
        if (empty($entryIds)) {
            return ['categories' => [], 'tags' => []];
        }
        if (EntryTable::shared()) {
            return $this->sharedCategoriesAndTags($entryIds);
        }
        if (!TableSchema::hasTable('content_categories') || !TableSchema::hasTable('content_tags')) {
            return ['categories' => [], 'tags' => []];
        }

        $categories = DB::table('content_categories')
            ->where('categorizable_type', 'App\\Models\\ContentManager')
            ->where('content_type', $contentTypeApiId)
            ->whereIn('categorizable_id', $entryIds)
            ->get(['categorizable_id', 'category_id'])
            ->groupBy('categorizable_id')
            ->map(fn ($rows) => $rows->pluck('category_id')->unique()->values()->all())
            ->toArray();

        $tags = DB::table('content_tags')
            ->where('taggable_type', 'App\\Models\\ContentManager')
            ->where('content_type', $contentTypeApiId)
            ->whereIn('taggable_id', $entryIds)
            ->get(['taggable_id', 'tag_id'])
            ->groupBy('taggable_id')
            ->map(fn ($rows) => $rows->pluck('tag_id')->unique()->values()->all())
            ->toArray();

        $categoryIds = collect($categories)->flatten()->unique()->values()->all();
        $tagIds = collect($tags)->flatten()->unique()->values()->all();

        $categoryMap = Category::query()
            ->whereIn('id', $categoryIds)
            ->get(['id', 'name', 'slug'])
            ->keyBy('id');

        $tagMap = Tag::query()
            ->whereIn('id', $tagIds)
            ->get(['id', 'name', 'slug'])
            ->keyBy('id');

        $categoriesOut = [];
        foreach ($categories as $entryId => $ids) {
            $categoriesOut[$entryId] = collect($ids)
                ->map(fn ($id) => $categoryMap->get($id))
                ->filter()
                ->map(fn ($c) => ['id' => $c->id, 'name' => $c->name, 'slug' => $c->slug])
                ->values()
                ->all();
        }

        $tagsOut = [];
        foreach ($tags as $entryId => $ids) {
            $tagsOut[$entryId] = collect($ids)
                ->map(fn ($id) => $tagMap->get($id))
                ->filter()
                ->map(fn ($t) => ['id' => $t->id, 'name' => $t->name, 'slug' => $t->slug])
                ->values()
                ->all();
        }

        return ['categories' => $categoriesOut, 'tags' => $tagsOut];
    }

    /**
     * Categories and tags of shared entries, keyed by entry id (EntryTable rows carry entry ids).
     *
     * @param  list<int>  $entryIds
     * @return array{categories: array<int, list<array{id: int, name: string, slug: string}>>, tags: array<int, list<array{id: int, name: string, slug: string}>>}
     */
    protected function sharedCategoriesAndTags(array $entryIds): array
    {
        $out = ['categories' => [], 'tags' => []];
        $rows = DB::table('entry_terms')->join('terms', 'terms.id', '=', 'entry_terms.term_id')
            ->whereIn('entry_terms.entry_id', $entryIds)->whereNull('terms.deleted_at')
            ->orderBy('entry_terms.order')
            ->get(['entry_terms.entry_id', 'terms.id', 'terms.kind', 'terms.name', 'terms.slug']);
        foreach ($rows as $row) {
            $out[$row->kind === 'category' ? 'categories' : 'tags'][$row->entry_id][] = ['id' => (int) $row->id, 'name' => $row->name, 'slug' => $row->slug];
        }

        return $out;
    }

    /**
     * Rows of a content table: the old table, or the shared entries shaped like it (EntryTable).
     */
    protected function entries(string $table): Builder
    {
        return app(EntryTable::class)->query($table);
    }

    /**
     * Keep entries in the category and/or tag with the given slug. Runs in SQL, before paging.
     */
    protected function applyTaxonomyFilter(Builder $query, string $tableName, string $contentTypeApiId, ?string $categorySlug, ?string $tagSlug): void
    {
        if (EntryTable::shared()) {
            foreach (['category' => $categorySlug, 'tag' => $tagSlug] as $kind => $slug) {
                if (filled($slug)) {
                    $query->whereIn("{$tableName}.id", DB::table('entry_terms')->join('terms', 'terms.id', '=', 'entry_terms.term_id')
                        ->where('terms.kind', $kind)->where('terms.slug', $slug)->whereNull('terms.deleted_at')->select('entry_terms.entry_id'));
                }
            }

            return;
        }

        if (filled($categorySlug)) {
            $query->whereIn("{$tableName}.id", DB::table('content_categories')
                ->join('categories', 'categories.id', '=', 'content_categories.category_id')
                ->where('content_categories.categorizable_type', 'App\\Models\\ContentManager')
                ->where('content_categories.content_type', $contentTypeApiId)
                ->where('categories.slug', $categorySlug)
                ->whereNull('categories.deleted_at')
                ->select('content_categories.categorizable_id'));
        }

        if (filled($tagSlug)) {
            $query->whereIn("{$tableName}.id", DB::table('content_tags')
                ->join('tags', 'tags.id', '=', 'content_tags.tag_id')
                ->where('content_tags.taggable_type', 'App\\Models\\ContentManager')
                ->where('content_tags.content_type', $contentTypeApiId)
                ->where('tags.slug', $tagSlug)
                ->whereNull('tags.deleted_at')
                ->select('content_tags.taggable_id'));
        }
    }

    /**
     * Categories that have at least one public entry of this type, with how many, for the filter list.
     *
     * @return list<array{id: int, name: string, slug: string, count: int}>
     */
    protected function publicCategoriesWithCounts(string $tableName, string $contentTypeApiId): array
    {
        $visibleIds = $this->publicEntries->apply($this->entries($tableName), $tableName)->select("{$tableName}.id");

        if (EntryTable::shared()) {
            return DB::table('terms')->join('entry_terms', 'entry_terms.term_id', '=', 'terms.id')
                ->where('terms.kind', 'category')->whereNull('terms.deleted_at')
                ->whereIn('entry_terms.entry_id', $visibleIds)
                ->groupBy('terms.id', 'terms.name', 'terms.slug')->orderBy('terms.name')
                ->get(['terms.id', 'terms.name', 'terms.slug', DB::raw('count(distinct entry_terms.entry_id) as count')])
                ->map(fn ($c) => ['id' => (int) $c->id, 'name' => $c->name, 'slug' => $c->slug, 'count' => (int) $c->count])
                ->all();
        }

        return DB::table('content_categories')
            ->join('categories', 'categories.id', '=', 'content_categories.category_id')
            ->where('content_categories.categorizable_type', 'App\\Models\\ContentManager')
            ->where('content_categories.content_type', $contentTypeApiId)
            ->whereIn('content_categories.categorizable_id', $visibleIds)
            ->whereNull('categories.deleted_at')
            ->groupBy('categories.id', 'categories.name', 'categories.slug')
            ->orderBy('categories.name')
            ->get([
                'categories.id',
                'categories.name',
                'categories.slug',
                DB::raw('count(distinct content_categories.categorizable_id) as count'),
            ])
            ->map(fn ($c) => ['id' => (int) $c->id, 'name' => $c->name, 'slug' => $c->slug, 'count' => (int) $c->count])
            ->all();
    }

    protected function applyDateRangeFilter(Builder $query, string $tableName, ?string $from, ?string $to): void
    {
        if (!$from && !$to) {
            return;
        }

        $col = TableSchema::hasColumn($tableName, 'published_at') ? $tableName . '.published_at' : $tableName . '.created_at';

        $fromDate = $from ? Carbon::parse($from)->startOfDay() : null;
        $toDate = $to ? Carbon::parse($to)->endOfDay() : null;

        if ($fromDate && $toDate) {
            $query->whereBetween($col, [$fromDate, $toDate]);
            return;
        }
        if ($fromDate) {
            $query->where($col, '>=', $fromDate);
        }
        if ($toDate) {
            $query->where($col, '<=', $toDate);
        }
    }

    protected function resolveSearchableColumns(?ContentType $contentType, string $tableName, array $fallback): array
    {
        $settings = $contentType?->filter_settings ?? [];
        if (is_string($settings)) {
            $settings = json_decode($settings, true) ?: [];
        }
        $configured = isset($settings['searchable_fields']) && is_array($settings['searchable_fields'])
            ? $settings['searchable_fields']
            : $fallback;

        $columns = [];
        foreach ($configured as $col) {
            if (is_string($col) && TableSchema::hasColumn($tableName, $col)) {
                $columns[] = $col;
            }
        }

        // Always allow slug search if present.
        if (TableSchema::hasColumn($tableName, 'slug') && !in_array('slug', $columns, true)) {
            $columns[] = 'slug';
        }

        return array_values(array_unique($columns));
    }

    protected function applySearchFilter(Builder $query, string $tableName, array $columns, string $search): void
    {
        if (!$search || empty($columns)) {
            return;
        }
        $query->where(function ($q) use ($columns, $search) {
            foreach ($columns as $col) {
                $q->orWhere($col, 'like', "%{$search}%");
            }
        });
    }

    protected function orderBlogEntries(Builder $query, string $tableName): void
    {
        $grammar = DB::connection()->getQueryGrammar();
        $published = $grammar->wrap($tableName.'.published_at');
        $updated = $grammar->wrap($tableName.'.updated_at');
        $created = $grammar->wrap($tableName.'.created_at');
        $query->orderByRaw("COALESCE({$published}, {$updated}, {$created}) DESC");
    }

    /**
     * Display the home page
     */
    public function home()
    {
        // Dynamically fetch summaries from all content_ tables if they exist
        $visible = fn (string $table) => $this->publicEntries->apply($this->entries($table), $table);

        $historyCount = TableSchema::hasTable('content_history') ? $visible('content_history')->count() : 50;
        $cultureCount = TableSchema::hasTable('content_culture') ? $visible('content_culture')->count() : 25;
        $geographyCount = TableSchema::hasTable('content_geography') ? $visible('content_geography')->count() : 10;
        $blogsCount = TableSchema::hasTable('content_post') ? $visible('content_post')->count() : 100;

        // Fetch recent items for summaries
        $recentHistory = TableSchema::hasTable('content_history') ? $visible('content_history')->orderBy('created_at', 'desc')->limit(3)->get() : [];
        $recentCulture = TableSchema::hasTable('content_culture') ? $visible('content_culture')->orderBy('created_at', 'desc')->limit(3)->get() : [];

        return Inertia::render('Public/Home', [
            'stats' => [
                'historicalSites' => $historyCount,
                'culturalFestivals' => $cultureCount,
                'geographicalWonders' => $geographyCount,
                'articles' => $blogsCount,
                'languages' => 5,
                'population' => '55.6M',
            ],
            'recentContent' => [
                'history' => $recentHistory,
                'culture' => $recentCulture,
            ],
            'seo' => $this->seoService->page([
                'title' => __('frontend.home.seo_title', [], 'The Sindh — Discover Sindh History, Culture & Heritage'),
                'description' => __('frontend.home.seo_description', [], 'Explore Sindh — Indus Valley Civilization, Mohenjo-daro, Sindhi culture, Ajrak, geography, history, and stories from Pakistan\'s heartland.'),
                'keywords' => __('frontend.home.seo_keywords', [], 'Sindh, Sindhi culture, Indus Valley Civilization, Mohenjo-daro, Sindh history, Sindhi heritage, Pakistan, Karachi, Thar Desert, Ajrak'),
                'image' => $this->seoService->logoUrl(),
                'type' => 'website',
                'schema' => $this->seoService->encodeSchemas([
                    $this->seoService->generateWebSiteSchema(),
                    $this->seoService->generateOrganizationSchema(),
                ]),
            ]),
        ]);
    }

    /**
     * Display the history page
     */
    public function history(Request $request)
    {
        $contentType = $this->resolveCollectionContentType(['history', 'api::history'])
            ?? $this->legacyTableFallback(['content_history'], 'history');

        $items = [
            'data' => [],
            'current_page' => 1,
            'last_page' => 1,
            'per_page' => 12,
            'total' => 0,
        ];

        if ($contentType && TableSchema::hasTable($contentType->table_name)) {
            $table = $contentType->table_name;
            $query = $this->entries($table);
            $this->publicEntries->apply($query, $table);
            $this->applyDateRangeFilter($query, $table, $request->get('from'), $request->get('to'));
            $this->applyTaxonomyFilter($query, $table, $contentType->api_id, $request->get('category'), $request->get('tag'));
            if ($request->filled('search')) {
                $search = trim((string) $request->get('search'));
                $cols = $this->resolveSearchableColumns($contentType, $table, ['title', 'excerpt', 'description']);
                $this->applySearchFilter($query, $table, $cols, $search);
            }
            $query->orderBy($table . '.created_at', 'asc');
            $paginator = $query->paginate(12)->withQueryString();
            $items = $this->transformListingItems($paginator);

            $ids = collect($paginator->items())->pluck('id')->map(fn ($v) => (int) $v)->all();
            $tax = $this->attachCategoriesAndTags($contentType->api_id, $ids);
            $items['data'] = $items['data']->map(function ($row) use ($tax) {
                $id = (string) ($row['id'] ?? '');
                return array_merge($row, [
                    'categories' => $tax['categories'][$id] ?? [],
                    'tags' => $tax['tags'][$id] ?? [],
                ]);
            })->values();
        }

        return Inertia::render('Public/History', [
            'historyItems' => $items,
            'filters' => [
                'search' => $request->get('search', ''),
                'from' => $request->get('from', ''),
                'to' => $request->get('to', ''),
                'category' => $request->get('category', ''),
                'tag' => $request->get('tag', ''),
            ],
            'seo' => $this->listingPageSeo(
                'history',
                url('/history'),
                __('frontend.history.seo_title', [], 'History of Sindh — Indus Valley Civilization & Heritage | The Sindh'),
                __('frontend.history.seo_description', [], 'Explore the history of Sindh from Mohenjo-daro and the Indus Valley Civilization to modern Pakistan. Archaeological sites, dynasties, and Sindhi heritage.'),
                __('frontend.history.seo_keywords', [], 'Sindh history, Indus Valley Civilization, Mohenjo-daro, Makli Necropolis, ancient Sindh, archaeological sites Pakistan')
            ),
        ]);
    }

    /**
     * Display the culture page
     */
    public function culture(Request $request)
    {
        $contentType = $this->resolveCollectionContentType(['culture', 'api::culture'])
            ?? $this->legacyTableFallback(['content_culture'], 'culture');

        $items = [
            'data' => [],
            'current_page' => 1,
            'last_page' => 1,
            'per_page' => 12,
            'total' => 0,
        ];

        if ($contentType && TableSchema::hasTable($contentType->table_name)) {
            $table = $contentType->table_name;
            $query = $this->entries($table);
            $this->publicEntries->apply($query, $table);
            if ($request->filled('search')) {
                $search = trim((string) $request->get('search'));
                $cols = $this->resolveSearchableColumns($contentType, $table, ['title', 'excerpt', 'description']);
                $this->applySearchFilter($query, $table, $cols, $search);
            }
            $query->orderBy($table . '.created_at', 'desc');
            $paginator = $query->paginate(12)->withQueryString();
            $items = $this->transformListingItems($paginator);
        }

        return Inertia::render('Public/Culture', [
            'cultureItems' => $items,
            'filters' => [
                'search' => $request->get('search', ''),
            ],
            'seo' => $this->listingPageSeo(
                'culture',
                url('/culture'),
                __('frontend.culture.seo_title', [], 'Sindhi Culture & Heritage — Ajrak, Music, Traditions | The Sindh'),
                __('frontend.culture.seo_description', [], 'Discover Sindhi culture — Ajrak, Sindhi topi, folk music, Sufi traditions, festivals, and the living heritage of the Sindhi people.'),
                __('frontend.culture.seo_keywords', [], 'Sindhi culture, Ajrak, Sindhi topi, Sindhi music, Sufi Sindh, Sindhi festivals, Sindhi traditions, Sindhi language')
            ),
        ]);
    }

    /**
     * Display the geography page
     */
    public function geography(Request $request)
    {
        $contentType = $this->resolveCollectionContentType(['geography', 'api::geography'])
            ?? $this->legacyTableFallback(['content_geography'], 'geography');

        $items = [
            'data' => [],
            'current_page' => 1,
            'last_page' => 1,
            'per_page' => 12,
            'total' => 0,
        ];

        if ($contentType && TableSchema::hasTable($contentType->table_name)) {
            $table = $contentType->table_name;
            $query = $this->entries($table);
            $this->publicEntries->apply($query, $table);
            if ($request->filled('search')) {
                $search = trim((string) $request->get('search'));
                $cols = $this->resolveSearchableColumns($contentType, $table, ['title', 'excerpt', 'description']);
                $this->applySearchFilter($query, $table, $cols, $search);
            }
            $query->orderBy($table . '.created_at', 'desc');
            $paginator = $query->paginate(12)->withQueryString();
            $items = $this->transformListingItems($paginator);
        }

        return Inertia::render('Public/Geography', [
            'geographyItems' => $items,
            'filters' => [
                'search' => $request->get('search', ''),
            ],
            'seo' => $this->listingPageSeo(
                'geography',
                url('/geography'),
                __('frontend.geography.seo_title', [], 'Geography of Sindh — Indus River, Thar Desert & Landscapes | The Sindh'),
                __('frontend.geography.seo_description', [], 'Discover the geography of Sindh — the Indus River, Thar Desert, Kirthar Mountains, Karachi coast, and natural wonders of Pakistan\'s southeastern province.'),
                __('frontend.geography.seo_keywords', [], 'geography of Sindh, Indus River, Thar Desert, Kirthar Mountains, Karachi, Hyderabad Sindh, Sindh landscapes')
            ),
        ]);
    }

    /**
     * Display blogs listing
     */
    public function blogs(Request $request)
    {
        $contentType = $this->resolveBlogCollectionContentType() ?? $this->legacyBlogTableFallback();

        if (! $contentType) {
            return Inertia::render('Public/Blogs/Index', [
                'posts' => [
                    'data' => [],
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => 12,
                    'total' => 0,
                ],
                'categories' => [],
            ]);
        }

        $tableName = $contentType->table_name;

        if (! TableSchema::hasTable($tableName)) {
            return Inertia::render('Public/Blogs/Index', [
                'posts' => [
                    'data' => [],
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => 12,
                    'total' => 0,
                ],
                'categories' => [],
            ]);
        }

        $query = $this->entries($tableName);
        $this->publicEntries->apply($query, $tableName);
        $this->orderBlogEntries($query, $tableName);

        if ($request->filled('search')) {
            $search = trim((string) $request->get('search'));
            $cols = $this->resolveSearchableColumns($contentType instanceof ContentType ? $contentType : null, $tableName, ['title', 'excerpt', 'description', 'content']);
            $this->applySearchFilter($query, $tableName, $cols, $search);
        }

        $this->applyDateRangeFilter($query, $tableName, $request->get('from'), $request->get('to'));

        $selectedCategory = $request->filled('category') ? (string) $request->get('category') : null;
        $selectedTag = $request->filled('tag') ? (string) $request->get('tag') : null;
        $this->applyTaxonomyFilter($query, $tableName, $contentType->api_id, $selectedCategory, $selectedTag);

        $posts = $query->paginate(12)->withQueryString();

        $taxonomy = $this->attachCategoriesAndTags($contentType->api_id, collect($posts->items())->pluck('id')->map(fn ($id) => (int) $id)->all());
        $authors = $this->authors->forEntries($posts->items());

        $transformedPosts = collect($posts->items())->map(function ($post) use ($taxonomy, $authors) {
            $postCategories = $taxonomy['categories'][$post->id] ?? [];

            return [
                'id'             => $post->id,
                'title'          => $post->title ?? 'Untitled',
                'slug'           => $post->slug ?? (string) $post->id,
                'excerpt'        => $post->excerpt ?? $post->description ?? '',
                'content'        => $post->content ?? '',
                'featured_image' => $post->featured_image ?? null,
                'published_at'   => $post->published_at ?? null,
                'created_at'     => $post->created_at ?? null,
                'updated_at'     => $post->updated_at ?? null,
                'author'         => $this->authors->of($post, $authors),
                'category'       => $postCategories[0] ?? null,
                'categories'     => $postCategories,
                'tags'           => $taxonomy['tags'][$post->id] ?? [],
                'reading_time'   => (int) ceil(max(1, str_word_count(strip_tags((string) ($post->content ?? ''))) / 200)),
            ];
        });

        $categories = $this->publicCategoriesWithCounts($tableName, $contentType->api_id);

        return Inertia::render('Public/Blogs/Index', [
            'posts' => [
                'data'         => $transformedPosts->values(),
                'current_page' => $posts->currentPage(),
                'last_page'    => $posts->lastPage(),
                'per_page'     => $posts->perPage(),
                'total'        => $posts->total(),
            ],
            'categories'       => $categories,
            'selectedCategory' => $selectedCategory,
            'filters' => [
                'search'   => $request->get('search', ''),
                'from'     => $request->get('from', ''),
                'to'       => $request->get('to', ''),
                'category' => $selectedCategory,
                'tag'      => $selectedTag,
            ],
            'seo' => $this->listingPageSeo(
                'blogs',
                url('/posts'),
                $selectedCategory ? "{$selectedCategory} — Sindh News | The Sindh" : __('frontend.blogs.seo_title', [], 'Sindh News, Stories & Articles | The Sindh'),
                __('frontend.blogs.seo_description', [], 'Read the latest Sindh news, culture stories, and in-depth articles about Karachi, Hyderabad, and communities across Sindh province.'),
                __('frontend.blogs.seo_keywords', [], 'Sindh news, Sindh politics, Karachi news, Hyderabad news, Sindhi stories, Pakistan news')
            ),
        ]);
    }

    /**
     * Display single blog post
     */
    public function blogShow($slug)
    {
        $contentType = $this->resolveBlogCollectionContentType() ?? $this->legacyBlogTableFallback();

        if (! $contentType) {
            abort(404);
        }

        $tableName = $contentType->table_name;

        if (! TableSchema::hasTable($tableName)) {
            abort(404);
        }

        $postQuery = $this->entries($tableName);
        $this->publicEntries->apply($postQuery, $tableName);
        $post = $postQuery->where(function ($q) use ($slug) {
            $q->where('slug', $slug);
            if (is_numeric($slug)) {
                $q->orWhere('id', (int) $slug);
            }
        })->first();

        if (! $post) {
            abort(404);
        }

        $data = is_string($post->data ?? null) ? json_decode($post->data, true) : ($post->data ?? []);
        $taxonomy = $this->attachCategoriesAndTags($contentType->api_id, [(int) $post->id]);

        $transformedPost = [
            'id' => $post->id,
            'title' => $post->title ?? ($data['title'] ?? 'Untitled'),
            'slug' => $post->slug ?? (string) $post->id,
            'excerpt' => $post->excerpt
                ?? $post->description
                ?? ($data['excerpt'] ?? ($data['description'] ?? '')),
            'content' => $post->content ?? ($data['content'] ?? ''),
            'featured_image' => $post->featured_image
                ?? ($data['featured_image'] ?? ($data['image'] ?? null)),
            'published_at' => $post->published_at,
            'author' => $this->authors->of($post, $this->authors->forEntries([$post])),
            'category' => $taxonomy['categories'][$post->id][0] ?? null,
            'categories' => $taxonomy['categories'][$post->id] ?? [],
            'tags' => $taxonomy['tags'][$post->id] ?? [],
            'reading_time' => ceil(max(1, str_word_count(strip_tags((string) ($post->content ?? ($data['content'] ?? '')))) / 200)),
        ];

        // Get related posts
        $relatedQuery = $this->entries($tableName);
        $this->publicEntries->apply($relatedQuery, $tableName);
        $this->orderBlogEntries($relatedQuery, $tableName);
        $relatedPosts = $relatedQuery
            ->where('id', '!=', $post->id)
            ->limit(3)
            ->get()
            ->map(function ($relatedPost) {
                $relatedData = is_string($relatedPost->data ?? null) ? json_decode($relatedPost->data, true) : ($relatedPost->data ?? []);

                return [
                    'id' => $relatedPost->id,
                    'title' => $relatedPost->title ?? ($relatedData['title'] ?? 'Untitled'),
                    'slug' => $relatedPost->slug ?? (string) $relatedPost->id,
                    'excerpt' => $relatedPost->excerpt
                        ?? $relatedPost->description
                        ?? ($relatedData['excerpt'] ?? ($relatedData['description'] ?? '')),
                    'featured_image' => $relatedPost->featured_image
                        ?? ($relatedData['featured_image'] ?? ($relatedData['image'] ?? null)),
                ];
            });

        $chatPolicy = app(ContentManagerPublicChatPolicy::class);

        return Inertia::render('Public/Blogs/Show', [
            'post' => $transformedPost,
            'relatedPosts' => $relatedPosts,
            'contentTypeId' => $contentType->id,
            'allowComments' => $chatPolicy->shouldAllowCommentsForEntry($contentType, $post),
            'neighborEntries' => $this->contentManagerNeighborResolver->resolve($contentType, $post),
            'seo' => $this->seoService->page([
                'title' => $transformedPost['title'].' | '.$this->seoService->siteName(),
                'description' => Str::limit(strip_tags((string) $transformedPost['excerpt']), 160, ''),
                'keywords' => __('frontend.blogs.seo_keywords', [], 'Sindh news, Sindhi culture, Pakistan'),
                'image' => $transformedPost['featured_image'] ?: $this->seoService->logoUrl(),
                'type' => 'article',
                'author' => $transformedPost['author']['name'],
                'published_at' => $transformedPost['published_at'],
                'modified_at' => $post->updated_at ?? $transformedPost['published_at'],
                'schema' => $this->seoService->encodeSchemas([
                    $this->seoService->generateNewsArticleSchema(array_merge($transformedPost, [
                        'image' => $transformedPost['featured_image'],
                        'updated_at' => $post->updated_at ?? $transformedPost['published_at'],
                    ])),
                    $this->seoService->generateBreadcrumbSchema([
                        ['name' => 'Home', 'url' => url('/')],
                        ['name' => 'Articles', 'url' => url('/posts')],
                        ['name' => $transformedPost['title'], 'url' => url()->current()],
                    ]),
                ]),
            ]),
        ]);
    }

    /**
     * Display dynamic page content
     */
    public function showPage($slug)
    {
        return $this->showContentManager('pages', $slug);
    }

    /**
     * Alias for blogs listing
     */
    public function showBlog(Request $request)
    {
        return $this->blogs($request);
    }

    /**
     * Alias for blogShow
     */
    public function showPost($slug)
    {
        return $this->blogShow($slug);
    }

    /**
     * Display dynamic content entries for a content type
     */
    public function showContentManager($contentTypeSlug, $identifier)
    {
        $contentType = ContentType::where('is_frontend_enabled', true)
            ->where(fn ($query) => $query->where('api_id', $contentTypeSlug)->orWhere('frontend_slug', $contentTypeSlug))
            ->firstOrFail();

        // Get the entry
        $tableName = $contentType->table_name;
        $entry = $this->entries($tableName);

        // Check if this is a preview request
        $isPreviewRequest = request()->has('preview');

        // Check if user is admin (including token-based auth)
        $isAdmin = $this->isAdmin();

        // Admins may preview drafts and scheduled entries; trashed entries stay hidden for everyone.
        if (! $isPreviewRequest && ! $isAdmin) {
            $this->publicEntries->apply($entry, $tableName);
        } elseif (TableSchema::hasColumn($tableName, 'deleted_at')) {
            $entry->whereNull("{$tableName}.deleted_at");
        }

        // Try to find by slug first, then by ID (since we now have proper slugs)
        $entry = $entry->where(function ($query) use ($identifier) {
            $query->where('slug', $identifier)
                ->orWhere('id', $identifier);
        })->first();

        if (! $entry) {
            // If it's a preview request and entry not found, provide helpful error
            if ($isPreviewRequest) {
                abort(404, 'Entry not found. Please check if the entry exists and you have permission to preview it.');
            }
            abort(404);
        }

        if (! $isPreviewRequest && ! $isAdmin && $this->userContentVisibility->shouldHideAuthorContent(
            isset($entry->created_by) ? (int) $entry->created_by : null
        )) {
            abort(404);
        }

        // For preview requests, check if user has permission
        if ($isPreviewRequest && ! $isAdmin) {
            abort(403, 'You do not have permission to preview this content. Please log in as an administrator.');
        }

        // Get page builder data if it exists
        $pageBuilderData = PageBuilderData::forContentManager($entry->id);

        if ($entry->status === 'published' && ! $isPreviewRequest && TableSchema::hasColumn($tableName, 'view_count')) {
            app(EntryTable::class)->incrementViews($contentType, (int) $entry->id);
        }

        $chatPolicy = app(ContentManagerPublicChatPolicy::class);
        $seo = $this->seoService->forEntry($contentType, $entry, $this->entryBreadcrumbs($contentType, $entry));

        if ($entry->status === 'draft' && ($isPreviewRequest || $isAdmin)) {
            $seo['robots'] = 'noindex, nofollow';
        }

        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $this->contentManagerPresenter->presentEntry($contentType, $entry),
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => $entry->status === 'draft' && ($isPreviewRequest || $isAdmin),
            'neighborEntries' => $this->contentManagerNeighborResolver->resolve($contentType, $entry),
            'articleDiscovery' => $this->contentManagerArticleDiscoveryResolver->resolve($contentType, $entry),
            'chatWidgetSuppressed' => ! $chatPolicy->shouldShowWidgetForEntry($contentType, $entry),
            'allowComments' => $chatPolicy->shouldAllowCommentsForEntry($contentType, $entry),
            'seo' => $seo,
        ]);
    }

    /**
     * Public entry page for curated collections (history/culture/geography).
     * Uses the DynamicContent renderer but does NOT require is_frontend_enabled.
     */
    public function publicCollectionEntry(string $collection, string $identifier)
    {
        $contentType = $this->resolveCollectionContentType([$collection, "api::{$collection}"])
            ?? $this->legacyTableFallback(["content_{$collection}"], $collection);

        if (! $contentType || ! TableSchema::hasTable($contentType->table_name)) {
            throw new NotFoundHttpException();
        }

        $tableName = $contentType->table_name;
        $entryQuery = $this->entries($tableName);
        $this->publicEntries->apply($entryQuery, $tableName);

        $entry = $entryQuery->where(function ($q) use ($tableName, $identifier) {
            if (TableSchema::hasColumn($tableName, 'slug')) {
                $q->where($tableName.'.slug', $identifier);
            }
            $q->orWhere($tableName.'.id', $identifier);
        })->first();

        if (! $entry) {
            throw new NotFoundHttpException();
        }

        $pageBuilderData = PageBuilderData::forContentManager($entry->id);

        $chatPolicy = app(ContentManagerPublicChatPolicy::class);

        return Inertia::render('Frontend/DynamicContent', [
            'entry' => $this->contentManagerPresenter->presentEntry($contentType, $entry),
            'contentType' => $contentType,
            'pageBuilderData' => $pageBuilderData,
            'url' => request()->url(),
            'isPreview' => false,
            'neighborEntries' => $this->contentManagerNeighborResolver->resolve($contentType, $entry),
            'articleDiscovery' => $this->contentManagerArticleDiscoveryResolver->resolve($contentType, $entry),
            'chatWidgetSuppressed' => true,
            'allowComments' => $chatPolicy->shouldAllowCommentsForEntry($contentType, $entry),
            'seo' => $this->seoService->forEntry($contentType, $entry, $this->entryBreadcrumbs($contentType, $entry, $collection)),
        ]);
    }

    /**
     * Display dynamic content listing for a content type
     */
    public function showContentManagerListing($contentType)
    {
        $tableName = $contentType->table_name;
        $entries = $this->contentManagerPresenter->presentPage($contentType, $this->publicEntries->apply($this->entries($tableName), $tableName)
            ->orderBy('created_at', 'desc')
            ->paginate(12));

        return Inertia::render('Frontend/DynamicContentListing', [
            'entries' => $entries,
            'contentType' => $contentType,
            'url' => request()->url(),
        ]);
    }

    /**
     * Display a collection of dynamic content entries
     */
    public function showContentManagerCollection(Request $request, $contentTypeSlug)
    {
        $contentType = ContentType::where('frontend_slug', $contentTypeSlug)
            ->orWhere('api_id', $contentTypeSlug)
            ->first();

        if (! $contentType || ! $contentType->is_frontend_enabled) {
            abort(404);
        }

        $entries = $this->getContentManagerEntries($contentType, $request);

        return Inertia::render('Frontend/DynamicContentListing', [
            'contentType' => $contentType,
            'entries' => $entries,
            'pagination' => $entries->toArray(),
        ]);
    }

    /**
     * Find a dynamic content entry by slug or ID
     */
    protected function findContentManagerEntry(ContentType $contentType, $identifier)
    {
        if (! TableSchema::hasTable($contentType->table_name)) {
            return null;
        }

        $query = $this->entries($contentType->table_name)
            ->whereNull('deleted_at');

        // Try to find by slug first, then by ID
        $entry = $query->where('slug', $identifier)->first();

        if (! $entry) {
            $entry = $query->where('id', $identifier)->first();
        }

        return $entry;
    }

    /**
     * Get dynamic content entries for collection display
     */
    protected function getContentManagerEntries(ContentType $contentType, Request $request)
    {
        if (! TableSchema::hasTable($contentType->table_name)) {
            return collect([]);
        }

        $query = $this->entries($contentType->table_name);
        $this->publicEntries->apply($query, $contentType->table_name);
        $query->orderBy('published_at', 'desc');

        // Handle search
        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        return $this->contentManagerPresenter->presentPage($contentType, $query->paginate(12));
    }

    /**
     * Check if the current user is an admin
     */
    protected function isAdmin(): bool
    {
        // Check for admin token in URL (for preview requests)
        if (request()->has('admin_token')) {
            $adminToken = request()->get('admin_token');
            $cachedUserId = cache()->get("admin_preview_{$adminToken}");

            // If we have a cached user ID, they're an admin
            if ($cachedUserId) {
                return true;
            }
        }

        if (! auth()->check()) {
            return false;
        }

        $user = auth()->user();

        // Check if user has admin role or admin permissions
        $hasAdminRole = method_exists($user, 'hasRole') && $user->hasRole('admin');
        $hasAdminPermission = method_exists($user, 'hasPermissionTo') && (
            $user->hasPermissionTo('access-admin') ||
            $user->hasPermissionTo('view-draft-content')
        );

        // Also check if user is in admin guard (for admin panel users)
        $isAdminGuard = auth()->getDefaultDriver() === 'web' &&
                       session()->has('admin_session') &&
                       session('admin_session') === true;

        return $hasAdminRole || $hasAdminPermission || $isAdminGuard;
    }

    /**
     * Author profile page for blog writers.
     */
    public function authorShow(string $slug)
    {
        $contentType = $this->resolveBlogCollectionContentType() ?? $this->legacyBlogTableFallback();

        if (! $contentType || ! TableSchema::hasTable($contentType->table_name)) {
            abort(404);
        }

        $tableName = $contentType->table_name;
        $author = $this->authors->findBySlug($tableName, $slug) ?? abort(404);

        $query = $this->publicEntries->apply($this->entries($tableName), $tableName);
        if ($author['id'] === null) {
            // Entries shown under the site name: no creator, or the creator no longer exists
            $query->where(fn ($q) => $q->whereNull("{$tableName}.created_by")
                ->orWhereNotIn("{$tableName}.created_by", DB::table('users')->select('id')));
        } else {
            $query->where("{$tableName}.created_by", $author['id']);
        }

        $posts = $query->orderByDesc('published_at')
            ->limit(100)
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id,
                'title' => $row->title ?? 'Untitled',
                'slug' => $row->slug ?? (string) $row->id,
                'excerpt' => $row->excerpt ?? '',
                'featured_image' => $row->featured_image ?? null,
                'published_at' => $row->published_at,
            ]);

        if ($posts->isEmpty()) {
            abort(404);
        }

        $authorName = $author['name'];
        $authorBio = $author['bio'];
        $authorAvatar = $author['avatar'];

        $authorUrl = url("/author/{$slug}");

        return Inertia::render('Public/Author/Show', [
            'author' => [
                'name' => $authorName,
                'slug' => $slug,
                'bio' => $authorBio,
                'avatar' => $authorAvatar,
                'url' => $authorUrl,
            ],
            'posts' => $posts->values(),
            'seo' => $this->seoService->page([
                'title' => "{$authorName} — Sindh Author | ".$this->seoService->siteName(),
                'description' => $authorBio ?: "Articles and stories about Sindh by {$authorName}.",
                'keywords' => 'Sindh authors, Sindh writers, Sindhi journalism, Sindh news',
                'type' => 'profile',
                'url' => $authorUrl,
                'schema' => $this->seoService->encodeSchemas([
                    $this->seoService->generatePersonSchema([
                        'name' => $authorName,
                        'bio' => $authorBio,
                        'avatar' => $authorAvatar,
                        'url' => $authorUrl,
                    ]),
                    $this->seoService->generateBreadcrumbSchema([
                        ['name' => 'Home', 'url' => url('/')],
                        ['name' => 'Articles', 'url' => url('/posts')],
                        ['name' => $authorName, 'url' => $authorUrl],
                    ]),
                ]),
            ]),
        ]);
    }

    /**
     * @return list<array{name: string, url: string}>
     */
    protected function entryBreadcrumbs(ContentType $contentType, object $entry, ?string $collectionPrefix = null): array
    {
        $row = json_decode(json_encode($entry), true);
        $data = is_string($row['data'] ?? null) ? json_decode($row['data'], true) : ($row['data'] ?? []);
        $title = $row['title'] ?? $data['title'] ?? $row['name'] ?? $data['name'] ?? 'Article';

        $sectionPath = match ($collectionPrefix ?? $contentType->api_id) {
            'history' => '/history',
            'culture' => '/culture',
            'geography' => '/geography',
            default => '/'.trim($contentType->getFrontendSlug(), '/'),
        };

        $crumbs = [
            ['name' => 'Home', 'url' => url('/')],
        ];

        if ($contentType->kind === 'collection') {
            $crumbs[] = [
                'name' => $contentType->plural_name ?? ucfirst($contentType->api_id),
                'url' => url($sectionPath),
            ];
        }

        $crumbs[] = ['name' => (string) $title, 'url' => request()->url()];

        return $crumbs;
    }

    /**
     * @return array<string, mixed>
     */
    protected function listingPageSeo(string $section, string $pageUrl, string $title, string $description, string $keywords): array
    {
        $sectionLabel = ucfirst($section === 'blogs' ? 'Articles' : $section);

        return $this->seoService->page([
            'title' => $title,
            'description' => $description,
            'keywords' => $keywords,
            'url' => $pageUrl,
            'schema' => $this->seoService->encodeSchemas([
                $this->seoService->generateWebPageSchema($title, $description, $pageUrl),
                $this->seoService->generateBreadcrumbSchema([
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => $sectionLabel, 'url' => $pageUrl],
                ]),
            ]),
        ]);
    }
}
