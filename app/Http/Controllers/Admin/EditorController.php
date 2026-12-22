<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use App\Models\Source;
use App\Services\Access\AccessService;
use App\Services\Entries\EntrySchema;
use App\Services\Entries\EntryTable;
use App\Services\SeoService;
use App\Services\TableSchema;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * What the article editor looks up while writing (4.2): entries to link to, and sources to cite.
 */
class EditorController extends Controller
{
    /**
     * Published entries (scheduled ones marked) whose title matches, across the content types this
     * person works in that have public pages.
     */
    public function entries(Request $request, AccessService $access, EntryTable $entries, SeoService $seo): JsonResponse
    {
        $search = mb_substr(trim((string) $request->string('q')), 0, 100);
        $typeIds = $access->contentTypeIds($request->user());

        $types = ContentType::where('is_frontend_enabled', true)->whereNull('deleted_at')
            ->when($typeIds !== null, fn ($query) => $query->whereKey($typeIds))->orderBy('order')->get();

        $results = $types->flatMap(function (ContentType $type) use ($search, $entries, $seo) {
            $title = (new EntrySchema($type))->titleKey();
            if (! $title || ! TableSchema::hasTable($type->table_name)) {
                return [];
            }

            return $entries->query($type)->where('status', 'published')->whereNull('deleted_at')
                ->when($search !== '', fn ($query) => $query->where($title, 'like', '%'.addcslashes($search, '%_\\').'%'))
                ->orderByDesc('published_at')->limit(8)->get()
                ->map(fn (object $entry) => [
                    'id' => (int) $entry->id,
                    'type' => $type->api_id,
                    'type_name' => $type->name,
                    'title' => (string) $entry->{$title},
                    'url' => $seo->publicEntryUrl($type, $entry),
                    'scheduled' => ! empty($entry->published_at) && now()->lt($entry->published_at),
                ]);
        });

        return response()->json(['data' => $results->take(20)->values()]);
    }

    public function sources(Request $request): JsonResponse
    {
        $search = '%'.addcslashes(mb_substr(trim((string) $request->string('q')), 0, 100), '%_\\').'%';

        return response()->json(['data' => Source::query()
            ->when($request->filled('id'), fn ($query) => $query->whereKey($request->integer('id')),
                fn ($query) => $query->where(fn ($match) => $match->where('title', 'like', $search)->orWhere('label', 'like', $search)))
            ->latest('updated_at')->limit(20)->get()->map(fn (Source $source) => $this->present($source))]);
    }

    public function storeSource(Request $request): JsonResponse
    {
        $source = Source::create([...$this->validated($request), 'created_by' => $request->user()->id, 'updated_by' => $request->user()->id]);

        return response()->json(['data' => $this->present($source)], 201);
    }

    /** Changing a source changes it in every article that cites it. */
    public function updateSource(Request $request, Source $source): JsonResponse
    {
        $source->update([...$this->validated($request), 'updated_by' => $request->user()->id]);

        return response()->json(['data' => $this->present($source)]);
    }

    /**
     * @return array{type: string, title: string, citation: array<string, mixed>}
     */
    private function validated(Request $request): array
    {
        $text = ['nullable', 'string', 'max:255'];
        $data = $request->validate([
            'type' => ['required', Rule::in(Source::TYPES)],
            'title' => ['required', 'string', 'max:500'],
            'citation' => ['array'],
            'citation.author' => ['array', 'max:20'],
            'citation.author.*.family' => $text,
            'citation.author.*.given' => $text,
            'citation.issued' => ['nullable', 'string', 'max:30'],
            'citation.container-title' => $text,
            'citation.volume' => ['nullable', 'string', 'max:50'],
            'citation.page' => ['nullable', 'string', 'max:50'],
            'citation.publisher' => $text,
            'citation.publisher-place' => $text,
            'citation.ISBN' => ['nullable', 'string', 'max:30'],
            'citation.DOI' => ['nullable', 'string', 'max:255'],
            'citation.URL' => ['nullable', 'url:http,https', 'max:2048'],
        ], [], ['citation.URL' => __('admin.editor.source_fields.URL')]);

        return ['type' => $data['type'], 'title' => $data['title'], 'citation' => array_filter($data['citation'] ?? [])];
    }

    /**
     * @return array<string, mixed>
     */
    private function present(Source $source): array
    {
        return [...$source->only(['id', 'type', 'title', 'label', 'citation']), 'reference' => $source->reference()['text']];
    }
}
