import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import axios from 'axios';
import { Loader2, Pencil, Plus } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { CitationChoice, EditorServices, LinkableEntry, Source, SourceAuthor, Translate } from './types';

type Request =
    | { kind: 'note'; note: string; resolve: (note: string | null) => void }
    | { kind: 'source'; current?: { sourceId: number; locator: string }; resolve: (choice: CitationChoice | null) => void }
    | { kind: 'entry'; resolve: (entry: LinkableEntry | null) => void };

/** The footnote, source and entry dialogs, opened by the editor's blocks. */
export function useResearchDialogs(t: Translate) {
    const [request, setRequest] = useState<Request | null>(null);
    const services = useMemo<Pick<EditorServices, 'editNote' | 'pickSource' | 'pickEntry'>>(
        () => ({
            editNote: (note = '') => new Promise((resolve) => setRequest({ kind: 'note', note, resolve })),
            pickSource: (current) => new Promise((resolve) => setRequest({ kind: 'source', current, resolve })),
            pickEntry: () => new Promise((resolve) => setRequest({ kind: 'entry', resolve })),
        }),
        [],
    );
    const finish = <T,>(resolve: (value: T) => void) => (value: T) => {
        setRequest(null);
        resolve(value);
    };

    let dialog: ReactNode = null;
    if (request?.kind === 'note') dialog = <NoteDialog note={request.note} onDone={finish(request.resolve)} t={t} />;
    if (request?.kind === 'source') dialog = <SourceDialog current={request.current} onDone={finish(request.resolve)} t={t} />;
    if (request?.kind === 'entry') dialog = <EntryDialog onDone={finish(request.resolve)} t={t} />;

    return { services, dialog };
}

/** The editor sits inside the entry's own form, which these dialogs' forms must not submit. */
function submitting(run: () => void) {
    return (event: FormEvent) => {
        event.preventDefault();
        event.stopPropagation();
        run();
    };
}

function NoteDialog({ note, onDone, t }: { note: string; onDone: (note: string | null) => void; t: Translate }) {
    const [text, setText] = useState(note);
    const id = useId();

    return (
        <Dialog open onOpenChange={(open) => !open && onDone(null)}>
            <DialogContent>
                <form onSubmit={submitting(() => onDone(text.trim()))} className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>{t('admin.editor.insert.footnote', 'Footnote')}</DialogTitle>
                        <DialogDescription>{t('admin.editor.note_help', 'Notes are numbered in order and listed at the end of the article.')}</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2">
                        <Label htmlFor={id}>{t('admin.editor.note_text', 'Note')}</Label>
                        <Textarea id={id} value={text} dir="auto" rows={4} autoFocus onChange={(event) => setText(event.target.value)} />
                    </div>
                    <DialogFooter>
                        {note && (
                            <Button type="button" variant="ghost" className="text-destructive" onClick={() => onDone('')}>
                                {t('admin.editor.note_remove', 'Remove note')}
                            </Button>
                        )}
                        <Button type="submit" disabled={!text.trim()}>{t('admin.editor.note_save', 'Save note')}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Results for what is typed, newest request wins. `reload` asks again. */
function useLookup<T>(url: string, query: string, t: Translate) {
    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [version, setVersion] = useState(0);
    const translate = useRef(t);
    translate.current = t;

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                const { data } = await axios.get(url, { params: { q: query }, signal: controller.signal });
                setItems(data.data);
                setLoading(false);
            } catch (error) {
                if (axios.isCancel(error)) return;
                setLoading(false);
                toast.error(translate.current('admin.editor.lookup_failed', 'The search didn’t work. Try again.'));
            }
        }, query ? 250 : 0);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [url, query, version]);

    return { items, loading, reload: () => setVersion((v) => v + 1) };
}

function LookupStatus({ loading, empty, message, t }: { loading: boolean; empty: boolean; message: string; t: Translate }) {
    if (!loading && !empty) return null;

    return (
        <p role="status" className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            {loading ? <><Loader2 className="size-4 animate-spin" aria-hidden /> {t('admin.editor.searching', 'Searching…')}</> : message}
        </p>
    );
}

function EntryDialog({ onDone, t }: { onDone: (entry: LinkableEntry | null) => void; t: Translate }) {
    const [query, setQuery] = useState('');
    const { items, loading } = useLookup<LinkableEntry>(route('admin.editor.entries'), query, t);

    return (
        <Dialog open onOpenChange={(open) => !open && onDone(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('admin.editor.insert.entry', 'Link to an entry')}</DialogTitle>
                    <DialogDescription>{t('admin.editor.entry_help', 'The link keeps working if the entry’s address changes.')}</DialogDescription>
                </DialogHeader>
                <Command shouldFilter={false} className="border">
                    <CommandInput value={query} onValueChange={setQuery} dir="auto" placeholder={t('admin.editor.entry_search', 'Search by title')} />
                    <CommandList>
                        <LookupStatus loading={loading && !items.length} empty={!items.length} message={t('admin.editor.entry_none', 'No published entries match.')} t={t} />
                        {items.map((entry) => (
                            <CommandItem key={`${entry.type}-${entry.id}`} value={`${entry.type}-${entry.id}`} onSelect={() => onDone(entry)} className="justify-between gap-3">
                                <span dir="auto" className="truncate">{entry.title}</span>
                                <span className="flex shrink-0 gap-1">
                                    {entry.scheduled && <Badge variant="outline">{t('admin.editor.entry_scheduled', 'Scheduled')}</Badge>}
                                    <Badge variant="secondary">{entry.type_name}</Badge>
                                </span>
                            </CommandItem>
                        ))}
                    </CommandList>
                </Command>
            </DialogContent>
        </Dialog>
    );
}

function SourceDialog({ current, onDone, t }: { current?: { sourceId: number; locator: string }; onDone: (choice: CitationChoice | null) => void; t: Translate }) {
    const [query, setQuery] = useState('');
    const [chosen, setChosen] = useState<Source | null>(null);
    const [editing, setEditing] = useState<Partial<Source> | null>(null);
    const [locator, setLocator] = useState(current?.locator ?? '');
    const { items, loading, reload } = useLookup<Source>(route('admin.editor.sources.index', current && !query ? { id: current.sourceId } : {}), query, t);
    const id = useId();
    const selected = chosen ?? items.find((source) => source.id === current?.sourceId) ?? null;

    const saved = (source: Source) => {
        setChosen(source);
        setEditing(null);
        reload();
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onDone(null)}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {editing ? (editing.id ? t('admin.editor.source_edit', 'Edit source') : t('admin.editor.source_new', 'New source')) : t('admin.editor.insert.citation', 'Citation')}
                    </DialogTitle>
                    <DialogDescription>
                        {editing?.id
                            ? t('admin.editor.source_edit_help', 'Changes show in every article that cites this source.')
                            : t('admin.editor.source_help', 'Sources are shared by all articles and listed at the end of each one that cites them.')}
                    </DialogDescription>
                </DialogHeader>
                {editing ? (
                    <SourceForm source={editing} onSaved={saved} onCancel={() => setEditing(null)} t={t} />
                ) : (
                    <form onSubmit={submitting(() => selected && onDone({ sourceId: selected.id, label: selected.label, locator: locator.trim() }))} className="grid min-w-0 gap-4">
                        <Command shouldFilter={false} className="border">
                            <CommandInput value={query} onValueChange={setQuery} dir="auto" placeholder={t('admin.editor.source_search', 'Search by author, title or year')} />
                            <CommandList className="max-h-52">
                                <LookupStatus loading={loading && !items.length} empty={!items.length} message={t('admin.editor.source_none', 'No sources match. Add it as a new source.')} t={t} />
                                {items.map((source) => (
                                    <CommandItem key={source.id} value={String(source.id)} onSelect={() => setChosen(source)} className="grid gap-0.5">
                                        <span dir="auto" className="font-medium">{source.label}</span>
                                        <span dir="auto" className="text-xs text-muted-foreground">{source.reference}</span>
                                    </CommandItem>
                                ))}
                            </CommandList>
                        </Command>
                        <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => setEditing({ title: query })}>
                            <Plus className="size-4" aria-hidden /> {t('admin.editor.source_new', 'New source')}
                        </Button>
                        {selected && (
                            <div className="grid gap-3 rounded-md border bg-muted/40 p-3">
                                <div className="flex items-start justify-between gap-2 text-sm">
                                    <p dir="auto">{selected.reference}</p>
                                    <Button type="button" size="icon" variant="ghost" className="size-8 shrink-0" aria-label={t('admin.editor.source_edit', 'Edit source')} title={t('admin.editor.source_edit', 'Edit source')} onClick={() => setEditing(selected)}>
                                        <Pencil className="size-4" aria-hidden />
                                    </Button>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor={id}>{t('admin.editor.source_locator', 'Page or section (optional)')}</Label>
                                    <Input id={id} value={locator} dir="auto" maxLength={100} placeholder={t('admin.editor.source_locator_example', 'p. 12')} onChange={(event) => setLocator(event.target.value)} />
                                </div>
                            </div>
                        )}
                        <DialogFooter>
                            <Button type="submit" disabled={!selected}>{current ? t('admin.editor.citation_save', 'Save citation') : t('admin.editor.citation_add', 'Add citation')}</Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

const FIELDS = [
    ['issued', 'Year', 'ltr'],
    ['container-title', 'Journal, book or website it is in', 'auto'],
    ['volume', 'Volume', 'auto'],
    ['page', 'Pages', 'auto'],
    ['publisher', 'Publisher or archive', 'auto'],
    ['publisher-place', 'Place', 'auto'],
    ['ISBN', 'ISBN', 'ltr'],
    ['DOI', 'DOI', 'ltr'],
    ['URL', 'Web address', 'ltr'],
] as const;

/** Which details make sense for each kind of source. The keys are App\Models\Source::TYPES. */
const TYPE_FIELDS: Record<string, readonly string[]> = {
    book: ['issued', 'volume', 'publisher', 'publisher-place', 'ISBN', 'URL'],
    'article-journal': ['issued', 'container-title', 'volume', 'page', 'DOI', 'URL'],
    manuscript: ['issued', 'publisher', 'publisher-place', 'page', 'URL'],
    webpage: ['issued', 'container-title', 'URL'],
    interview: ['issued', 'publisher-place', 'URL'],
};

/** One author per line, "Family, Given"; the Arabic-script comma works too. */
function parseAuthors(text: string): SourceAuthor[] {
    return text
        .split('\n')
        .map((line) => line.split(/[,،]/).map((part) => part.trim()))
        .filter(([family]) => family)
        .map(([family, ...given]) => ({ family, ...(given.length ? { given: given.join(', ') } : {}) }));
}

function SourceForm({ source, onSaved, onCancel, t }: { source: Partial<Source>; onSaved: (source: Source) => void; onCancel: () => void; t: Translate }) {
    const typeNames: Record<string, string> = {
        book: t('admin.editor.source_types.book', 'Book'),
        'article-journal': t('admin.editor.source_types.article-journal', 'Article'),
        manuscript: t('admin.editor.source_types.manuscript', 'Manuscript'),
        webpage: t('admin.editor.source_types.webpage', 'Web page'),
        interview: t('admin.editor.source_types.interview', 'Interview'),
    };
    const [type, setType] = useState(source.type ?? 'book');
    const [title, setTitle] = useState(source.title ?? '');
    const [authors, setAuthors] = useState(() => (source.citation?.author ?? []).map((a) => [a.family, a.given].filter(Boolean).join(', ')).join('\n'));
    const [details, setDetails] = useState<Record<string, string>>(() =>
        Object.fromEntries(FIELDS.map(([key]) => [key, String(source.citation?.[key] ?? '')])),
    );
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [saving, setSaving] = useState(false);
    const id = useId();
    // A filled detail stays visible when the kind changes, so nothing is kept or lost unseen.
    const fields = FIELDS.filter(([key]) => TYPE_FIELDS[type]?.includes(key) || details[key]);

    const save = async () => {
        setSaving(true);
        setErrors({});
        const body = { type, title: title.trim(), citation: { author: parseAuthors(authors), ...Object.fromEntries(Object.entries(details).filter(([, value]) => value.trim())) } };
        try {
            const { data } = source.id ? await axios.put(route('admin.editor.sources.update', source.id), body) : await axios.post(route('admin.editor.sources.store'), body);
            toast.success(t('admin.editor.source_saved', 'Source saved.'));
            onSaved(data.data);
        } catch (error) {
            setSaving(false);
            if (axios.isAxiosError(error) && error.response?.status === 422) setErrors(error.response.data.errors ?? {});
            else toast.error(t('admin.editor.source_failed', 'The source couldn’t be saved. Try again.'));
        }
    };
    const field = (key: string, label: string, control: ReactNode) => (
        <div className="grid content-start gap-1.5">
            <Label htmlFor={`${id}-${key}`}>{label}</Label>
            {control}
            {errors[key] && <p className="text-xs text-destructive">{errors[key][0]}</p>}
        </div>
    );

    return (
        <form onSubmit={submitting(save)} className="grid gap-3">
            {field('type', t('admin.editor.source_type', 'Kind'), (
                <Select value={type} onValueChange={setType}>
                    <SelectTrigger id={`${id}-type`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {Object.keys(TYPE_FIELDS).map((key) => <SelectItem key={key} value={key}>{typeNames[key]}</SelectItem>)}
                    </SelectContent>
                </Select>
            ))}
            {field('title', t('admin.editor.source_title', 'Title'), <Input id={`${id}-title`} value={title} dir="auto" required autoFocus maxLength={500} onChange={(e) => setTitle(e.target.value)} />)}
            {field('citation.author', t('admin.editor.source_authors', 'Authors, one per line: family name, given name'), (
                <Textarea id={`${id}-citation.author`} value={authors} dir="auto" rows={2} placeholder={t('admin.editor.source_authors_example', 'Lambrick, H. T.')} onChange={(e) => setAuthors(e.target.value)} />
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
                {fields.map(([key, label, dir]) => (
                    <div key={key} className={key === 'URL' || key === 'container-title' ? 'sm:col-span-2' : undefined}>
                        {field(`citation.${key}`, t(`admin.editor.source_fields.${key}`, label), (
                            <Input id={`${id}-citation.${key}`} value={details[key]} dir={dir} onChange={(e) => setDetails((old) => ({ ...old, [key]: e.target.value }))} />
                        ))}
                    </div>
                ))}
            </div>
            <DialogFooter>
                <Button type="button" variant="ghost" onClick={onCancel}>{t('admin.editor.back', 'Back')}</Button>
                <Button type="submit" disabled={saving || !title.trim()}>
                    {saving && <Loader2 className="size-4 animate-spin" aria-hidden />} {t('admin.editor.source_save', 'Save source')}
                </Button>
            </DialogFooter>
        </form>
    );
}
