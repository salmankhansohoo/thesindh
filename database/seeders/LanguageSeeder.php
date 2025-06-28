<?php

namespace Database\Seeders;

use App\Models\Language;
use Illuminate\Database\Seeder;

class LanguageSeeder extends Seeder
{
    /**
     * Run the database seeder.
     */
    public function run(): void
    {
        $languages = [
            [
                'name' => 'English',
                'native_name' => 'English',
                'code' => 'en',
                'locale' => 'en_US',
                'flag_emoji' => '🇺🇸',
                'is_rtl' => false,
                'is_active' => true,
                'is_default' => true,
                'sort_order' => 1,
                'meta' => [
                    'date_format' => 'M d, Y',
                    'time_format' => 'h:i A',
                    'currency' => 'USD',
                    'currency_symbol' => '$',
                ],
            ],
            [
                'name' => 'Sindhi',
                'native_name' => 'سنڌي',
                'code' => 'sd',
                'locale' => 'sd_PK',
                'flag_emoji' => '🇵🇰',
                'is_rtl' => true,
                'is_active' => true,
                'is_default' => false,
                'sort_order' => 2,
                'meta' => [
                    'date_format' => 'd/m/Y',
                    'time_format' => 'H:i',
                    'currency' => 'PKR',
                    'currency_symbol' => '₨',
                ],
            ],
            [
                'name' => 'Urdu',
                'native_name' => 'اردو',
                'code' => 'ur',
                'locale' => 'ur_PK',
                'flag_emoji' => '🇵🇰',
                'is_rtl' => true,
                'is_active' => true,
                'is_default' => false,
                'sort_order' => 3,
                'meta' => [
                    'date_format' => 'd/m/Y',
                    'time_format' => 'H:i',
                    'currency' => 'PKR',
                    'currency_symbol' => '₨',
                ],
            ],
            [
                'name' => 'Arabic',
                'native_name' => 'العربية',
                'code' => 'ar',
                'locale' => 'ar_SA',
                'flag_emoji' => '🇸🇦',
                'is_rtl' => true,
                'is_active' => false,
                'is_default' => false,
                'sort_order' => 4,
                'meta' => [
                    'date_format' => 'd/m/Y',
                    'time_format' => 'H:i',
                    'currency' => 'SAR',
                    'currency_symbol' => '﷼',
                ],
            ],
            [
                'name' => 'Hindi',
                'native_name' => 'हिन्दी',
                'code' => 'hi',
                'locale' => 'hi_IN',
                'flag_emoji' => '🇮🇳',
                'is_rtl' => false,
                'is_active' => false,
                'is_default' => false,
                'sort_order' => 5,
                'meta' => [
                    'date_format' => 'd/m/Y',
                    'time_format' => 'H:i',
                    'currency' => 'INR',
                    'currency_symbol' => '₹',
                ],
            ],
        ];

        foreach ($languages as $languageData) {
            Language::updateOrCreate(
                ['code' => $languageData['code']],
                $languageData
            );
        }

        $this->command->info('Languages seeded successfully!');
    }
}
