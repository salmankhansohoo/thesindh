<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RequiredPagesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $pages = [
            [
                'title' => 'About Us',
                'slug' => 'about-us',
                'description' => '<h1>About The Sindh</h1><p>The Sindh is a leading news and cultural platform dedicated to providing the latest updates, historical insights, and cultural heritage of the Sindh province.</p>',
            ],
            [
                'title' => 'Contact Us',
                'slug' => 'contact-us',
                'description' => '<h1>Contact Us</h1><p>Get in touch with us for inquiries, news tips, or advertising opportunities.</p><p>Email: contact@thesindh.com</p>',
            ],
            [
                'title' => 'Privacy Policy',
                'slug' => 'privacy-policy',
                'description' => '<h1>Privacy Policy</h1><p>Your privacy is important to us. This policy explains how we collect and use your data.</p>',
            ],
            [
                'title' => 'Terms of Service',
                'slug' => 'terms-of-service',
                'description' => '<h1>Terms of Service</h1><p>By using our website, you agree to these terms.</p>',
            ],
            [
                'title' => 'Editorial Policy',
                'slug' => 'editorial-policy',
                'description' => '<h1>Editorial Policy</h1><p>Our commitment to journalistic integrity and accuracy.</p>',
            ],
            [
                'title' => 'Advertise With Us',
                'slug' => 'advertise-with-us',
                'description' => '<h1>Advertise With Us</h1><p>Reach a wide audience in Sindh and the diaspora.</p>',
            ],
        ];

        foreach ($pages as $page) {
            DB::table('content_page')->updateOrInsert(
                ['slug' => $page['slug']],
                array_merge($page, [
                    'status' => 'published',
                    'published_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }
}
