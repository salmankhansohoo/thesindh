<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('navigation_menus', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('type')->default('navigation');
            $table->boolean('default')->default(false);
            $table->string('description')->nullable();
            $table->string('icon')->nullable();
            $table->string('position')->default('header');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_custom')->default(false);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('navigation_menus');
    }
};
