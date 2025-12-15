<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ContentApiController;
use App\Http\Controllers\Api\IconController;
use App\Http\Controllers\Api\ChatController;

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

// Test route to verify API is working
Route::get('/test', function () {
    return response()->json(['message' => 'API is working']);
});

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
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

    // Collection type entries
    Route::get('{apiId}', [ContentApiController::class, 'getEntries'])->name('entries');
    Route::get('{apiId}/{id}', [ContentApiController::class, 'getEntry'])->name('entry');
    Route::get('{apiId}/slug/{slug}', [ContentApiController::class, 'getEntryBySlug'])->name('entry.slug');

    // Single type content
    Route::get('single/{apiId}', [ContentApiController::class, 'getSingleType'])->name('single');

    // Search across content types
    Route::get('search/global', [ContentApiController::class, 'search'])->name('search');
});

// Content types for navigation
Route::get('/content-types/navigation', [ContentApiController::class, 'getNavigationTypes'])->name('api.content-types.navigation');

// Media API Routes (for field components)
Route::middleware('auth:sanctum')->prefix('media')->name('api.media.')->group(function () {
    Route::get('/', [\App\Http\Controllers\Admin\MediaController::class, 'apiIndex'])->name('index');
    Route::get('/folders', [\App\Http\Controllers\Admin\MediaController::class, 'apiFolders'])->name('folders');
    Route::post('/upload', [\App\Http\Controllers\Admin\MediaController::class, 'apiUpload'])->name('upload');
    Route::get('/{id}', [\App\Http\Controllers\Admin\MediaController::class, 'apiShow'])->name('show');
});

// Relations API Routes (for field components)
Route::middleware('auth:sanctum')->prefix('relations')->name('api.relations.')->group(function () {
    Route::get('/{contentType}', [ContentApiController::class, 'getRelationEntries'])->name('entries');
    Route::get('/{contentType}/search', [ContentApiController::class, 'searchRelationEntries'])->name('search');
});

// Chat API Routes (public)
Route::prefix('chat')->name('api.chat.')->group(function () {
    Route::post('send', [ChatController::class, 'sendMessage'])->name('send');
    Route::get('conversation/{id}', [ChatController::class, 'getConversation'])->name('conversation'); // Get by ID: /api/chat/conversation/{id}
    Route::get('conversation', [ChatController::class, 'getConversation'])->name('conversation.by-email'); // Get by email: /api/chat/conversation?email=...
    Route::post('typing', [ChatController::class, 'sendTyping'])->name('typing');
    Route::post('conversation/{id}/end', [ChatController::class, 'endConversation'])->name('end');
    Route::post('conversation/{id}/review', [ChatController::class, 'submitReview'])->name('review');
});
