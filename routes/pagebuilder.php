<?php

use Illuminate\Support\Facades\Route;
use App\PageBuilder\Controllers\PageBuilderController;

// Page Builder Routes
Route::prefix('pagebuilder')->name('pagebuilder.')->group(function () {
    // Customize existing content
    // Route::get('page/{id}', [PageBuilderController::class, 'customizePage'])->name('page.customize');
    // Route::get('post/{id}', [PageBuilderController::class, 'customizePost'])->name('post.customize');
    Route::get('content-manager/{contentType}/{id}', [PageBuilderController::class, 'customizeContentManager'])->name('content-manager.customize');

    // Create new content
    Route::get('content-manager/{contentType}/create', [PageBuilderController::class, 'createContentManager'])->name('content-manager.create');

    // Save page builder data
    Route::post('page/{id}', [PageBuilderController::class, 'savePage'])->name('page.save');
    Route::post('post/{id}', [PageBuilderController::class, 'savePost'])->name('post.save');
    Route::post('content-manager/{contentType}/{id}', [PageBuilderController::class, 'saveContentManager'])->name('content-manager.save');

    // API routes for page builder data
    Route::prefix('api')->name('api.')->group(function () {
        Route::get('data', [PageBuilderController::class, 'index'])->name('data.index');
        Route::get('data/{id}', [PageBuilderController::class, 'show'])->name('data.show');
        Route::post('data', [PageBuilderController::class, 'store'])->name('data.store');
        Route::put('data/{id}', [PageBuilderController::class, 'update'])->name('data.update');
        Route::delete('data/{id}', [PageBuilderController::class, 'destroy'])->name('data.destroy');
    });
});
