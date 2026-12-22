<?php

namespace App\Services\Content;

use App\Models\ContentType;
use App\Models\Media;
use App\Models\Source;
use App\Services\Entries\EntryTable;
use App\Services\PublicEntryVisibility;
use App\Services\SeoService;
use Dom\Element;
use Dom\HTMLDocument;
use Illuminate\Support\Collection;

/**
 * Turns a stored article into what readers get (4.2). The editor stores small markers; here they
 * become numbered footnotes with a list of notes, citations with a bibliography, and links to other
 * entries at their current address (a link to an entry that isn't public becomes plain text).
 * Done on the server so it works without JavaScript and for search engines.
 */
class ArticleRenderer
{
    public function __construct(private PublicEntryVisibility $visibility, private SeoService $seo) {}

    /**
     * @param  string  $prefix  makes note addresses unique when a page shows several rich text fields
     */
    public function render(?string $html, string $prefix = 'a'): string
    {
        $html = Media::signMediaUrlsInText((string) $html);
        if (! preg_match('/data-type="(footnote|citation)"|data-entry-id=/', $html)) {
            return $html;
        }

        $document = HTMLDocument::createFromString("<!DOCTYPE html><body>{$html}</body>", LIBXML_NOERROR, 'UTF-8');
        $this->entryLinks($document);
        $this->footnotes($document, $prefix);
        $this->citations($document, $prefix);

        return $document->body->innerHTML;
    }

    private function footnotes(HTMLDocument $document, string $prefix): void
    {
        $markers = iterator_to_array($document->querySelectorAll('a[data-type="footnote"]'));
        if ($markers === []) {
            return;
        }

        $list = $document->createElement('ol');
        foreach ($markers as $index => $marker) {
            $number = $index + 1;
            $label = __('frontend.article.note_number', ['number' => $number]);

            $reference = $document->createElement('sup');
            $reference->setAttribute('id', "{$prefix}-ref-{$number}");
            $reference->append($this->link($document, "#{$prefix}-note-{$number}", (string) $number, $label));

            $note = $document->createElement('li');
            $note->setAttribute('id', "{$prefix}-note-{$number}");
            $note->setAttribute('dir', 'auto');
            $note->append((string) $marker->getAttribute('data-note'), ' ', $this->link($document, "#{$prefix}-ref-{$number}", '↩', __('frontend.article.back_to_text')));

            $marker->replaceWith($reference);
            $list->append($note);
        }
        $document->body->append($this->section($document, 'footnotes', __('frontend.article.notes'), $list));
    }

    private function citations(HTMLDocument $document, string $prefix): void
    {
        $markers = iterator_to_array($document->querySelectorAll('a[data-type="citation"]'));
        if ($markers === []) {
            return;
        }

        /** @var Collection<int, Source> $sources Deleted ones too: a published reference keeps working. */
        $sources = Source::withTrashed()->findMany(array_map(fn (Element $marker) => (int) $marker->getAttribute('data-source-id'), $markers))->keyBy('id');
        $cited = [];
        foreach ($markers as $marker) {
            $source = $sources->get((int) $marker->getAttribute('data-source-id'));
            $locator = trim((string) $marker->getAttribute('data-locator'));
            $label = ($source->label ?? trim((string) $marker->textContent)).($locator !== '' ? ", {$locator}" : '');

            if ($source) {
                $cited[$source->id] = $source;
                $marker->replaceWith('(', $this->link($document, "#{$prefix}-source-{$source->id}", $label), ')');
            } else {
                $marker->replaceWith("({$label})");
            }
        }
        if ($cited === []) {
            return;
        }

        $list = $document->createElement('ul');
        foreach (collect($cited)->sortBy('label', SORT_NATURAL | SORT_FLAG_CASE) as $source) {
            $reference = $source->reference();
            $item = $document->createElement('li');
            $item->setAttribute('id', "{$prefix}-source-{$source->id}");
            $item->setAttribute('dir', 'auto');
            $item->append($reference['text']);
            if ($reference['url'] && preg_match('~^https?://~i', $reference['url'])) {
                $item->append(' ', $this->link($document, $reference['url'], $reference['url']));
            }
            $list->append($item);
        }
        $document->body->append($this->section($document, 'bibliography', __('frontend.article.sources'), $list));
    }

    private function entryLinks(HTMLDocument $document): void
    {
        $byType = [];
        foreach ($document->querySelectorAll('a[data-entry-id]') as $link) {
            $byType[(string) $link->getAttribute('data-entry-type')][(int) $link->getAttribute('data-entry-id')][] = $link;
        }

        if ($byType === []) {
            return;
        }

        $types = ContentType::whereIn('api_id', array_keys($byType))->get()->keyBy('api_id');
        foreach ($byType as $apiId => $links) {
            $type = $types->get($apiId);
            $entries = $type ? $this->visibility->apply(app(EntryTable::class)->query($type), $type->table_name)
                ->whereIn("{$type->table_name}.id", array_keys($links))->get()->keyBy('id') : collect();

            foreach ($links as $id => $elements) {
                foreach ($elements as $element) {
                    if ($entry = $entries->get($id)) {
                        $element->setAttribute('href', $this->seo->publicEntryUrl($type, $entry));
                        $element->removeAttribute('data-entry-id');
                        $element->removeAttribute('data-entry-type');
                    } else {
                        $element->replaceWith(...iterator_to_array($element->childNodes));
                    }
                }
            }
        }
    }

    private function link(HTMLDocument $document, string $href, string $text, ?string $label = null): Element
    {
        $link = $document->createElement('a');
        $link->setAttribute('href', $href);
        if ($label !== null) {
            $link->setAttribute('aria-label', $label);
        }
        $link->textContent = $text;

        return $link;
    }

    private function section(HTMLDocument $document, string $type, string $title, Element $list): Element
    {
        $section = $document->createElement('section');
        $section->setAttribute('data-type', $type);
        $heading = $document->createElement('h2');
        $heading->textContent = $title;
        $section->append($heading, $list);

        return $section;
    }
}
