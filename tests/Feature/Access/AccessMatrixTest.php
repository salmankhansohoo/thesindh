<?php

namespace Tests\Feature\Access;

use App\Models\User;
use App\Services\Access\AccessService;
use App\Services\Access\DefaultRoles;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.6.1 (roles plan §10.7): every built-in role, and a person with no role, against every
 * admin page. CONTRACT says which permissions open each page (any one of them is enough); a page
 * must answer 403 exactly when the person holds none of them, and never fail with a server error.
 * A new admin page without an entry here fails the test, so its rule has to be written down.
 */
class AccessMatrixTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    /**
     * "*" = anyone who may enter the admin; "@" = anyone signed in (their own profile pages);
     * ">" = an old address that redirects everyone elsewhere (the target page has its own rule).
     */
    private const CONTRACT = [
        'admin/settings/profile' => ['@'],
        'admin/settings/password' => ['@'],
        'admin/settings/appearance' => ['@'],
        'admin/dashboard' => ['*'],
        'admin/dashboard/monthly-stats' => ['*'],
        'admin/settings' => ['settings.view'],
        'admin/settings/personalisation' => ['appearance.manage'],
        'admin/content-types/navigation' => ['*'],
        'admin/content-types/sidebar-list' => ['*'],

        'admin/content-manager' => ['content.view'],
        'admin/content-manager/sidebar-data' => ['content.view'],
        'admin/pagebuilder/api/data' => ['content.view'],
        'admin/content-types' => ['content_types.manage'],
        'admin/content-types/create' => ['content_types.manage'],
        'admin/categories' => ['>'],
        'admin/categories/create' => ['>'],
        'admin/tags' => ['>'],
        'admin/tags/create' => ['>'],
        'admin/media' => ['media.view'],
        'admin/comments' => ['comments.manage'],

        'admin/users' => ['users.view', 'users.manage'],
        'admin/users/create' => ['users.create'],
        'admin/roles' => ['roles.view', 'roles.manage'],
        'admin/roles/create' => ['roles.manage'],
        'admin/cms-roles' => ['roles.view', 'roles.manage'],
        'admin/cms-roles/create' => ['roles.manage'],
        'admin/permissions' => ['roles.view', 'roles.manage'],
        'admin/api/permissions' => ['roles.view', 'roles.manage'],
        'admin/teams' => ['teams.view', 'teams.manage'],
        'admin/teams/create' => ['teams.manage'],
        'admin/api/teams' => ['teams.view', 'teams.manage'],

        'admin/languages' => ['languages.view', 'languages.manage'],
        'admin/languages/create' => ['languages.manage'],
        'admin/languages/font-settings' => ['languages.view', 'languages.manage'],
        'admin/language-files' => ['languages.manage'],
        'admin/language-files/create' => ['languages.manage'],
        'admin/fonts' => ['fonts.view', 'fonts.manage'],
        'admin/fonts/create' => ['fonts.manage'],
        'admin/fonts/duplicates' => ['fonts.view', 'fonts.manage'],
        'admin/fonts/conversion-capabilities' => ['fonts.view', 'fonts.manage'],
        'admin/fonts/generate-css' => ['fonts.manage'],
        'admin/settings/fonts' => ['>'],
        'admin/translations' => ['translations.view', 'translations.manage'],
        'admin/ai-translations/activities' => ['translations.manage'],
        'admin/ai-translations/content-type-list' => ['translations.manage'],
        'admin/ai-translations/providers' => ['translations.manage'],

        'admin/appearance/menus' => ['appearance.manage'],
        'admin/appearance/templates' => ['appearance.manage'],
        'admin/appearance/templates/create' => ['appearance.manage'],
        'admin/appearance/themes' => ['appearance.manage'],
        'admin/menus' => ['appearance.manage'],

        'admin/settings/general' => ['settings.view'],
        'admin/settings/general/content-types-pagebuilder' => ['settings.view'],
        'admin/settings/ai-providers' => ['settings.view'],
        'admin/settings/security' => ['settings.view'],
        'admin/settings/url-structure' => ['settings.view'],
        'admin/media-settings' => ['settings.view'],
        'admin/chat' => ['settings.manage'],

        'admin/settings/audit-logs' => ['audit.view'],
        'admin/settings/login-history' => ['audit.view'],
        'admin/backup' => ['system.manage'],
        'admin/settings/system' => ['system.manage'],
        'admin/system/updates' => ['system.manage'],
        'admin/system/updates/source' => ['system.manage'],
    ];

    public function test_every_role_reaches_exactly_the_admin_pages_its_permissions_open(): void
    {
        $this->seedCms();
        DefaultRoles::install(reset: true);

        $pages = collect(Route::getRoutes()->getRoutes())
            ->filter(fn ($route) => in_array('GET', $route->methods(), true) && str_starts_with($route->uri(), 'admin/') && ! str_contains($route->uri(), '{'))
            ->map(fn ($route) => $route->uri())
            ->unique()->sort()->values();

        $unlisted = $pages->reject(fn ($uri) => array_key_exists($uri, self::CONTRACT))->values()->all();
        expect($unlisted)->toBe([], 'Admin pages without an access rule in CONTRACT: '.implode(', ', $unlisted));

        $people = collect(array_keys(DefaultRoles::RANKS))->mapWithKeys(fn ($slug) => [$slug => $this->userWithRole($slug)]);
        $people['(no role)'] = User::factory()->create();

        $access = app(AccessService::class);
        $mismatches = [];
        foreach ($people as $label => $person) {
            foreach ($pages as $uri) {
                $rule = self::CONTRACT[$uri];
                $expected = $rule === ['@'] || collect($rule)->contains(fn ($permission) => $access->allows($person, $permission === '*' ? 'access-admin' : $permission));

                $status = $this->actingAs($person)->get('/'.$uri)->getStatusCode();

                if ($rule === ['>']) {
                    // Someone who may not enter the admin can be stopped before the redirect.
                    if ($status !== 302 && ! ($status === 403 && ! $access->allows($person, 'access-admin'))) {
                        $mismatches[] = sprintf('%s → /%s: %d (expected a redirect)', $label, $uri, $status);
                    }

                    continue;
                }

                if ($status >= 500 || ($status === 403) === $expected) {
                    $mismatches[] = sprintf('%s → /%s: %d (expected %s)', $label, $uri, $status, $expected ? 'access' : '403');
                }
            }
        }

        expect($mismatches)->toBe([], "Access matrix mismatches:\n".implode("\n", $mismatches));
    }
}
