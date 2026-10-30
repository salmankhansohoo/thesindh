export default function AppLogo() {
    const appName = import.meta.env.VITE_APP_NAME || 'The Sindh';

    return (
        <>
            <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-md bg-white/10 ring-1 ring-white/15">
                <img src="/images/sindh-logo.webp" alt="" width={28} height={15} className="h-auto w-7" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate leading-tight font-semibold">{appName}</span>
                <span className="truncate text-[10px] font-semibold tracking-[0.16em] text-sidebar-primary uppercase">Content Studio</span>
            </div>
        </>
    );
}
