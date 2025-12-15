<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('cms_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique()->comment('Unique identifier for the setting (e.g., site_name, site_logo, seo_meta_title)');
            $table->longText('value')->nullable()->comment('Value of the setting, can be string, JSON, serialized data, etc.');
            $table->string('type')->default('text')->comment('Type of the setting (e.g., text, textarea, image, json, boolean, number, color, url, email, file)');
            $table->string('group')->default('general')->comment('Group for organizing settings (e.g., general, seo, social, appearance, mail, advanced, api_keys)');
            $table->string('label')->nullable()->comment('Human-readable label for the setting');
            $table->text('description')->nullable()->comment('Brief description of what the setting does');
            $table->unsignedSmallInteger('sort_order')->default(0)->comment('Order of display within a group');
            $table->boolean('is_editable')->default(true)->comment('Whether the setting can be edited from the admin panel');
            $table->boolean('is_active')->default(true)->comment('Whether the setting is currently active/used');
            $table->boolean('autoload')->default(false)->comment('Whether to automatically load this setting on application start/request');
            $table->json('options')->nullable()->comment('Additional configuration for the setting, e.g., select choices, validation rules, input attributes, help text, placeholder');
            $table->timestamps();

            $table->index('autoload'); // Add index for autoload for faster querying
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('cms_settings');
    }
};
