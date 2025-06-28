<?php

use Illuminate\Support\Facades\Route;
use App\PageBuilder\Controllers\PageBuilderController;

// Page Builder Routes
Route::prefix('pagebuilder')->name('pagebuilder.')->group(function () {
    // Customize existing content
    Route::get('page/{id}', [PageBuilderController::class, 'customizePage'])->name('page.customize');
    Route::get('post/{id}', [PageBuilderController::class, 'customizePost'])->name('post.customize');
    Route::get('dynamic-content/{contentType}/{id}', [PageBuilderController::class, 'customizeDynamicContent'])->name('dynamic-content.customize');
    
    // Create new content
    Route::get('dynamic-content/{contentType}/create', [PageBuilderController::class, 'createDynamicContent'])->name('dynamic-content.create');
    
    // Save page builder data
    Route::post('page/{id}', [PageBuilderController::class, 'savePage'])->name('page.save');
    Route::post('post/{id}', [PageBuilderController::class, 'savePost'])->name('post.save');
    Route::post('dynamic-content/{contentType}/{id}', [PageBuilderController::class, 'saveDynamicContent'])->name('dynamic-content.save');
    
    // API routes for page builder data
    Route::prefix('api')->name('api.')->group(function () {
        Route::get('data', [PageBuilderController::class, 'index'])->name('data.index');
        Route::get('data/{id}', [PageBuilderController::class, 'show'])->name('data.show');
        Route::post('data', [PageBuilderController::class, 'store'])->name('data.store');
        Route::put('data/{id}', [PageBuilderController::class, 'update'])->name('data.update');
        Route::delete('data/{id}', [PageBuilderController::class, 'destroy'])->name('data.destroy');
    });
});
