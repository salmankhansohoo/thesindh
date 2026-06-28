<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('content_type')->nullable()->after('meta_data')->index();
        });

        Schema::table('tags', function (Blueprint $table) {
            $table->string('content_type')->nullable()->after('meta_data')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn('content_type');
        });

        Schema::table('tags', function (Blueprint $table) {
            $table->dropColumn('content_type');
        });
    }
};
