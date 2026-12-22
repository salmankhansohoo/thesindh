<?php

namespace Tests\Feature\Content;

use App\Services\Content\RichText;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 4.1: rich text is cleaned on the server whenever it is saved.
 */
class RichTextTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    #[DataProvider('dangerous')]
    public function test_dangerous_html_is_removed(string $html, string $mustNotContain): void
    {
        expect(RichText::clean($html))->not->toContain($mustNotContain);
    }

    public static function dangerous(): array
    {
        return [
            'script' => ['<p>Hi</p><script>alert(1)</script>', 'alert'],
            'event handler' => ['<img src="/media/a.jpg" onerror="alert(1)">', 'onerror'],
            'javascript link' => ['<p><a href="javascript:alert(1)">x</a></p>', 'javascript'],
            'data image' => ['<img src="data:text/html;base64,AAAA">', 'data:'],
            'unknown frame' => ['<iframe src="https://evil.example/embed/1"></iframe>', 'evil.example'],
            'lookalike frame' => ['<iframe src="https://www.youtube-nocookie.com.evil.example/embed/1"></iframe>', 'evil.example'],
            'inline style' => ['<p style="position:fixed">x</p>', 'style'],
            'svg' => ['<svg><script>alert(1)</script></svg>', 'alert'],
            'form' => ['<form action="https://evil.example"><input name="p"></form>', 'evil.example'],
            'uppercase tag' => ['<SCRIPT>alert(1)</SCRIPT>', 'alert'],
        ];
    }

    public function test_everything_the_editor_makes_is_kept(): void
    {
        $html = '<h2 dir="auto" id="indus">سنڌو ماٿري</h2>'
            .'<p dir="auto">He said "it\'s 5 + 5 = 10" <strong>bold</strong> <a href="/history/amri" data-entry-id="7">Amri</a></p>'
            .'<figure data-type="image" data-media-id="3"><img src="/media/a.jpg?x=1&amp;y=2" alt="A dam"><figcaption>Dam</figcaption></figure>'
            .'<div data-type="embed" data-provider="youtube"><iframe src="https://www.youtube-nocookie.com/embed/abc" title="Talk"></iframe></div>'
            .'<aside data-type="callout" data-variant="note"><p>Note</p></aside>'
            .'<table><tbody><tr><th colspan="2">Year</th></tr><tr><td>1843</td><td>Miani</td></tr></tbody></table>';

        $clean = RichText::clean($html);

        foreach (['سنڌو ماٿري', 'id="indus"', "it's 5 + 5 = 10", 'data-entry-id="7"', 'data-media-id="3"', 'alt="A dam"', '/media/a.jpg?x=1&amp;y=2',
            'youtube-nocookie.com/embed/abc', 'data-variant="note"', 'colspan="2"'] as $part) {
            expect($clean)->toContain($part);
        }
        expect(RichText::clean($clean))->toBe($clean); // saving again changes nothing
    }

    public function test_long_articles_are_not_cut_off_and_markdown_is_left_alone(): void
    {
        $long = '<p>'.str_repeat('سنڌ ', 40000).'end</p>';
        $markdown = "## Heading\n\n- a < b\n- *c*";

        expect(RichText::clean($long))->toEndWith('end</p>')
            ->and(RichText::clean($markdown))->toBe($markdown)
            ->and(RichText::plainText('<h2>One</h2><p>Two &amp; three</p>'))->toBe('One Two & three');
    }

    public function test_the_forms_store_cleaned_html_in_every_language(): void
    {
        $this->seedCms();
        foreach ([['en', true], ['sd', false]] as [$code, $default]) {
            DB::table('languages')->insert(['code' => $code, 'locale' => $code, 'name' => $code, 'native_name' => $code, 'is_active' => true, 'is_frontend_active' => true,
                'is_frontend_default' => $default, 'is_default' => $default, 'sort_order' => 1, 'created_at' => now(), 'updated_at' => now()]);
        }
        $bad = '<p>Safe</p><img src="/media/x.jpg" onerror="alert(1)"><script>alert(2)</script>';
        $editor = $this->userWithRole('editor');
        $payload = ['title' => 'Amri', 'slug' => 'amri', 'status' => 'draft', 'description' => $bad, 'locale_translations' => ['sd' => ['description' => $bad]]];

        $this->actingAs($editor)->post($this->collectionUrl('history'), $payload)->assertSessionHasNoErrors();
        $stored = DB::table('content_history')->where('slug', 'amri')->first();
        $translated = DB::table('translatable_contents')->where('field_name', 'description')->value('field_value');
        foreach ([$stored->description, $translated] as $value) {
            expect($value)->toContain('Safe')->not->toContain('onerror')->not->toContain('alert');
        }

        $this->actingAs($editor)->put($this->collectionUrl('history', "/{$stored->id}"), $payload)->assertSessionHasNoErrors();
        expect(DB::table('content_history')->find($stored->id)->description)->not->toContain('onerror');
    }
}
