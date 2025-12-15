<?php

namespace Database\Seeders;

use App\Models\NavigationMenu;
use App\Models\NavigationItem;
use Illuminate\Database\Seeder;

class NavigationSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Creating navigation menus...');

        // Create main navigation menus
        $menus = [
            [
                'name' => 'Main Navigation',
                'slug' => 'main-navigation',
                'type' => 'header',
                'default' => true,
                'description' => 'Primary navigation menu displayed in the header',
                'icon' => 'menu',
                'position' => 'header',
                'is_active' => true,
                'is_custom' => false,
                'is_primary' => true,
            ],
            [
                'name' => 'Footer Menu',
                'slug' => 'footer-menu',
                'type' => 'footer',
                'default' => false,
                'description' => 'Navigation menu displayed in the footer',
                'icon' => 'grid',
                'position' => 'footer',
                'is_active' => true,
                'is_custom' => false,
                'is_primary' => false,
            ],
            [
                'name' => 'Sidebar Menu',
                'slug' => 'sidebar-menu',
                'type' => 'sidebar',
                'default' => false,
                'description' => 'Navigation menu for sidebar areas',
                'icon' => 'sidebar',
                'position' => 'sidebar',
                'is_active' => true,
                'is_custom' => false,
                'is_primary' => false,
            ],
            [
                'name' => 'Admin Navigation',
                'slug' => 'admin-navigation',
                'type' => 'admin',
                'default' => false,
                'description' => 'Navigation menu for admin panel',
                'icon' => 'settings',
                'position' => 'admin',
                'is_active' => true,
                'is_custom' => false,
                'is_primary' => false,
            ],
        ];

        foreach ($menus as $menuData) {
            $menu = NavigationMenu::firstOrCreate(
                ['slug' => $menuData['slug']],
                $menuData
            );

            $this->command->info('✓ Menu created: ' . $menu->name);

            // Create navigation items for each menu
            $this->createNavigationItems($menu);
        }

        $this->command->info('');
        $this->command->info('Total navigation menus created: ' . NavigationMenu::count());
        $this->command->info('Total navigation items created: ' . NavigationItem::count());
    }

    private function createNavigationItems(NavigationMenu $menu)
    {
        $items = [];

        switch ($menu->slug) {
            case 'main-navigation':
                $items = [
                    [
                        'label' => 'Home',
                        'url' => '/',
                        'slug' => 'home',
                        'order' => 1,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                    [
                        'label' => 'About',
                        'url' => '/about',
                        'slug' => 'about',
                        'order' => 2,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                    [
                        'label' => 'Blog',
                        'url' => '/blog',
                        'slug' => 'blog',
                        'order' => 3,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'All Posts',
                                'url' => '/blog',
                                'slug' => 'all-posts',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Technology',
                                'url' => '/blog/category/technology',
                                'slug' => 'technology',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Design',
                                'url' => '/blog/category/design',
                                'slug' => 'design',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Services',
                        'url' => '/services',
                        'slug' => 'services',
                        'order' => 4,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'Web Development',
                                'url' => '/services/web-development',
                                'slug' => 'web-development',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Mobile Apps',
                                'url' => '/services/mobile-apps',
                                'slug' => 'mobile-apps',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Consulting',
                                'url' => '/services/consulting',
                                'slug' => 'consulting',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Contact',
                        'url' => '/contact',
                        'slug' => 'contact',
                        'order' => 5,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                ];
                break;

            case 'footer-menu':
                $items = [
                    [
                        'label' => 'Company',
                        'url' => '#',
                        'slug' => 'company',
                        'order' => 1,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'About Us',
                                'url' => '/about',
                                'slug' => 'about-us',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Our Team',
                                'url' => '/team',
                                'slug' => 'our-team',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Careers',
                                'url' => '/careers',
                                'slug' => 'careers',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Support',
                        'url' => '#',
                        'slug' => 'support',
                        'order' => 2,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'Help Center',
                                'url' => '/help',
                                'slug' => 'help-center',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Documentation',
                                'url' => '/docs',
                                'slug' => 'documentation',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Contact Support',
                                'url' => '/support',
                                'slug' => 'contact-support',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Legal',
                        'url' => '#',
                        'slug' => 'legal',
                        'order' => 3,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'Privacy Policy',
                                'url' => '/privacy',
                                'slug' => 'privacy-policy',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Terms of Service',
                                'url' => '/terms',
                                'slug' => 'terms-of-service',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Cookie Policy',
                                'url' => '/cookies',
                                'slug' => 'cookie-policy',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                ];
                break;

            case 'sidebar-menu':
                $items = [
                    [
                        'label' => 'Quick Links',
                        'url' => '#',
                        'slug' => 'quick-links',
                        'order' => 1,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'Dashboard',
                                'url' => '/dashboard',
                                'slug' => 'dashboard',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Profile',
                                'url' => '/profile',
                                'slug' => 'profile',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Settings',
                                'url' => '/settings',
                                'slug' => 'settings',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Categories',
                        'url' => '/categories',
                        'slug' => 'categories',
                        'order' => 2,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                    [
                        'label' => 'Popular Tags',
                        'url' => '/tags',
                        'slug' => 'popular-tags',
                        'order' => 3,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                ];
                break;

            case 'admin-navigation':
                $items = [
                    [
                        'label' => 'Dashboard',
                        'url' => '/admin',
                        'slug' => 'admin-dashboard',
                        'order' => 1,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                    [
                        'label' => 'Content',
                        'url' => '#',
                        'slug' => 'content',
                        'order' => 2,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'Posts',
                                'url' => '/admin/posts',
                                'slug' => 'admin-posts',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Pages',
                                'url' => '/admin/pages',
                                'slug' => 'admin-pages',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Media',
                                'url' => '/admin/media',
                                'slug' => 'admin-media',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Users & Roles',
                        'url' => '#',
                        'slug' => 'users-roles',
                        'order' => 3,
                        'target' => '_self',
                        'is_external' => false,
                        'children' => [
                            [
                                'label' => 'Users',
                                'url' => '/admin/users',
                                'slug' => 'admin-users',
                                'order' => 1,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Roles',
                                'url' => '/admin/roles',
                                'slug' => 'admin-roles',
                                'order' => 2,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Permissions',
                                'url' => '/admin/permissions',
                                'slug' => 'admin-permissions',
                                'order' => 3,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                            [
                                'label' => 'Teams',
                                'url' => '/admin/teams',
                                'slug' => 'admin-teams',
                                'order' => 4,
                                'target' => '_self',
                                'is_external' => false,
                            ],
                        ]
                    ],
                    [
                        'label' => 'Settings',
                        'url' => '/admin/settings',
                        'slug' => 'admin-settings',
                        'order' => 4,
                        'target' => '_self',
                        'is_external' => false,
                    ],
                ];
                break;
        }

        $this->createItemsRecursively($menu, $items);
    }

    private function createItemsRecursively(NavigationMenu $menu, array $items, $parentId = null)
    {
        foreach ($items as $itemData) {
            $children = $itemData['children'] ?? [];
            unset($itemData['children']);

            $item = NavigationItem::firstOrCreate(
                [
                    'navigation_menu_id' => $menu->id,
                    'slug' => $itemData['slug'],
                    'parent_id' => $parentId
                ],
                array_merge($itemData, [
                    'navigation_menu_id' => $menu->id,
                    'parent_id' => $parentId
                ])
            );

            $prefix = $parentId ? '    ↳ ' : '  ↳ ';
            $this->command->info($prefix . 'Item created: ' . $item->label);

            // Create children recursively
            if (!empty($children)) {
                $this->createItemsRecursively($menu, $children, $item->id);
            }
        }
    }
}
