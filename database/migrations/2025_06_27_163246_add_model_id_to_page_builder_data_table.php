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
        Schema::table('page_builder_data', function (Blueprint $table) {
            $table->string('model_type')->nullable()->after('id')->comment('Polymorphic model type');
            $table->unsignedBigInteger('model_id')->nullable()->after('model_type')->comment('Polymorphic model relation');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('page_builder_data', function (Blueprint $table) {
            $table->dropColumn(['model_id', 'model_type']);
        });
    }
};
