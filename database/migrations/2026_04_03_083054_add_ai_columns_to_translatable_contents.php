<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('translatable_contents', function (Blueprint $table) {
            $table->boolean('is_ai_translated')->default(false)->after('field_value');
            $table->string('ai_provider', 50)->nullable()->after('is_ai_translated');
            $table->string('ai_model', 100)->nullable()->after('ai_provider');
        });
    }

    public function down(): void
    {
        Schema::table('translatable_contents', function (Blueprint $table) {
            $table->dropColumn(['is_ai_translated', 'ai_provider', 'ai_model']);
        });
    }
};
