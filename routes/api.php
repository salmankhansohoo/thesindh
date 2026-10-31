<?php

use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\ContentApiController;
use App\Http\Controllers\Api\IconController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Test route to verify API is working (local only)
if (app()->environment('local')) {
    Route::get('/test', function () {
        return response()->json(['message' => 'API is working']);
    });
}

Route::middleware(['auth:sanctum', 'account.approved'])->get('/user', function (Request $request) {
    return $request->user();
});

// Icon API Routes
Route::prefix('icons')->name('api.icons.')->group(function () {
    Route::get('/', [IconController::class, 'index'])->name('index');
    Route::get('/{iconName}', [IconController::class, 'show'])->name('show');
    Route::get('/categories', [IconController::class, 'categories'])->name('categories');
    Route::get('/search', [IconController::class, 'search'])->name('search');
    Route::post('/sync', [IconController::class, 'sync'])->name('sync')->middleware('auth:sanctum');
    Route::get('/sync-status', [IconController::class, 'syncStatus'])->name('sync-status');
    Route::post('/check-and-sync', [IconController::class, 'checkAndSync'])->name('check-and-sync')->middleware('auth:sanctum');
});

// Public Content API Routes
Route::prefix('content')->name('api.content.')->group(function () {
    // Get all content types
    Route::get('types', [ContentApiController::class, 'contentTypes'])->name('types');

    // Fixed paths go first, or {apiId}/{id} would capture them
    Route::get('single/{apiId}', [ContentApiController::class, 'getSingleType'])->name('single');
    Route::get('search/global', [ContentApiController::class, 'search'])->name('search');

    // Collection type entries
    Route::get('{apiId}', [ContentApiController::class, 'getEntries'])->name('entries');
    Route::get('{apiId}/{id}', [ContentApiController::class, 'getEntry'])->name('entry')->whereNumber('id');
    Route::get('{apiId}/slug/{slug}', [ContentApiController::class, 'getEntryBySlug'])->name('entry.slug');
});

// Content types for navigation
Route::get('/content-types/navigation', [ContentApiController::class, 'getNavigationTypes'])->name('api.content-types.navigation');

// Media API Routes (for field components)
Route::middleware(['auth:sanctum', 'account.approved', 'permission:view-media'])->prefix('media')->name('api.media.')->group(function () {
    Route::get('/', [MediaController::class, 'apiIndex'])->name('index');
    Route::get('/folders', [MediaController::class, 'apiFolders'])->name('folders');
    Route::post('/folder', [MediaController::class, 'storeFolder'])->name('folder.store')->middleware('permission:upload-media');
    Route::post('/upload', [MediaController::class, 'apiUpload'])->name('upload')->middleware('permission:upload-media');
    Route::get('/{id}', [MediaController::class, 'apiShow'])->name('show');
});

// Relations API Routes (for field components)
Route::middleware(['auth:sanctum', 'account.approved', 'permission:access-content-manager'])->prefix('relations')->name('api.relations.')->group(function () {
    Route::get('/{contentType}', [ContentApiController::class, 'getRelationEntries'])->name('entries');
    Route::get('/{contentType}/search', [ContentApiController::class, 'searchRelationEntries'])->name('search');
});

// Chat API Routes (public)
Route::prefix('chat')->name('api.chat.')->middleware('throttle:60,1')->group(function () {
    Route::post('send', [ChatController::class, 'sendMessage'])->name('send');
    Route::get('conversation/{id}', [ChatController::class, 'getConversation'])->name('conversation'); // Get by ID: /api/chat/conversation/{id}
    Route::get('conversation', [ChatController::class, 'getConversation'])->name('conversation.by-email'); // Get by email: /api/chat/conversation?email=...
    Route::post('typing', [ChatController::class, 'sendTyping'])->name('typing');
    Route::post('conversation/{id}/end', [ChatController::class, 'endConversation'])->name('end');
    Route::post('conversation/{id}/review', [ChatController::class, 'submitReview'])->name('review');
});

// Comments API Routes (public)
Route::prefix('comments')->name('api.comments.')->group(function () {
    Route::get('/', [CommentController::class, 'index'])->name('index');
    Route::post('/', [CommentController::class, 'store'])->name('store')->middleware('throttle:10,1');
    Route::post('{comment}/like', [CommentController::class, 'like'])->name('like')->middleware('throttle:30,1');
});
