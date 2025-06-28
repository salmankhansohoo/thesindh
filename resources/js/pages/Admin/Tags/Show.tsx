import { Link, usePage, Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';

interface PageProps {
    [key: string]: unknown;
}

interface PostItem {
    id: number;
    title: string;
    slug: string;
    status?: 'draft' | 'published';
}

// Interface for the paginated structure
interface PaginatedPosts {
    data: PostItem[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    // Add other pagination properties if needed
}

// Updated TagItem to reflect that 'posts' can be a paginator or a direct array
interface TagItem {
    id: number;
    name: string;
    slug: string;
    posts: PaginatedPosts | PostItem[] | null; // Can be paginator, direct array, or null
}

interface ShowTagProps extends PageProps {
    tag: TagItem;
    auth: { user: AuthUser };
    errors: Record<string, string>;
    [key: string]: unknown;
}

export default function ShowTag() {
    const { tag, auth } = usePage<ShowTagProps>().props;
    const { t } = useTranslation();

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('tags', 'Tags'), href: route('admin.tags.index') },
        { title: tag.name, href: route('admin.tags.show', tag.id) },
    ];

    // Determine the actual list of posts and pagination links
    let postsToDisplay: PostItem[] = [];
    let paginationLinksToDisplay: Array<{ url: string | null; label: string; active: boolean }> = [];

    if (tag.posts) {
        if (Array.isArray(tag.posts)) {
            // Case 1: tag.posts is a direct array
            postsToDisplay = tag.posts;
        } else if (typeof tag.posts === 'object' && 'data' in tag.posts && tag.posts.data) {
            // Case 2: tag.posts is a paginator-like object
            postsToDisplay = (tag.posts as PaginatedPosts).data;
            paginationLinksToDisplay = (tag.posts as PaginatedPosts).links || [];
        }
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={`${t('tag', 'Tag')}: ${tag.name}`} />
            <div className="w-full">
                <div className="bg-white dark:bg-neutral-900 overflow-hidden shadow-sm sm:rounded-lg">
                    <div className="p-6 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-700">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-semibold dark:text-white">
                                {t('posts_with_tag', 'Posts with Tag')}: {tag.name}
                            </h2>
                            <Button asChild variant="outline">
                                <Link href={route('admin.tags.index')}>{t('back_to_tags', 'Back to Tags')}</Link>
                            </Button>
                        </div>

                        {postsToDisplay && postsToDisplay.length > 0 ? (
                            <>
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-700">
                                    <thead className="bg-gray-50 dark:bg-neutral-800">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('title', 'Title')}</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('status', 'Status')}</th>
                                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">{t('view_post', 'View Post')}</span></th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-neutral-900 divide-y divide-gray-200 dark:divide-neutral-700">
                                        {postsToDisplay.map((post) => (
                                            <tr key={post.id}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{post.title}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                        post.status === 'published' ? 'bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-100' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-600 dark:text-yellow-100'
                                                    }`}>
                                                        {post.status ? t(post.status.toLowerCase(), post.status.charAt(0).toUpperCase() + post.status.slice(1)) : t('not_available', 'N/A')}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <Button asChild variant="link" size="sm">
                                                        <Link href={route('admin.posts.edit', post.id)}>{t('view_edit_post', 'View/Edit Post')}</Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {/* Basic Pagination Links */}
                                {paginationLinksToDisplay && paginationLinksToDisplay.length > 0 && (
                                    <div className="mt-4 flex justify-center space-x-1">
                                        {paginationLinksToDisplay.map((link, index) => (
                                            link.url ? (
                                                <Link
                                                    key={index}
                                                    href={link.url}
                                                    className={`px-3 py-2 text-sm rounded-md ${link.active ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-neutral-700 hover:bg-gray-300 dark:hover:bg-neutral-600'}`}
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            ) : (
                                                <span
                                                    key={index}
                                                    className="px-3 py-2 text-sm text-gray-400 dark:text-gray-500"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            )
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <p className="dark:text-gray-400">{t('no_posts_found_with_tag', 'No posts found with this tag.')}</p>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
