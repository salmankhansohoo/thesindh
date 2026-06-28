<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use App\Services\DynamicContentTableService;
use App\Services\SeoService;
use App\Services\UrlStructureService;
use App\Services\UserContentVisibilityService;
use Carbon\Carbon;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Schema;

class SitemapController extends Controller
{
    public function __construct(
        protected SeoService $seoService,
        protected UrlStructureService $urlStructureService,
        protected DynamicContentTableService $dynamicContentTables,
        protected UserContentVisibilityService $userContentVisibility,
    ) {}

    public function index(): Response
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

            $entriesQuery = $this->dynamicContentTables->query($type->table_name)
                ?->where('status', 'published');

            if ($entriesQuery) {
                $this->userContentVisibility->applyPublicAuthorFilter($entriesQuery, $type->table_name);
            }

            $entries = $entriesQuery?->get() ?? collect();

            foreach ($entries as $entry) {
                $urls[] = [
                    'loc' => $this->seoService->publicEntryUrl($type, $entry),
                    'lastmod' => Carbon::parse($entry->updated_at ?? $entry->published_at ?? now())->toAtomString(),
                    'changefreq' => 'weekly',
                    'priority' => in_array($type->api_id, ['history', 'culture', 'geography'], true) ? '0.7' : '0.6',
                ];
            }
        }

        $xml = view('sitemaps.index', ['urls' => $urls])->render();

        return response($xml, 200, ['Content-Type' => 'application/xml']);
    }

    public function news(): Response
    {
        $articles = [];

        $contentType = ContentType::whereIn('api_id', ['blog', 'post', 'blogs', 'posts'])->first();

        if ($contentType && Schema::hasTable($contentType->table_name)) {
            $entriesQuery = $this->dynamicContentTables->query($contentType->table_name)
                ?->where('status', 'published')
                ->where('published_at', '>=', now()->subHours(48))
                ->orderByDesc('published_at');

            if ($entriesQuery) {
                $this->userContentVisibility->applyPublicAuthorFilter($entriesQuery, $contentType->table_name);
            }

            $entries = $entriesQuery?->get() ?? collect();

            foreach ($entries as $entry) {
                $data = is_string($entry->data ?? null) ? json_decode($entry->data, true) : ($entry->data ?? []);
                $postPath = ltrim($this->urlStructureService->generatePostUrl($entry), '/');

                $articles[] = [
                    'loc' => url('/'.$postPath),
                    'name' => $this->seoService->siteName(),
                    'language' => 'en',
                    'publication_date' => Carbon::parse($entry->published_at)->toAtomString(),
                    'title' => $data['title'] ?? $entry->title ?? 'Untitled',
                ];
            }
        }

        $xml = view('sitemaps.news', compact('articles'))->render();

        return response($xml, 200, ['Content-Type' => 'application/xml']);
    }
}
