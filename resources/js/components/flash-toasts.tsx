import { router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

interface Flash {
    success?: string | null;
    error?: string | null;
    info?: string | null;
}

// Pages that still show their own flash message (System/Updates belongs to the Database Updates work).
const PAGES_WITH_OWN_FLASH = ['Admin/System/Updates'];

function show(flash: Flash | undefined, component: string): void {
    if (!flash || PAGES_WITH_OWN_FLASH.includes(component)) {
        return;
    }

    // The id stops the same message from stacking when a page re-renders.
    if (flash.success) toast.success(flash.success, { id: `flash-success:${flash.success}` });
    if (flash.error) toast.error(flash.error, { id: `flash-error:${flash.error}` });
    if (flash.info) toast.info(flash.info, { id: `flash-info:${flash.info}` });
}

/**
 * Shows the server's flash messages (`->with('success' | 'error' | 'info', ...)`) as toasts on
 * every admin page, so pages no longer need to read `flash` themselves. When a page already
 * showed its own toast for the same request, that one is kept and the flash is skipped, so the
 * user never gets two messages for one action.
 */
export function FlashToasts() {
    const { props, component } = usePage<{ flash?: Flash }>();

    useEffect(() => {
        show(props.flash, component);
        // Only the page the app opened with; later pages arrive through the router events below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let toastsAtStart = 0;

        const removeStart = router.on('start', () => {
            toastsAtStart = toast.getHistory().length;
        });

        const removeSuccess = router.on('success', (event) => {
            const page = event.detail.page;

            // The visit's own onSuccess runs after this event, so check once it has had its turn.
            window.setTimeout(() => {
                if (toast.getHistory().length === toastsAtStart) {
                    show(page.props.flash as Flash | undefined, page.component);
                }
            }, 0);
        });

        return () => {
            removeStart();
            removeSuccess();
        };
    }, []);

    return null;
}
