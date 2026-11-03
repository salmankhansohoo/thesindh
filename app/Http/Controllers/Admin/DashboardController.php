<?php

namespace App\Http\Controllers\Admin;

use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;
use App\Models\User;
use App\Models\Media;
use App\Models\ContentType;
use OwenIt\Auditing\Models\Audit;
use App\Models\LoginHistory;
use App\Services\DynamicContentTableService;

class DashboardController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'dashboard';

    public function __construct(
        private DynamicContentTableService $dynamicContentTables,
    ) {}

    /**
     * Display the admin dashboard.
     */
    public function index(Request $request)
    {
        $this->checkPermission(['view-dashboard']);
        $user = \Auth::user();
        $isSuperAdmin = $user->isSuperAdmin();
        $isAdmin = $user->cmsRoles->contains('name', 'Admin');

        // Recent Audits
        $auditQuery = Audit::with('user')->latest();
        if ($isSuperAdmin) {
            // all
        } elseif ($isAdmin) {
            $superAdminIds = \App\Models\User::whereHas('cmsRoles', function ($q) { $q->where('slug', 'super-admin'); })->pluck('id');
            $auditQuery->where(function ($q) use ($superAdminIds) {
                $q->where('user_type', '!=', \App\Models\User::class)
                  ->orWhereNotIn('user_id', $superAdminIds);
            });
        } else {
            $auditQuery->where('user_id', $user->id)->where('user_type', get_class($user));
        }
        $recentAudits = $auditQuery->limit(5)->get();

        // Recent Login History
        $loginQuery = LoginHistory::with('user')->latest('login_at');
        if ($isSuperAdmin) {
            // all
        } elseif ($isAdmin) {
            $superAdminIds = \App\Models\User::whereHas('cmsRoles', function ($q) { $q->where('slug', 'super-admin'); })->pluck('id');
            $loginQuery->where(function ($q) use ($superAdminIds) {
                $q->where('user_type', '!=', \App\Models\User::class)
                  ->orWhereNotIn('user_id', $superAdminIds);
            });
        } else {
            $loginQuery->where('user_id', $user->id)->where('user_type', get_class($user));
        }
        $recentLogins = $loginQuery->limit(5)->get();

        $ContentManagersCount = ContentType::all()->sum(
            fn ($ct) => $this->dynamicContentTables->countRows($ct->table_name)
        );

        // Pages and Posts counts
        $pagesCount = 0;
        $postsCount = 0;
        foreach (ContentType::all() as $ct) {
            if ($ct->api_id === 'pages') {
                $pagesCount += $this->dynamicContentTables->countRows($ct->table_name);
            }
            if ($ct->api_id === 'posts') {
                $postsCount += $this->dynamicContentTables->countRows($ct->table_name);
            }
        }

        $canViewUsers        = $isSuperAdmin || $isAdmin || $user->hasPermission('view-users');
        $canViewContentTypes = $isSuperAdmin || $isAdmin || $user->hasPermission('manage-content-types');
        $canViewMedia        = $isSuperAdmin || $isAdmin || $user->hasPermission('view-media');
        $canViewContent      = $isSuperAdmin || $isAdmin || $user->hasPermission('access-content-manager');

        $stats = [
            'users'            => $canViewUsers        ? User::count()            : null,
            'media'            => $canViewMedia        ? Media::count()           : null,
            'content_types'    => $canViewContentTypes ? ContentType::count()     : null,
            'dynamic_contents' => $canViewContent      ? $ContentManagersCount    : null,
            'pages'            => $canViewContent      ? $pagesCount              : null,
            'posts'            => $canViewContent      ? $postsCount              : null,
        ];

        $recentContentTypes = ContentType::latest('created_at')->limit(5)->get();
        $recentMedia = Media::latest('created_at')->limit(5)->get();
        // For dynamic contents, sum from all tables (showing just the latest from the first available for now)
        $recentContentManagers = [];
        foreach (ContentType::all() as $ct) {
            $row = $this->dynamicContentTables
                ->query($ct->table_name, excludeTrashed: false)
                ?->orderByDesc('created_at')
                ->limit(1)
                ->first();

            if ($row) {
                $recentContentManagers[] = [
                    'content_type_id' => $ct->id,
                    'content_type_name' => $ct->name,
                    'content_type_api_id' => $ct->api_id,
                    'record' => $row,
                ];
            }

            if (count($recentContentManagers) >= 5) {
                break;
            }
        }

        return Inertia::render('Admin/Dashboard/Index', [
            // Super admins see a notice when an uploaded release has database updates waiting.
            'pendingUpdates' => $isSuperAdmin
                ? app(\App\Services\SystemUpdateService::class)->pendingCount()
                : 0,
            'stats' => $stats,
            'recentAudits' => $recentAudits,
            'recentLogins' => $recentLogins,
            'canSeeMore' => $isSuperAdmin,
            'recentContentTypes' => $recentContentTypes,
            'recentContentManagers' => $recentContentManagers,
            'recentMedia' => $recentMedia,
            'userName' => $user->name,
        ]);
        // return view('admin.dashboard');
    }

    /**
     * Get monthly stats for all major entities for the last 12 months.
     */
    public function getMonthlyStats(Request $request)
    {
        $months = collect(range(0, 11))->map(function ($i) {
            return now()->subMonths(11 - $i)->format('Y-m');
        });

        $models = [
            'users' => \App\Models\User::class,
            'media' => \App\Models\Media::class,
            'content_types' => \App\Models\ContentType::class,
        ];

        // Year-month of created_at, in the database's own dialect (SQLite runs the tests).
        $monthExpression = DB::connection()->getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m')";

        $result = [];
        foreach ($models as $key => $model) {
            $query = $model::query();
            $data = $query
                ->reorder()
                ->selectRaw("{$monthExpression} as month, COUNT(*) as count")
                ->where('created_at', '>=', now()->subMonths(11)->startOfMonth())
                ->groupBy('month')
                ->orderBy('month')
                ->pluck('count', 'month');
            $result[$key] = $months->map(fn($m) => (int)($data[$m] ?? 0))->toArray();
        }

        // Dynamic contents: sum across all content type tables
        $dynamicCounts = [];
        $pagesCounts = [];
        $postsCounts = [];
        foreach ($months as $month) {
            $total = 0;
            $pages = 0;
            $posts = 0;
            foreach (ContentType::all() as $ct) {
                $count = $this->dynamicContentTables->countRowsCreatedBetween(
                    $ct->table_name,
                    $month . '-01 00:00:00',
                    now()->parse($month . '-01')->endOfMonth()->format('Y-m-d 23:59:59'),
                );
                $total += $count;
                if ($ct->api_id === 'pages') {
                    $pages += $count;
                }
                if ($ct->api_id === 'posts') {
                    $posts += $count;
                }
            }
            $dynamicCounts[] = $total;
            $pagesCounts[] = $pages;
            $postsCounts[] = $posts;
        }
        $result['dynamic_contents'] = $dynamicCounts;
        $result['pages'] = $pagesCounts;
        $result['posts'] = $postsCounts;

        return response()->json([
            'months' => $months,
            'series' => $result,
        ]);
    }
}
