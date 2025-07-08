<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\TestControllers\PageBuilderTestController;

/*
|--------------------------------------------------------------------------
| Development/Testing Routes
|--------------------------------------------------------------------------
|
| These routes are for development and testing purposes only.
| They should not be used in production environments.
|
*/

Route::prefix('admin/pagebuilder/test')->name('public.pagebuilder.test.')->group(function () {
    Route::get('content-manager/{contentTypeApiId}/{id}', [\App\Http\Controllers\TestControllers\PublicPageBuilderController::class, 'test'])->name('content-manager');
    Route::post('content-manager/{contentTypeApiId}/{id}/save', [\App\Http\Controllers\TestControllers\PublicPageBuilderController::class, 'save'])->name('content-manager.save');
    Route::get('content-manager/{contentTypeApiId}/{id}/preview', [\App\Http\Controllers\TestControllers\PublicPageBuilderController::class, 'preview'])->name('content-manager.preview');
});
