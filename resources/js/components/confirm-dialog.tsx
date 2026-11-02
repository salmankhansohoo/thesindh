import { useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/contexts/LanguageContext';

export interface ConfirmOptions {
    title?: string;
    description?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    /** Red confirm button, for deleting and other actions that can't be undone. */
    destructive?: boolean;
}

export interface PromptOptions extends Omit<ConfirmOptions, 'destructive'> {
    label?: string;
    placeholder?: string;
    defaultValue?: string;
}

type Request =
    | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
    | { kind: 'prompt'; options: PromptOptions; resolve: (value: string | null) => void };

// One dialog for the whole app. Pages render their layout (and so the host) below themselves,
// so requests go through this small store rather than React context.
let pending: Request | null = null;
const listeners = new Set<() => void>();

function setPending(next: Request | null): void {
    pending = next;
    listeners.forEach((listener) => listener());
}

/** The app's replacement for window.confirm(): resolves true when the user confirms. */
export function confirmDialog(options: ConfirmOptions = {}): Promise<boolean> {
    return new Promise((resolve) => setPending({ kind: 'confirm', options, resolve }));
}

/** The app's replacement for window.prompt(): resolves the text, or null when cancelled. */
export function promptDialog(options: PromptOptions = {}): Promise<string | null> {
    return new Promise((resolve) => setPending({ kind: 'prompt', options, resolve }));
}

export function useConfirmDialog() {
    return { confirm: confirmDialog, prompt: promptDialog };
}

/** Renders the pending confirm or prompt. Mounted once, by AppShell. */
export function ConfirmDialogHost() {
    const { t } = useTranslation();
    const request = useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => pending,
        () => null,
    );
    const [value, setValue] = useState('');
    const shownFor = useRef<Request | null>(null);

    if (request && shownFor.current !== request) {
        shownFor.current = request;
        setValue(request.kind === 'prompt' ? (request.options.defaultValue ?? '') : '');
    }

    const finish = (accepted: boolean) => {
        if (!request) {
            return;
        }

        setPending(null);
        if (request.kind === 'confirm') {
            request.resolve(accepted);
        } else {
            request.resolve(accepted ? value : null);
        }
    };

    const options = request?.options ?? {};
    const destructive = request?.kind === 'confirm' && request.options.destructive;

    return (
        <AlertDialog open={request !== null} onOpenChange={(isOpen) => !isOpen && finish(false)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{options.title ?? t('admin.dialogs.confirm_title', 'Are you sure?')}</AlertDialogTitle>
                    {options.description && <AlertDialogDescription>{options.description}</AlertDialogDescription>}
                </AlertDialogHeader>
                {request?.kind === 'prompt' && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            if (value.trim() !== '') {
                                finish(true);
                            }
                        }}
                    >
                        <Input
                            autoFocus
                            aria-label={request.options.label ?? request.options.title}
                            placeholder={request.options.placeholder}
                            value={value}
                            onChange={(event) => setValue(event.target.value)}
                        />
                    </form>
                )}
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => finish(false)}>{options.cancelLabel ?? t('admin.dialogs.cancel', 'Cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                        className={destructive ? buttonVariants({ variant: 'destructive' }) : undefined}
                        disabled={request?.kind === 'prompt' && value.trim() === ''}
                        onClick={() => finish(true)}
                    >
                        {options.confirmLabel ?? (destructive ? t('admin.dialogs.delete', 'Delete') : t('admin.dialogs.continue', 'Continue'))}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
