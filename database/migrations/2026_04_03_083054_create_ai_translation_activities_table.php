<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_translation_activities', function (Blueprint $table) {
            $table->id();
            $table->string('provider')->index();           // gemini, openai, etc.
            $table->string('ai_model')->nullable();        // model identifier
            $table->string('source_language', 10);         // e.g. en
            $table->string('target_language', 10)->index();// e.g. sd
            $table->string('model_type')->nullable();      // App\Models\Category
            $table->unsignedBigInteger('model_id')->nullable();
            $table->string('field_name')->nullable();      // name, title, etc.
            $table->text('original_text')->nullable();
            $table->text('translated_text')->nullable();
            $table->string('status', 20)->default('pending')->index(); // pending|processing|completed|failed
            $table->text('error_message')->nullable();
            $table->foreignId('triggered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['model_type', 'model_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_translation_activities');
    }
};
