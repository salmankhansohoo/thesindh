<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use Carbon\Carbon;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class SitemapController extends Controller
{
    /**
     * Generate the main sitemap.xml
     */
    public function index(): Response
    {
        $urls = [];

        // 1. Static Routes
        $staticRoutes = [
            'home' => '/',
            'public.history' => '/history',
            'public.culture' => '/culture',
            'public.geography' => '/geography',
            'public.blogs.index' => '/posts',
        ];

        foreach ($staticRoutes as $route => $url) {
            $urls[] = [
                'loc' => url($url),
                'lastmod' => now()->startOfDay()->toAtomString(),
                'changefreq' => 'daily',
                'priority' => ($url === '/') ? '1.0' : '0.8',
            ];
        }

        // 2. Dynamic Content Types
        $contentTypes = ContentType::where('is_frontend_enabled', true)->get();

        foreach ($contentTypes as $type) {
            if (! Schema::hasTable($type->table_name)) {
                continue;
            }

            $entries = DB::table($type->table_name)
                ->where('status', 'published')
                ->whereNull('deleted_at')
                ->get();

            foreach ($entries as $entry) {
                $slug = $entry->slug ?? $entry->id;
                $path = match ($type->api_id) {
                    'page' => "/{$slug}",
                    'blog', 'post' => "/posts/{$slug}",
                    'history' => "/history/{$slug}",
                    'culture' => "/culture/{$slug}",
                    'geography' => "/geography/{$slug}",
                    default => "/{$type->api_id}/{$slug}",
                };

                // Filter out duplicates if needed (e.g. if history/culture slugs are handled differently)
                // For now, let's assume standard patterns

                $urls[] = [
                    'loc' => url($path),
                    'lastmod' => Carbon::parse($entry->updated_at ?? $entry->published_at ?? now())->toAtomString(),
                    'changefreq' => 'weekly',
                    'priority' => '0.6',
                ];
            }
        }

        $xml = view('sitemaps.index', compact('urls'))->render();

        return response($xml, 200, ['Content-Type' => 'application/xml']);
    }

    /**
     * Generate news-sitemap.xml for Google News
     * Should only contain articles from the last 48 hours
     */
    public function news(): Response
    {
        $articles = [];

        // Find blog/post content type
        $contentType = ContentType::whereIn('api_id', ['blog', 'post', 'blogs', 'posts'])->first();

        if ($contentType && Schema::hasTable($contentType->table_name)) {
            $entries = DB::table($contentType->table_name)
                ->where('status', 'published')
                ->where('published_at', '>=', now()->subHours(48))
                ->orderBy('published_at', 'desc')
                ->get();

            foreach ($entries as $entry) {
                $data = is_string($entry->data ?? null) ? json_decode($entry->data, true) : ($entry->data ?? []);

                $articles[] = [
                    'loc' => url('/posts/'.($entry->slug ?? $entry->id)),
                    'name' => 'The Sindh',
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
