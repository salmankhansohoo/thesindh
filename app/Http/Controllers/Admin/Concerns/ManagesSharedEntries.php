<?php

namespace App\Http\Controllers\Admin\Concerns;

use App\Models\ContentType;
use App\Models\Entries\Entry;
use App\Models\Entries\Term;
use App\Services\Entries\EntrySchema;
use App\Services\Entries\EntryService;
use App\Services\Entries\Locales;
use App\Services\Entries\PublishingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The content manager on the shared entries (3.4.1), used when cms.shared_entries is on. Each
 * action gives the React pages the same props and accepts the same requests as the old-table
 * version in ContentManagerController, so the screens don't change; the work goes through
 * EntryService and PublishingService.
 *
 * Rows are shaped like the old content_* rows: the base language's values with the shared ones,
 * `created_by` is the author (the policies use it), and statuses the old screens don't know are
 * shown as the nearest one they do (workflow_status carries the real one).
 */
trait ManagesSharedEntries
{
    protected function usesSharedEntries(): bool
    {
        return (bool) config('cms.shared_entries');
    }

    private function sharedEntries(): EntryService
    {
        return app(EntryService::class);
    }

    private function baseLocale(): string
    {
        return app(Locales::class)->base();
    }

    private function sharedEntry(ContentType $type, mixed $id): Entry
    {
        return Entry::withTrashed()->with(['localizations', 'contentType'])->where('content_type_id', $type->id)->findOrFail((int) $id);
    }

    /**
     * An entry as the old screens know a row.
     *
     * @return array<string, mixed>
     */
    private function sharedRow(Entry $entry, EntrySchema $schema): array
    {
        $base = $entry->localization($this->baseLocale());

        return [
            ...($entry->data ?? []),
            ...($base?->data ?? []),
            'id' => $entry->id,
            'slug' => $base?->slug,
            'status' => self::uiStatus($entry->status),
            'workflow_status' => $entry->status,
            'is_featured' => $entry->is_featured,
            'view_count' => $entry->view_count,
            'comments_override' => $entry->comments_enabled === null ? null : ($entry->comments_enabled ? 'show' : 'hide'),
            'seo_settings' => json_encode($base?->seo ?? []),
            'created_by' => $entry->author_id,
            'updated_by' => $entry->updated_by,
            'published_by' => $entry->published_by,
            'published_at' => $entry->published_at?->toDateTimeString(),
            'first_published_at' => $entry->first_published_at?->toDateTimeString(),
            'created_at' => $entry->created_at?->toDateTimeString(),
            'updated_at' => $entry->updated_at?->toDateTimeString(),
            'deleted_at' => $entry->deleted_at?->toDateTimeString(),
            'created_by_name' => $entry->author?->name,
            'updated_by_name' => $entry->updater?->name,
            'published_by_name' => $entry->publisher?->name,
        ];
    }

    /** The old screens know draft, published and archived. */
    private static function uiStatus(string $status): string
    {
        return match ($status) {
            'published', 'scheduled' => 'published',
            'archived' => 'archived',
            default => 'draft',
        };
    }

    /**
     * Categories or tags of a type, shaped like the old Category and Tag rows.
     *
     * @return list<array<string, mixed>>
     */
    private function sharedTermOptions(ContentType $type, string $kind): array
    {
        return Term::where('kind', $kind)->forType($type)->orderBy('order')->orderBy('name')->get()
            ->map(fn (Term $term) => [
                'id' => $term->id, 'name' => $term->name, 'slug' => $term->slug, 'description' => $term->description,
                'parent_id' => $term->parent_id, 'order' => $term->order, 'is_active' => $term->is_active, 'content_type' => $type->api_id,
            ])->all();
    }

    /**
     * The old form's request as EntryService input.
     *
     * @return array<string, mixed>
     */
    private function sharedInput(Request $request, ContentType $type, ?Entry $entry = null): array
    {
        $schema = new EntrySchema($type);
        $input = ['fields' => [], 'slug' => $request->input('slug')];

        foreach ($schema->fields() as $key => $field) {
            if ($request->exists($key)) {
                $input['fields'][$key] = $request->input($key);
            }
        }
        foreach (['meta_title', 'meta_description', 'meta_keywords'] as $seoKey) {
            if ($request->exists($seoKey)) {
                $input['seo'][$seoKey] = (string) $request->input($seoKey);
            }
        }

        // Only a real change of status is a workflow step: an entry in review shown as "draft"
        // and saved as "draft" stays in review.
        $status = $request->input('status');
        if ($status !== null && ! ($entry && $status === self::uiStatus($entry->status))) {
            $input['status'] = $status;
        }
        if ($request->filled('published_at')) {
            $input['published_at'] = $request->input('published_at');
        }
        if ($request->exists('category_ids')) {
            $input['categories'] = array_map('intval', (array) $request->input('category_ids', []));
        }
        if ($request->exists('tag_ids')) {
            $input['tags'] = array_map('intval', (array) $request->input('tag_ids', []));
        }
        if ($request->exists('comments_override')) {
            $input['comments_enabled'] = match ($request->input('comments_override')) { 'show' => true, 'hide' => false, default => null };
        }
        foreach ((array) $request->input('locale_translations', []) as $locale => $values) {
            if (is_string($locale) && is_array($values)) {
                $input['translations'][$locale] = ['fields' => array_diff_key($values, ['slug' => true])];
            }
        }

        return $input;
    }

    /**
     * Run a save and send validation errors back under the old form's field names.
     */
    private function sharedSave(callable $save): RedirectResponse|Entry
    {
        try {
            return $save();
        } catch (ValidationException $e) {
            $errors = [];
            foreach ($e->errors() as $key => $messages) {
                $key = preg_replace('/^fields\./', '', $key);
                $key = preg_replace('/^translations\.([^.]+)\.fields\./', 'locale_translations.$1.', $key);
                $key = preg_replace(['/^seo\./', '/^categories/', '/^tags/'], ['', 'category_ids', 'tag_ids'], $key);
                $errors[$key] = $messages;
            }

            return back()->withErrors($errors)->withInput();
        }
    }

    private function sharedCollectionIndex(Request $request, ContentType $contentType, $contentTypes): Response
    {
        $schema = new EntrySchema($contentType);
        $perPage = min((int) $request->get('per_page', 10), 100);
        $search = (string) $request->get('search', '');
        $tab = $request->get('tab', 'all');
        $base = $this->baseLocale();

        $query = Entry::withTrashed()->where('content_type_id', $contentType->id)
            ->with(['localizations', 'terms', 'author:id,name', 'updater:id,name', 'publisher:id,name']);

        match ($tab) {
            'published' => $query->withoutTrashed()->whereIn('status', ['published', 'scheduled']),
            'draft' => $query->withoutTrashed()->whereNotIn('status', ['published', 'scheduled', 'archived']),
            'trash' => $query->onlyTrashed(),
            default => $query->withoutTrashed(),
        };
        foreach (['category' => 'category', 'tag' => 'tag'] as $param => $kind) {
            if ($request->filled($param)) {
                $query->whereHas('terms', fn ($terms) => $terms->where('kind', $kind)->where('slug', $request->get($param)));
            }
        }
        if ($search !== '') {
            $query->whereHas('localizations', fn ($localizations) => $localizations->where('locale', $base)
                ->where(fn ($text) => $text->where('title', 'like', "%{$search}%")->orWhere('search_text', 'like', "%{$search}%")));
        }

        $entries = $query->orderByDesc('created_at')->paginate($perPage)->withQueryString();
        $counts = fn () => Entry::where('content_type_id', $contentType->id);

        return Inertia::render('Admin/ContentManager/IndexCMS', [
            'abilities' => $this->contentAbilities($contentType),
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'kind' => $contentType->kind,
                'pagebuilder_enabled' => (bool) $contentType->pagebuilder_enabled,
                'frontend_slug' => $contentType->frontend_slug,
                'is_frontend_enabled' => (bool) $contentType->is_frontend_enabled,
                'supports_categories' => (bool) $contentType->supports_categories,
                'supports_tags' => (bool) $contentType->supports_tags,
                'collection_settings' => [
                    'allow_comments' => (bool) data_get($contentType->collection_settings, 'allow_comments', true),
                ],
            ],
            'entries' => $entries->getCollection()->map(function (Entry $entry) use ($schema, $contentType) {
                $row = $this->sharedRow($entry, $schema);
                $termsOf = fn (string $kind) => $entry->terms->where('kind', $kind)->map(fn (Term $term) => ['id' => $term->id, 'name' => $term->name, 'slug' => $term->slug])->values()->all();
                $row['categories'] = $termsOf('category');
                $row['tags'] = $termsOf('tag');
                $row['can'] = [
                    'update' => Gate::allows('entry.update', [$contentType, (object) $row]),
                    'delete' => Gate::allows('entry.delete', [$contentType, (object) $row]),
                ];

                return $row;
            }),
            'pagination' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'per_page' => $entries->perPage(),
                'total' => $entries->total(),
                'links' => $entries->toArray()['links'],
            ],
            'search' => $search,
            'category' => $request->get('category'),
            'tag' => $request->get('tag'),
            'per_page' => $perPage,
            'tabCounts' => [
                'all' => $counts()->count(),
                'active' => $counts()->whereIn('status', ['published', 'scheduled'])->count(),
                'drafts' => $counts()->whereNotIn('status', ['published', 'scheduled', 'archived'])->count(),
                'trash' => Entry::onlyTrashed()->where('content_type_id', $contentType->id)->count(),
            ],
            'contentTypes' => $contentTypes,
        ]);
    }

    private function sharedCollectionCreate(ContentType $contentType): Response
    {
        return Inertia::render('Admin/ContentManager/Create', [
            'contentType' => $contentType,
            'fields' => $contentType->contentTypeFields()->orderBy('order')->get(),
            'container_settings' => $contentType->container_settings ?? [],
            'categories' => $contentType->supportsCategories() ? $this->sharedTermOptions($contentType, 'category') : [],
            'tags' => $contentType->supportsTags() ? $this->sharedTermOptions($contentType, 'tag') : [],
            'abilities' => $this->contentAbilities($contentType),
        ]);
    }

    private function sharedQuickStore(ContentType $contentType): RedirectResponse
    {
        $fields = [];
        foreach ((new EntrySchema($contentType))->fields() as $key => $field) {
            $fields[$key] = $this->quickCreateDefaultForField($field);
        }

        $entry = $this->sharedSave(fn () => $this->sharedEntries()->create($contentType, ['fields' => $fields], Auth::user()));
        if ($entry instanceof RedirectResponse) {
            return $entry;
        }

        return redirect()
            ->route('admin.content-manager.collection.edit', [$contentType->api_id, $entry->id])
            ->with('success', ucfirst($contentType->singular_name).' draft created — you can edit all languages here.');
    }

    private function sharedStore(Request $request, ContentType $contentType): RedirectResponse
    {
        Validator::make($request->all(), ['status' => ['required', Rule::in(['draft', 'published', 'archived'])]])->validate();
        $mayPublish = Gate::allows('entry.publish', [$contentType]);

        $entry = $this->sharedSave(fn () => $this->sharedEntries()->create($contentType, $this->sharedInput($request, $contentType), Auth::user(), $mayPublish));
        if ($entry instanceof RedirectResponse) {
            return $entry;
        }

        $savedForReview = ! $mayPublish && $request->input('status') === 'published';

        return redirect()->route('admin.content-manager.collection.index', $contentType->api_id)
            ->with('success', ucfirst($contentType->singular_name).($savedForReview
                ? ' saved and sent for review. An editor needs to publish it.'
                : ' created successfully!'));
    }

    private function sharedShow(ContentType $contentType, mixed $id): Response
    {
        $entry = $this->sharedEntry($contentType, $id);

        return Inertia::render('Admin/ContentManager/Show', [
            'contentType' => $contentType,
            'entry' => $this->sharedRow($entry, new EntrySchema($contentType)),
            'container_settings' => $contentType->container_settings ?? [],
        ]);
    }

    private function sharedEdit(ContentType $contentType, mixed $id): Response
    {
        $entry = $this->sharedEntry($contentType, $id);
        $entry->load(['terms', 'author:id,name', 'updater:id,name', 'publisher:id,name']);
        $row = $this->sharedRow($entry, new EntrySchema($contentType));
        $this->authorizeContent('update', $contentType, (object) $row);

        $translationProps = $this->buildContentManagerEditTranslationProps($contentType, 0);
        $translationProps['entryTranslations'] = $entry->localizations
            ->reject(fn ($localization) => $localization->locale === $this->baseLocale())
            ->mapWithKeys(fn ($localization) => [$localization->locale => $localization->data ?? []])
            ->all();

        return Inertia::render('Admin/ContentManager/Edit', array_merge([
            'contentType' => $contentType,
            'entry' => $row,
            'abilities' => $this->contentAbilities($contentType, (object) $row),
            'fields' => $contentType->contentTypeFields()->with('contentType')->orderBy('order')->get(),
            'container_settings' => $contentType->container_settings ?? [],
            'categories' => $contentType->supportsCategories() ? $this->sharedTermOptions($contentType, 'category') : [],
            'tags' => $contentType->supportsTags() ? $this->sharedTermOptions($contentType, 'tag') : [],
            'selectedCategoryIds' => $entry->terms->where('kind', 'category')->pluck('id')->values()->all(),
            'selectedTagIds' => $entry->terms->where('kind', 'tag')->pluck('id')->values()->all(),
            'collection_allow_comments' => (bool) data_get($contentType->collection_settings, 'allow_comments', true),
            'entry_supports_comments_override' => true,
            'workflow' => $this->sharedWorkflow($contentType, $entry),
            'revisions' => $this->sharedRevisionList($entry),
        ], $translationProps));
    }

    /**
     * Status moves this person may make now (3.4.2), and the entry's history of moves.
     *
     * @return array{status: string, actions: list<array{to: string, needs_comment: bool, needs_date: bool}>, transitions: list<array<string, mixed>>}
     */
    private function sharedWorkflow(ContentType $contentType, Entry $entry): array
    {
        $publishing = app(PublishingService::class);
        $actions = [];
        foreach (PublishingService::FLOW[$entry->status] ?? [] as $to) {
            if ($this->sharedMayMove($contentType, $entry, $to)) {
                $actions[] = ['to' => $to, 'needs_comment' => $to === 'changes_requested', 'needs_date' => $to === 'scheduled'];
            }
        }

        return [
            'status' => $entry->status,
            'published_at' => $entry->published_at?->toIso8601String(),
            'actions' => $actions,
            'transitions' => $entry->transitions()->with('actor:id,name')->limit(30)->get()->map(fn ($transition) => [
                'id' => $transition->id,
                'from' => $transition->from_status,
                'to' => $transition->to_status,
                'locale' => $transition->locale,
                'actor' => $transition->actor?->name,
                'comment' => $transition->comment,
                'at' => $transition->created_at?->toIso8601String(),
            ])->all(),
        ];
    }

    /**
     * Who may make which move: writers submit or withdraw their own entries, reviewers review and
     * request changes, approvers approve, publishers publish, schedule, unpublish and archive.
     */
    private function sharedMayMove(ContentType $contentType, Entry $entry, string $to): bool
    {
        $user = Auth::user();
        $access = app(\App\Services\Access\AccessService::class);
        $owner = (object) ['created_by' => $entry->author_id, 'status' => self::uiStatus($entry->status)];
        $mayPublish = Gate::allows('entry.publish', [$contentType]);

        return match ($to) {
            'submitted' => Gate::allows('entry.update', [$contentType, $owner]),
            'in_review', 'changes_requested' => $access->allows($user, 'content.review') && $access->mayUseContentType($user, $contentType),
            'approved' => $access->allows($user, 'content.approve') && $access->mayUseContentType($user, $contentType),
            'published', 'scheduled', 'archived' => $mayPublish,
            'draft' => in_array($entry->status, ['published', 'scheduled', 'archived'], true) ? $mayPublish : Gate::allows('entry.update', [$contentType, $owner]),
            default => false,
        };
    }

    /**
     * The latest saves of an entry for the revisions panel (3.4.3).
     *
     * @return list<array<string, mixed>>
     */
    private function sharedRevisionList(Entry $entry): array
    {
        return $entry->revisions()->with('author:id,name')->limit(50)->get()->map(fn (\App\Models\Entries\EntryRevision $revision) => [
            'id' => $revision->id,
            'number' => $revision->number,
            'status' => $revision->status_at_save,
            'author' => $revision->author?->name,
            'note' => $revision->note,
            'is_autosave' => $revision->is_autosave,
            'is_current' => $revision->id === $entry->current_revision_id,
            'at' => $revision->created_at?->toIso8601String(),
        ])->all();
    }

    /**
     * What changed between a revision and the current one, field by field.
     */
    private function sharedRevisionCompare(ContentType $contentType, mixed $id, mixed $revisionId): \Illuminate\Http\JsonResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('view', $contentType);
        $revision = $entry->revisions()->findOrFail((int) $revisionId);
        $current = $entry->currentRevision ?? $entry->revisions()->first();

        return response()->json([
            'from' => $revision->number,
            'to' => $current?->number,
            'changes' => $current ? app(\App\Services\Entries\RevisionService::class)->compare($revision, $current) : [],
        ]);
    }

    private function sharedRevisionRestore(ContentType $contentType, mixed $id, mixed $revisionId): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('update', $contentType, (object) ['created_by' => $entry->author_id, 'status' => self::uiStatus($entry->status)]);
        $revision = $entry->revisions()->findOrFail((int) $revisionId);

        app(\App\Services\Entries\RevisionService::class)->restore($entry, $revision, Auth::id());

        return redirect()->back()->with('success', __('admin.entries.revisions.restored', ['number' => $revision->number]));
    }

    private function sharedTransition(Request $request, ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $validated = $request->validate([
            'to' => ['required', Rule::in(Entry::STATUSES)],
            'comment' => [Rule::requiredIf($request->input('to') === 'changes_requested'), 'nullable', 'string', 'max:2000'],
            'published_at' => [Rule::requiredIf($request->input('to') === 'scheduled'), 'nullable', 'date', $request->input('to') === 'scheduled' ? 'after:now' : 'nullable'],
        ]);

        abort_unless($this->sharedMayMove($contentType, $entry, $validated['to']), 403, __('admin.entries.workflow.not_allowed'));

        app(PublishingService::class)->transition($entry, $validated['to'], Auth::id(), $validated['comment'] ?? null, $validated['published_at'] ?? null);

        return redirect()->back()->with('success', __('admin.entries.workflow.moved', ['status' => __('admin.entries.status.'.$entry->fresh()->status)]));
    }

    private function sharedUpdate(Request $request, ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('update', $contentType, (object) ['created_by' => $entry->author_id, 'status' => self::uiStatus($entry->status)]);
        Validator::make($request->all(), [
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
            'comments_override' => ['nullable', 'string', Rule::in(['inherit', 'show', 'hide'])],
        ])->validate();

        $mayPublish = Gate::allows('entry.publish', [$contentType]);
        $statusKept = $request->input('status') !== self::uiStatus($entry->status) && ! $mayPublish;

        $saved = $this->sharedSave(fn () => $this->sharedEntries()->update($entry, $this->sharedInput($request, $contentType, $entry), Auth::user(), null, $mayPublish));
        if ($saved instanceof RedirectResponse) {
            return $saved;
        }

        return redirect()->route('admin.content-manager.collection.index', $contentType->api_id)
            ->with('success', ucfirst($contentType->singular_name).($statusKept
                ? ' saved and sent for review. An editor needs to change its status.'
                : ' updated successfully!'));
    }

    private function sharedDestroy(ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);

        if ($entry->trashed()) {
            $this->authorizeContent('forceDelete', $contentType);
            $this->sharedEntries()->forceDelete($entry);
            $message = ucfirst($contentType->singular_name).' permanently deleted!';
        } else {
            $this->authorizeContent('delete', $contentType, (object) ['created_by' => $entry->author_id, 'status' => self::uiStatus($entry->status)]);
            $this->sharedEntries()->delete($entry, Auth::user());
            $message = ucfirst($contentType->singular_name).' moved to trash!';
        }

        return redirect()->route('admin.content-manager.collection.index', $contentType->api_id)->with('success', $message);
    }

    private function sharedTogglePublished(ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('publish', $contentType);

        $to = in_array($entry->status, ['published', 'scheduled'], true) ? 'draft' : 'published';
        $this->sharedMove($entry, $to);

        return redirect()->back()->with('success', 'Status updated successfully.');
    }

    private function sharedToggleFeatured(ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('publish', $contentType);

        $entry->forceFill(['is_featured' => ! $entry->is_featured, 'updated_by' => Auth::id()])->save();

        return redirect()->back()->with('success', 'Featured status updated successfully.');
    }

    private function sharedBulkAction(Request $request, ContentType $contentType): RedirectResponse
    {
        $action = $request->input('action');
        $ids = array_values(array_filter((array) $request->input('entries', []), 'is_numeric'));
        if ($ids === []) {
            return redirect()->back()->with('error', 'No entries selected.');
        }

        $selected = Entry::withTrashed()->with('localizations')->where('content_type_id', $contentType->id)->whereIn('id', $ids)->get();
        $owner = fn (Entry $entry) => (object) ['created_by' => $entry->author_id, 'status' => self::uiStatus($entry->status)];
        match ($action) {
            'delete', 'restore' => $selected->each(fn (Entry $entry) => $this->authorizeContent('delete', $contentType, $owner($entry))),
            'publish', 'draft', 'archive' => $this->authorizeContent('publish', $contentType),
            'duplicate' => $this->authorizeContent('create', $contentType),
            'delete_permanently' => $this->authorizeContent('forceDelete', $contentType),
            default => abort(422, 'Unknown bulk action.'),
        };

        foreach ($selected as $entry) {
            match ($action) {
                'delete' => $entry->trashed() ?: $this->sharedEntries()->delete($entry, Auth::user()),
                'restore' => ! $entry->trashed() ?: $this->sharedEntries()->restore($entry, Auth::user()),
                'publish' => $this->sharedMove($entry, 'published'),
                'draft' => $this->sharedMove($entry, 'draft'),
                'archive' => $this->sharedMove($entry, 'archived'),
                'duplicate' => $this->sharedEntries()->duplicate($entry, Auth::user()),
                'delete_permanently' => $this->sharedEntries()->forceDelete($entry),
            };
        }

        return redirect()->back()->with('success', 'Bulk action completed successfully.');
    }

    private function sharedRestore(ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('delete', $contentType, (object) ['created_by' => $entry->author_id, 'status' => self::uiStatus($entry->status)]);
        $this->sharedEntries()->restore($entry, Auth::user());

        return redirect()->back()->with('success', 'Entry restored successfully.');
    }

    private function sharedDuplicate(ContentType $contentType, mixed $id): RedirectResponse
    {
        $entry = $this->sharedEntry($contentType, $id);
        $this->authorizeContent('create', $contentType);
        $this->sharedEntries()->duplicate($entry, Auth::user());

        return redirect()->back()->with('success', 'Entry duplicated successfully.');
    }

    /**
     * Publish, unpublish or archive from a list action. The workflow decides the way there: a
     * draft goes straight to published, an entry in review is approved on the way.
     */
    private function sharedMove(Entry $entry, string $to): void
    {
        $publishing = app(PublishingService::class);
        if (! $publishing->canMove($entry->status, $to) && $publishing->canMove($entry->status, 'draft')) {
            $publishing->transition($entry, 'draft', Auth::id());
        }
        $publishing->transition($entry->fresh(), $to, Auth::id());
    }

    private function sharedSingleIndex(ContentType $contentType): Response
    {
        $entry = Entry::with(['localizations', 'terms'])->where('content_type_id', $contentType->id)->orderBy('id')->first();

        return Inertia::render('Admin/ContentManager/SingleIndex', [
            'contentType' => $contentType,
            'entry' => $entry ? $this->sharedRow($entry, new EntrySchema($contentType)) : null,
            'fields' => $contentType->contentTypeFields()->orderBy('order')->get(),
            'container_settings' => $contentType->container_settings ?? [],
            'contentTypes' => ContentType::orderBy('order')->orderBy('name')->get(),
            'categories' => $contentType->supportsCategories() ? $this->sharedTermOptions($contentType, 'category') : [],
            'tags' => $contentType->supportsTags() ? $this->sharedTermOptions($contentType, 'tag') : [],
            'selectedCategoryIds' => $entry ? $entry->terms->where('kind', 'category')->pluck('id')->values()->all() : [],
            'selectedTagIds' => $entry ? $entry->terms->where('kind', 'tag')->pluck('id')->values()->all() : [],
        ]);
    }

    private function sharedSingleUpdate(Request $request, ContentType $contentType): RedirectResponse
    {
        $entry = Entry::where('content_type_id', $contentType->id)->orderBy('id')->first();
        $input = $this->sharedInput($request, $contentType, $entry);
        unset($input['status']);

        $saved = $this->sharedSave(fn () => $entry
            ? $this->sharedEntries()->update($entry, $input, Auth::user(), null, true)
            : $this->sharedEntries()->create($contentType, [...$input, 'status' => 'published'], Auth::user(), true));
        if ($saved instanceof RedirectResponse) {
            return $saved;
        }

        return redirect()->back()->with('success', ucfirst($contentType->singular_name).' updated successfully!');
    }

    private function sharedEntriesCount(ContentType $contentType): int
    {
        return Entry::where('content_type_id', $contentType->id)->count();
    }

    /**
     * Categories or tags admin page, on terms.
     */
    private function sharedTaxonomyIndex(ContentType $contentType, string $kind): Response
    {
        $terms = Term::where('kind', $kind)->where('content_type_id', $contentType->id)->orderBy('order')->orderBy('name')->get();
        $tree = function (?int $parentId) use (&$tree, $terms) {
            return $terms->where('parent_id', $parentId)->map(fn (Term $term) => [
                'id' => $term->id, 'name' => $term->name, 'slug' => $term->slug, 'description' => $term->description,
                'parent_id' => $term->parent_id, 'order' => $term->order, 'created_at' => $term->created_at, 'updated_at' => $term->updated_at,
                'children' => $tree($term->id),
            ])->values();
        };
        $plural = $kind === 'category' ? 'categories' : 'tags';

        return Inertia::render($kind === 'category' ? 'Admin/ContentManager/Categories/Index' : 'Admin/ContentManager/Tags/Index', [
            'contentType' => $contentType->only(['id', 'name', 'api_id', 'singular_name', 'plural_name']),
            $plural => $tree(null),
            $kind === 'category' ? 'flatCategories' : 'flatTags' => $terms->map(fn (Term $term) => $term->only(['id', 'name', 'slug', 'parent_id']))->values(),
            'errors' => session('errors') ? session('errors')->getBag('default')->getMessages() : [],
        ]);
    }

    private function sharedTaxonomySave(Request $request, ContentType $contentType, string $kind, ?Term $term = null): RedirectResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('terms', 'slug')->where('kind', $kind)->where('scope_key', $contentType->id)->ignore($term?->id)],
            'description' => 'nullable|string',
            'parent_id' => ['nullable', Rule::exists('terms', 'id')->where('kind', $kind)->where('content_type_id', $contentType->id)],
            'order' => 'nullable|integer|min:0',
        ]);
        if ($validator->fails()) {
            return back()->withErrors($validator)->withInput();
        }

        $values = [
            'name' => $request->input('name'),
            'slug' => $request->input('slug') ?: app(\App\Services\Entries\LocalizationService::class)->slugify((string) $request->input('name')),
            'description' => $request->input('description'),
            'parent_id' => $request->input('parent_id'),
            'order' => (int) $request->input('order', 0),
        ];
        $term ? $term->update($values) : Term::create([...$values, 'kind' => $kind, 'content_type_id' => $contentType->id]);

        $plural = $kind === 'category' ? 'categories' : 'tags';

        return redirect()->route("admin.content-manager.{$plural}.index", $contentType)
            ->with('success', ($kind === 'category' ? 'Category' : 'Tag').($term ? ' updated' : ' created').' successfully.');
    }

    private function sharedTerm(ContentType $contentType, string $kind, mixed $id): Term
    {
        return Term::where('kind', $kind)->where('content_type_id', $contentType->id)->findOrFail((int) $id);
    }
}
