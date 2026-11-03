<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Access change log (roles plan §7): who changed which role's permissions or allocations, or which
 * person's roles and exceptions, from what to what.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('access_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('subject_type', 10); // role | user
            $table->unsignedBigInteger('subject_id');
            $table->string('change', 40);       // permissions | allocation | roles | exceptions
            $table->json('before')->nullable();
            $table->json('after')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['subject_type', 'subject_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('access_changes');
    }
};
