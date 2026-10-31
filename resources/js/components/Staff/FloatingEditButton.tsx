import { Link, usePage } from '@inertiajs/react';
import { Pencil } from 'lucide-react';

/**
 * Floating Edit Button for Staff members
 * Appears on public frontend pages that represent a CMS entry
 */
export default function FloatingEditButton() {
    const { props } = usePage<any>();
    const { auth, post, entry, contentType } = props;
    
    // Check if user is staff (Super Admin or has specific permission)
    const isStaff = auth?.user?.roles?.some((role: any) => role.slug === 'super-admin') || 
                    auth?.user?.permissions?.includes('access-admin');

    if (!isStaff) return null;

    let editUrl = '';

    // 1. Handle Blogs (Collection type 'post')
    if (post?.id) {
        editUrl = route('admin.content-manager.collection.edit', { 
            api_id: 'post', 
            id: post.id 
        });
    } 
    // 2. Handle Dynamic Content (Generic Collection or Single types)
    else if (entry?.id && contentType?.api_id) {
        if (contentType.kind === 'single') {
            editUrl = route('admin.content-manager.single.index', { api_id: contentType.api_id });
        } else {
            editUrl = route('admin.content-manager.collection.edit', { 
                api_id: contentType.api_id, 
                id: entry.id 
            });
        }
    }

    if (!editUrl) return null;

    return (
        <div className="fixed bottom-24 right-6 z-[60] animate-in fade-in slide-in-from-right-8 duration-500">
            <Link
                href={editUrl}
                className="flex items-center gap-2 group p-2 pr-4 rounded-lg bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.1)] hover:bg-white/20 hover:shadow-[0_8px_32px_rgba(136,8,8,0.2)] transition-all duration-300"
            >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#880808] to-[#DAA520] flex items-center justify-center shadow-lg group-hover:scale-105 group-hover:rotate-6 transition-transform">
                    <Pencil className="w-5 h-5 text-white" />
                </div>
                <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-widest text-[#880808]/60 font-bold leading-none mb-1">Staff Access</span>
                    <span className="font-serif font-black text-[#880808] leading-none">
                        Edit in CMS
                    </span>
                </div>
            </Link>
        </div>
    );
}
