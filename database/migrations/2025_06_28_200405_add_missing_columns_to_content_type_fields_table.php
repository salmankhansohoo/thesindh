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
        Schema::table('content_type_fields', function (Blueprint $table) {
            $table->string('label')->after('type')->nullable(); // Display label for the field
            $table->string('validation')->after('label')->nullable(); // Validation rules as string
            $table->string('placeholder')->after('validation')->nullable(); // Placeholder text
            $table->text('default')->after('placeholder')->nullable(); // Default value
            $table->text('help_text')->after('default')->nullable(); // Help text for the field
            $table->boolean('is_visible')->after('is_translatable')->default(true); // Whether field is visible
            $table->boolean('is_searchable')->after('is_visible')->default(false); // Whether field is searchable
            $table->boolean('is_filterable')->after('is_searchable')->default(false); // Whether field is filterable
            $table->boolean('multiple')->after('is_filterable')->default(false); // Whether field supports multiple values
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('content_type_fields', function (Blueprint $table) {
            $table->dropColumn([
                'label',
                'validation',
                'placeholder',
                'default',
                'help_text',
                'is_visible',
                'is_searchable',
                'is_filterable',
                'multiple'
            ]);
        });
    }
};
