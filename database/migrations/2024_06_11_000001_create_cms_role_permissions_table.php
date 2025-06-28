<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('cms_role_permissions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cms_role_id');
            $table->unsignedBigInteger('permission_id');
            $table->timestamps();

            $table->foreign('cms_role_id')->references('id')->on('cms_roles')->onDelete('cascade');
            $table->foreign('permission_id')->references('id')->on('permissions')->onDelete('cascade');
            $table->unique(['cms_role_id', 'permission_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_role_permissions');
    }
};
