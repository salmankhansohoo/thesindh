<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Replace the four free-text font columns on languages with three font references:
 *
 *   body_font_id     – running text (required role; falls back to the script default)
 *   heading_font_id  – h1–h6 (falls back to body)
 *   ui_font_id       – links, buttons, navigation (falls back to body)
 *
 * Referencing fonts by id means renaming a font in the library can no longer
 * silently break a language, and deleting one simply falls back to the default.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('languages', function (Blueprint $table) {
            $table->foreignId('body_font_id')->nullable()->after('is_rtl')->constrained('fonts')->nullOnDelete();
            $table->foreignId('heading_font_id')->nullable()->after('body_font_id')->constrained('fonts')->nullOnDelete();
            $table->foreignId('ui_font_id')->nullable()->after('heading_font_id')->constrained('fonts')->nullOnDelete();
        });

        $fontIds = DB::table('fonts')->pluck('id', 'family_name');
        $idFor = fn (?string $family) => $family ? ($fontIds[$family] ?? null) : null;

        foreach (DB::table('languages')->get() as $language) {
            DB::table('languages')->where('id', $language->id)->update([
                // "General" and "Body" were near-duplicates; body wins, general fills the gap.
                'body_font_id' => $idFor($language->frontend_body_font_family ?: $language->frontend_font_family),
                'heading_font_id' => $idFor($language->frontend_heading_font_family),
                'ui_font_id' => $idFor($language->frontend_links_font_family),
            ]);
        }

        Schema::table('languages', function (Blueprint $table) {
            $table->dropColumn([
                'frontend_font_family',
                'frontend_body_font_family',
                'frontend_heading_font_family',
                'frontend_links_font_family',
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('languages', function (Blueprint $table) {
            $table->string('frontend_font_family')->nullable();
            $table->string('frontend_body_font_family')->nullable();
            $table->string('frontend_heading_font_family')->nullable();
            $table->string('frontend_links_font_family')->nullable();
        });

        $families = DB::table('fonts')->pluck('family_name', 'id');
        $familyFor = fn (?int $id) => $id ? ($families[$id] ?? null) : null;

        foreach (DB::table('languages')->get() as $language) {
            DB::table('languages')->where('id', $language->id)->update([
                'frontend_font_family' => $familyFor($language->body_font_id),
                'frontend_body_font_family' => $familyFor($language->body_font_id),
                'frontend_heading_font_family' => $familyFor($language->heading_font_id),
                'frontend_links_font_family' => $familyFor($language->ui_font_id),
            ]);
        }

        Schema::table('languages', function (Blueprint $table) {
            $table->dropConstrainedForeignId('ui_font_id');
            $table->dropConstrainedForeignId('heading_font_id');
            $table->dropConstrainedForeignId('body_font_id');
        });
    }
};
