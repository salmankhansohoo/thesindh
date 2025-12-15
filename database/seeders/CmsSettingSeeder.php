<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\CmsSetting;

class CmsSettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $settings = [
            // General Settings
            [
                'key' => 'site_name',
                'value' => 'Next Gen CMS',
                'type' => 'text',
                'group' => 'general',
                'label' => 'Site Name',
                'description' => 'The name of the website, displayed in the title bar and elsewhere.',
                'sort_order' => 10,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'site_tagline',
                'value' => 'A voice for Sindh',
                'type' => 'text',
                'group' => 'general',
                'label' => 'Site Tagline',
                'description' => 'A short tagline or slogan for the website.',
                'sort_order' => 20,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'admin_email',
                'value' => 'admin@example.com',
                'type' => 'email',
                'group' => 'general',
                'label' => 'Administrator Email',
                'description' => 'The primary email address for site administration.',
                'sort_order' => 30,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => false,
                'options' => null,
            ],
            [
                'key' => 'default_timezone',
                'value' => 'UTC',
                'type' => 'text', // Could be a select with options
                'group' => 'general',
                'label' => 'Default Timezone',
                'description' => 'Set the default timezone for the application.',
                'sort_order' => 40,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => json_encode(['type' => 'select', 'source' => 'timezones']), // Example for frontend
            ],

            // Appearance Settings
            [
                'key' => 'site_logo_light',
                'value' => '/assets/images/logo_light.png',
                'type' => 'image', // Special type for image uploads
                'group' => 'appearance',
                'label' => 'Site Logo (Light Mode)',
                'description' => 'The main logo for the website for light backgrounds.',
                'sort_order' => 10,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'site_logo_dark',
                'value' => '/assets/images/logo_dark.png',
                'type' => 'image',
                'group' => 'appearance',
                'label' => 'Site Logo (Dark Mode)',
                'description' => 'The main logo for the website for dark backgrounds.',
                'sort_order' => 20,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'site_favicon',
                'value' => '/assets/images/favicon.ico',
                'type' => 'image',
                'group' => 'appearance',
                'label' => 'Site Favicon',
                'description' => 'The icon displayed in browser tabs.',
                'sort_order' => 30,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'primary_color',
                'value' => '#007bff',
                'type' => 'color', // Special type for color picker
                'group' => 'appearance',
                'label' => 'Primary Color',
                'description' => 'Main theme color for the website.',
                'sort_order' => 40,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'footer_text',
                'value' => '© ' . date('Y') . ' Next Gen CMS. All rights reserved.',
                'type' => 'textarea',
                'group' => 'appearance',
                'label' => 'Footer Text',
                'description' => 'Text content displayed in the site footer.',
                'sort_order' => 50,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],

            // SEO Settings
            [
                'key' => 'seo_meta_title',
                'value' => 'Next Gen CMS - A Voice for Sindh',
                'type' => 'text',
                'group' => 'seo',
                'label' => 'Default Meta Title',
                'description' => 'Default title for SEO purposes.',
                'sort_order' => 10,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'seo_meta_description',
                'value' => 'Stay updated with the latest news and articles from Next Gen CMS.',
                'type' => 'textarea',
                'group' => 'seo',
                'label' => 'Default Meta Description',
                'description' => 'Default meta description for search engines.',
                'sort_order' => 20,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => null,
            ],
            [
                'key' => 'seo_meta_keywords',
                'value' => 'sindh, news, articles, culture, politics',
                'type' => 'text',
                'group' => 'seo',
                'label' => 'Default Meta Keywords',
                'description' => 'Default comma-separated keywords for SEO.',
                'sort_order' => 30,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => false,
                'options' => null,
            ],

            // Social Media Settings
            [
                'key' => 'social_facebook_url',
                'value' => 'https://facebook.com/jeaysindh',
                'type' => 'url',
                'group' => 'social',
                'label' => 'Facebook Page URL',
                'description' => 'Link to your Facebook page.',
                'sort_order' => 10,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => false,
                'options' => null,
            ],
            [
                'key' => 'social_twitter_handle',
                'value' => '@jeaysindh',
                'type' => 'text',
                'group' => 'social',
                'label' => 'Twitter Handle',
                'description' => 'Your official Twitter handle (e.g., @username).',
                'sort_order' => 20,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => false,
                'options' => null,
            ],
            [
                'key' => 'social_instagram_url',
                'value' => 'https://instagram.com/jeaysindh',
                'type' => 'url',
                'group' => 'social',
                'label' => 'Instagram Profile URL',
                'description' => 'Link to your Instagram profile.',
                'sort_order' => 30,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => false,
                'options' => null,
            ],

            // Maintenance Mode
            [
                'key' => 'maintenance_mode',
                'value' => '0', // '0' for false, '1' for true
                'type' => 'boolean',
                'group' => 'advanced',
                'label' => 'Maintenance Mode',
                'description' => 'Enable or disable site maintenance mode.',
                'sort_order' => 10,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => true,
                'options' => json_encode(['true_value' => '1', 'false_value' => '0']),
            ],
            [
                'key' => 'maintenance_mode_message',
                'value' => 'Our site is currently undergoing scheduled maintenance. Please check back soon.',
                'type' => 'textarea',
                'group' => 'advanced',
                'label' => 'Maintenance Mode Message',
                'description' => 'Message to display when maintenance mode is active.',
                'sort_order' => 20,
                'is_editable' => true,
                'is_active' => true,
                'autoload' => false, // Only needed when maintenance mode is active
                'options' => null,
            ],
        ];

        foreach ($settings as $setting) {
            CmsSetting::updateOrCreate(
                ['key' => $setting['key']], // Attributes to find by
                $setting // Attributes to update or create with
            );
        }
    }
}
