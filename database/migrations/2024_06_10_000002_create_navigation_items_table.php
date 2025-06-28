<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('navigation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('navigation_menu_id')->constrained()->onDelete('cascade');
            $table->unsignedBigInteger('parent_id')->nullable(); // Added for parent-child relationship
            $table->string('label');
            $table->string('slug');
            $table->string('url')->nullable();
            $table->integer('order')->default(0);
            $table->string('target')->nullable(); // _blank, _self, etc.
            $table->boolean('is_external')->default(false);
            $table->unsignedBigInteger('item_id')->nullable();
            $table->string('item_type')->nullable(); // 'page', 'post', 'category', 'custom'
            $table->string('custom_classes')->nullable();
            $table->string('custom__id')->nullable();
            $table->timestamps();

            // Foreign key constraint for parent_id
            $table->foreign('parent_id')->references('id')->on('navigation_items')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('navigation_items');
    }
};
