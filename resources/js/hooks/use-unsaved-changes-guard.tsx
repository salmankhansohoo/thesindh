import { router } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useTranslation } from '@/contexts/LanguageContext';

/**
 * Warns before unsaved changes are lost: the browser's own prompt when closing or reloading the tab,
 * and the app's dialog when following a link inside the app. Saving (any non-GET visit) and reloads
 * of the same page are never interrupted.
 *
 * `state` is everything the form would save. Until the user first types or clicks, the saved copy
 * follows it, so editors that tidy their content while loading don't count as changes.
 * Call `markSaved()` after a successful save and render `dialog` once in the page.
 */
export function useUnsavedChangesGuard(state: unknown) {
    const { t } = useTranslation();
    const current = useMemo(() => JSON.stringify(state), [state]);
    const saved = useRef(current);
    const interacted = useRef(false);
    const leaving = useRef(false);
    const [pendingUrl, setPendingUrl] = useState<string | null>(null);

    if (!interacted.current) {
        saved.current = current;
    }

    const isDirty = current !== saved.current;
    const dirty = useRef(isDirty);
    dirty.current = isDirty;

    useEffect(() => {
        const onInteract = () => (interacted.current = true);
        const interactions = ['keydown', 'pointerdown', 'paste', 'drop'] as const;
        interactions.forEach((type) => document.addEventListener(type, onInteract, true));

        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            if (dirty.current && !leaving.current) {
                event.preventDefault();
            }
        };
        window.addEventListener('beforeunload', onBeforeUnload);

        const removeBefore = router.on('before', (event) => {
            const visit = event.detail.visit;
            const samePage = visit.url.pathname === window.location.pathname;

            if (!dirty.current || leaving.current || visit.method !== 'get' || samePage) {
                return;
            }

            event.preventDefault();
            setPendingUrl(visit.url.href);
        });

        return () => {
            interactions.forEach((type) => document.removeEventListener(type, onInteract, true));
            window.removeEventListener('beforeunload', onBeforeUnload);
            removeBefore();
        };
    }, []);

    const markSaved = useCallback(() => {
        saved.current = current;
        dirty.current = false;
    }, [current]);

    const leave = useCallback(() => {
        if (!pendingUrl) {
            return;
        }

        leaving.current = true;
        setPendingUrl(null);
        router.visit(pendingUrl, { onFinish: () => (leaving.current = false) });
    }, [pendingUrl]);

    const dialog = (
        <AlertDialog open={pendingUrl !== null} onOpenChange={(open) => !open && setPendingUrl(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{t('admin.editor.unsaved.title', 'Leave without saving?')}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {t('admin.editor.unsaved.description', "You have changes that haven't been saved. If you leave now, they will be lost.")}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{t('admin.editor.unsaved.stay', 'Stay on this page')}</AlertDialogCancel>
                    <AlertDialogAction onClick={leave}>{t('admin.editor.unsaved.leave', 'Leave without saving')}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );

    return { dialog, isDirty, markSaved };
}
