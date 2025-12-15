<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use App\Models\Media;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Check if we have the columns we need to populate
        if (Schema::hasColumn('media', 'model_type') && 
            Schema::hasColumn('media', 'model_id') && 
            Schema::hasColumn('media', 'file_name') &&
            Schema::hasColumn('media', 'collection_name')) {
            
            // Fetch all media records that don't have populated model_type
            $records = DB::table('media')
                ->whereNull('model_type')
                ->get();
            
            foreach ($records as $record) {
                $updates = [
                    'model_type' => 'App\\Models\\User', // Default association to User model
                    'model_id' => $record->user_id ?? 1,  // Associate with user_id if available, else admin
                    'collection_name' => $record->collection ?? 'default', // Use existing collection or default
                    'file_name' => pathinfo($record->path, PATHINFO_BASENAME), // Extract filename from path
                    'manipulations' => '{}',
                    'custom_properties' => '{}',
                    'generated_conversions' => '{}',
                    'responsive_images' => '{}',
                    'order_column' => 1
                ];
                
                DB::table('media')
                    ->where('id', $record->id)
                    ->update($updates);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // No need to reverse data migration
    }
};
