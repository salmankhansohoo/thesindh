<?php

namespace Tests\Feature\Content;

use App\Models\Source;
use App\Services\Content\ArticleRenderer;
use App\Services\Content\RichText;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Phase 4.2: footnotes, citations and entry links as readers get them, and images visitors can load.
 */
class ArticleRenderingTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
        $this->withoutVite();
    }

    private function render(string $html): string
    {
        return app(ArticleRenderer::class)->render(RichText::clean($html));
    }

    public function test_footnotes_are_numbered_and_listed(): void
    {
        $html = $this->render('<p>One<a data-type="footnote" data-note="First &lt;b&gt;note&lt;/b&gt;"></a> two<a data-type="footnote" data-note="ٻيو نوٽ"></a></p>');

        expect($html)->toContain('<sup id="a-ref-1"><a href="#a-note-1" aria-label="Note 1">1</a></sup>')
            ->toContain('href="#a-note-2"')
            ->toContain('<li id="a-note-1" dir="auto">First &lt;b&gt;note&lt;/b&gt; ') // text, never markup
            ->toContain('ٻيو نوٽ')
            ->and(substr_count($html, 'data-type="footnotes"'))->toBe(1);
    }

    public function test_citations_link_to_a_bibliography(): void
    {
        $lambrick = Source::create(['type' => 'book', 'title' => 'Sindh: A General Introduction', 'citation' => [
            'author' => [['family' => 'Lambrick', 'given' => 'H. T.']], 'issued' => '1964', 'publisher' => 'Sindhi Adabi Board', 'publisher-place' => 'Hyderabad']]);
        $schimmel = Source::create(['type' => 'article-journal', 'title' => 'Pearls from the Indus', 'citation' => [
            'author' => [['family' => 'Schimmel'], ['family' => 'Khan'], ['family' => 'Ali']], 'issued' => '1986', 'DOI' => 'https://doi.org/10.1/x', 'URL' => 'javascript:alert(1)']]);
        $cite = fn (Source $source, string $locator = '') => "<a data-type=\"citation\" data-source-id=\"{$source->id}\" data-locator=\"{$locator}\">old label</a>";

        $html = $this->render("<p>A {$cite($schimmel)} B {$cite($lambrick, 'p. 12')} C {$cite($lambrick)}</p>");

        expect($html)->toContain('(<a href="#a-source-'.$lambrick->id.'">Lambrick 1964, p. 12</a>)')
            ->toContain('Schimmel et al. 1986')
            ->toContain('Lambrick, H. T. 1964. Sindh: A General Introduction. Hyderabad: Sindhi Adabi Board.')
            ->toContain('https://doi.org/10.1/x')
            ->not->toContain('javascript')
            ->and(substr_count($html, 'id="a-source-'.$lambrick->id.'"'))->toBe(1) // cited twice, listed once
            ->and(strpos($html, 'Lambrick, H. T.'))->toBeLessThan(strpos($html, 'Schimmel; Khan; Ali'));
    }

    public function test_sindhi_references_use_their_own_punctuation(): void
    {
        $source = Source::create(['type' => 'manuscript', 'title' => 'تحفة الڪرام', 'citation' => ['author' => [['family' => 'قانع', 'given' => 'مير علي شير']], 'issued' => '1767']]);

        expect($source->reference()['text'])->toBe('قانع، مير علي شير. 1767. تحفة الڪرام.');
    }

    public function test_entry_links_follow_the_entry(): void
    {
        $amri = $this->createEntry('history', ['title' => 'Amri', 'slug' => 'amri']);
        $draft = $this->createEntry('history', ['title' => 'Hidden', 'slug' => 'hidden', 'status' => 'draft']);
        $link = fn (int $id, string $text) => "<a href=\"/history/old-address\" data-entry-type=\"history\" data-entry-id=\"{$id}\">{$text}</a>";
        $this->createEntry('history', ['slug' => 'indus', 'description' => "<p>See {$link($amri, 'Amri')} and {$link($draft, 'a draft')}.</p>"]);

        $this->get('/history/indus')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->where('entry.data.description', fn (string $html) => str_contains($html, '/history/amri">Amri</a>')
                && str_contains($html, 'and a draft.') && ! str_contains($html, 'old-address')));
    }

    public function test_visitors_can_load_every_image(): void
    {
        config(['protected_storage.protect_media' => true]);
        foreach (['one', 'two'] as $n => $slug) {
            $this->createEntry('history', ['slug' => $slug, 'title' => $slug, 'featured_image' => '/media/a.jpg', 'excerpt' => 'Short text', 'published_at' => now()->subDays($n + 1), 'created_at' => now()->subDays($n + 1)]);
        }
        $signed = fn (?string $url) => str_contains((string) $url, '/media/a.jpg') && str_contains((string) $url, 'signature=');

        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page->where('recentContent.history.0.featured_image', $signed));
        $this->get('/history')->assertInertia(fn (AssertableInertia $page) => $page->where('historyItems.data.0.featured_image', $signed));
        $this->get('/history/one')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('entry.data.featured_image', $signed)
            ->where('neighborEntries.previous.featured_image', $signed)
            ->where('articleDiscovery.recent.0.featured_image', $signed)
            ->where('articleDiscovery.recent.0.excerpt', 'Short text')
            ->where('seo.image', $signed));
    }

    public function test_reading_time_counts_sindhi_words(): void
    {
        expect(RichText::readingMinutes('<p>'.str_repeat('سنڌو درياهه ', 300).'</p>'))->toBe(3)
            ->and(RichText::readingMinutes(''))->toBe(1);
    }

    public function test_the_editor_finds_entries_and_keeps_a_source_library(): void
    {
        $this->createEntry('history', ['title' => 'Ranikot Fort', 'slug' => 'ranikot']);
        $this->createEntry('history', ['title' => 'Rani draft', 'status' => 'draft']);
        $this->createEntry('culture', ['title' => 'Ajrak', 'slug' => 'ajrak']);
        $author = $this->userWithRole('author');

        $this->actingAs($author)->getJson(route('admin.editor.entries', ['q' => 'rani']))->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Ranikot Fort')->assertJsonPath('data.0.type', 'history');

        $id = $this->actingAs($author)->postJson(route('admin.editor.sources.store'), ['type' => 'book', 'title' => 'Tuhfat al-Kiram', 'citation' => [
            'author' => [['family' => 'Qani', 'given' => 'Mir Ali Sher']], 'issued' => 'c. 1767']])
            ->assertCreated()->assertJsonPath('data.label', 'Qani c. 1767')->json('data.id');
        $this->putJson(route('admin.editor.sources.update', $id), ['type' => 'manuscript', 'title' => 'Tuhfat al-Kiram', 'citation' => ['author' => [['family' => 'Qani']], 'issued' => '1767']])
            ->assertOk()->assertJsonPath('data.label', 'Qani 1767');
        $this->getJson(route('admin.editor.sources.index', ['q' => 'qani']))->assertJsonCount(1, 'data');
        $this->postJson(route('admin.editor.sources.store'), ['type' => 'book', 'title' => 'X', 'citation' => ['URL' => 'javascript:alert(1)']])->assertUnprocessable();

        $this->actingAs($this->userWithRole('subscriber'))->getJson(route('admin.editor.sources.index'))->assertForbidden();
    }
}
