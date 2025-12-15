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
        Schema::create('content_type_fields', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('content_type_id');
            $table->string('name'); // Field name: "title", "description"
            $table->string('api_id'); // API identifier: "title", "description"
            $table->string('type'); // Field type: text, number, richtext, date, media, relation, boolean, json
            $table->json('options')->nullable(); // Field-specific options (required, default, validation, etc.)
            $table->json('validations')->nullable(); // Validation rules
            $table->integer('order')->default(0); // Field order in forms
            $table->boolean('is_required')->default(false);
            $table->boolean('is_unique')->default(false);
            $table->boolean('is_translatable')->default(false);
            $table->timestamps();

            $table->foreign('content_type_id')->references('id')->on('content_types')->onDelete('cascade');
            
            $table->index(['content_type_id', 'order']);
            $table->unique(['content_type_id', 'api_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_type_fields');
    }
};
