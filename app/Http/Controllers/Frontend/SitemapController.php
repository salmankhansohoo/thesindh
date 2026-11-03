<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Services\TableSchema;
use App\Models\ContentType;
use App\Services\DynamicContentTableService;
use App\Services\PublicEntryVisibility;
use App\Services\SeoService;
use App\Services\UrlStructureService;
use Carbon\Carbon;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SitemapController extends Controller
{
    /** Sitemaps are rebuilt at most this often; new or scheduled entries appear within this time. */
    private const CACHE_MINUTES = 30;

    /** Entry columns that sitemap URLs and dates can use (URL patterns may use the title and dates). */
    private const URL_COLUMNS = ['id', 'slug', 'title', 'created_at', 'updated_at', 'published_at'];

    public function __construct(
        protected SeoService $seoService,
        protected UrlStructureService $urlStructureService,
        protected DynamicContentTableService $dynamicContentTables,
        protected PublicEntryVisibility $publicEntries,
    ) {}

    public function index(): Response
    {
        $xml = Cache::remember($this->cacheKey('index'), now()->addMinutes(self::CACHE_MINUTES), fn () => $this->buildIndex());

        return response($xml, 200, ['Content-Type' => 'application/xml']);
    }

    public function news(): Response
    {
        $xml = Cache::remember($this->cacheKey('news'), now()->addMinutes(self::CACHE_MINUTES), fn () => $this->buildNews());

        return response($xml, 200, ['Content-Type' => 'application/xml']);
    }

    /** Per host, because the cached XML holds absolute URLs. */
    private function cacheKey(string $sitemap): string
    {
        return "sitemap.{$sitemap}.".request()->getHost();
    }

    /**
     * @return list<string>
     */
    private function urlColumns(string $table): array
    {
        return array_values(array_filter(self::URL_COLUMNS, fn ($column) => TableSchema::hasColumn($table, $column)));
    }

    private function buildIndex(): string
    {
        $urls = [];

        $staticRoutes = [
            ['path' => '/', 'priority' => '1.0', 'changefreq' => 'daily'],
            ['path' => '/history', 'priority' => '0.9', 'changefreq' => 'weekly'],
            ['path' => '/culture', 'priority' => '0.9', 'changefreq' => 'weekly'],
            ['path' => '/geography', 'priority' => '0.9', 'changefreq' => 'weekly'],
            ['path' => '/posts', 'priority' => '0.8', 'changefreq' => 'daily'],
        ];

        foreach ($staticRoutes as $route) {
            $urls[] = [
                'loc' => url($route['path']),
                'lastmod' => now()->startOfDay()->toAtomString(),
                'changefreq' => $route['changefreq'],
                'priority' => $route['priority'],
            ];
        }

        $contentTypes = ContentType::query()
            ->where(function ($query) {
                $query->where('is_frontend_enabled', true)
                    ->orWhereIn('api_id', ['history', 'culture', 'geography', 'post', 'posts', 'blog', 'blogs']);
            })
            ->get()
            ->unique('id');

        foreach ($contentTypes as $type) {
            if (! $this->dynamicContentTables->tableExists($type->table_name)) {
                continue;
            }

            $entries = $this->publicEntries->apply(app(\App\Services\Entries\EntryTable::class)->query($type->table_name), $type->table_name)
                ->get($this->urlColumns($type->table_name));

            foreach ($entries as $entry) {
                $urls[] = [
                    'loc' => $this->seoService->publicEntryUrl($type, $entry),
                    'lastmod' => Carbon::parse($entry->updated_at ?? $entry->published_at ?? now())->toAtomString(),
                    'changefreq' => 'weekly',
                    'priority' => in_array($type->api_id, ['history', 'culture', 'geography'], true) ? '0.7' : '0.6',
                ];
            }
        }

        return view('sitemaps.index', ['urls' => $urls])->render();
    }

    private function buildNews(): string
    {
        $articles = [];

        $contentType = ContentType::whereIn('api_id', ['blog', 'post', 'blogs', 'posts'])->first();

        if ($contentType && TableSchema::hasTable($contentType->table_name)) {
            $entries = $this->publicEntries->apply(app(\App\Services\Entries\EntryTable::class)->query($contentType->table_name), $contentType->table_name)
                ->where('published_at', '>=', now()->subHours(48))
                ->orderByDesc('published_at')
                ->get($this->urlColumns($contentType->table_name));

            foreach ($entries as $entry) {
                $postPath = ltrim($this->urlStructureService->generatePostUrl($entry), '/');

                $articles[] = [
                    'loc' => url('/'.$postPath),
                    'name' => $this->seoService->siteName(),
                    'language' => 'en',
                    'publication_date' => Carbon::parse($entry->published_at)->toAtomString(),
                    'title' => $entry->title ?? 'Untitled',
                ];
            }
        }

        return view('sitemaps.news', compact('articles'))->render();
    }
}
