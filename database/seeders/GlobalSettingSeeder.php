<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\GlobalSetting;
use Illuminate\Support\Facades\DB; // Import DB facade

class GlobalSettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run(): void
    {
        // Ensure the table is empty before seeding to avoid duplicate key errors if run multiple times
        // Alternatively, use updateOrCreate within setSetting if you prefer that behavior for re-running seeds.
        // The current GlobalSetting::setSetting uses updateOrCreate, so truncate might be redundant if you always want to upsert.
        // However, for a clean seed, truncate is fine.
        DB::table((new GlobalSetting)->getTable())->truncate(); // Get table name dynamically

        // Storage settings
        GlobalSetting::setSetting('default_storage_disk', 'public');
        
        // Site appearance settings
        GlobalSetting::setSetting('site_name', 'Next Gen CMS');
        GlobalSetting::setSetting('site_description', 'A Next Gen CMS');
        GlobalSetting::setSetting('site_logo', '');
        GlobalSetting::setSetting('site_favicon', '');
        GlobalSetting::setSetting('primary_color', '#3B82F6');
        GlobalSetting::setSetting('secondary_color', '#6B7280');
        GlobalSetting::setSetting('accent_color', '#10B981');
        GlobalSetting::setSetting('dark_mode_enabled', 'true');
        GlobalSetting::setSetting('auto_dark_mode', 'true');
        
        // SEO settings
        GlobalSetting::setSetting('default_meta_title', 'Next Gen CMS - A Next Gen CMS');
        GlobalSetting::setSetting('default_meta_description', 'A modern content management system with advanced features');
        GlobalSetting::setSetting('default_meta_keywords', 'cms, content management, website builder');
        GlobalSetting::setSetting('google_analytics_id', '');
        GlobalSetting::setSetting('facebook_pixel_id', '');
        
        // Social media settings
        GlobalSetting::setSetting('facebook_url', '');
        GlobalSetting::setSetting('twitter_url', '');
        GlobalSetting::setSetting('instagram_url', '');
        GlobalSetting::setSetting('linkedin_url', '');
        GlobalSetting::setSetting('youtube_url', '');
        
        // Contact settings
        GlobalSetting::setSetting('contact_email', '');
        GlobalSetting::setSetting('contact_phone', '');
        GlobalSetting::setSetting('contact_address', '');
        
        // URL structure settings
        GlobalSetting::setSetting('blog_url_pattern', '/blog');
        GlobalSetting::setSetting('page_url_structure', '/{slug}');
        GlobalSetting::setSetting('post_url_structure', '/blog/{slug}');
        
        // Font settings
        GlobalSetting::setSetting('default_font_family', 'Arial, sans-serif');
        GlobalSetting::setSetting('body_font_family', 'Arial, sans-serif');
        GlobalSetting::setSetting('heading_font_family', 'Arial, sans-serif');
        GlobalSetting::setSetting('load_custom_fonts', 'true');
        GlobalSetting::setSetting('font_display_strategy', 'swap');
        
        // Add more default settings as needed
        // Example: GlobalSetting::setSetting('admin_email', 'admin@example.com');
        // Example: GlobalSetting::setSetting('maintenance_mode', 'false');
    }
}
