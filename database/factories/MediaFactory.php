<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Media>
 */
class MediaFactory extends Factory
{
    /**
     * The name of the factory's corresponding model.
     *
     * @var string
     */
    protected $model = Media::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = $this->faker->words(2, true);
        $extension = $this->faker->randomElement(['jpg', 'png', 'gif', 'mp4', 'pdf']);
        $fileName = Str::slug($name) . '_' . time() . '_' . uniqid() . '.' . $extension;
        
        $mimeTypes = [
            'jpg' => 'image/jpeg',
            'png' => 'image/png',
            'gif' => 'image/gif',
            'mp4' => 'video/mp4',
            'pdf' => 'application/pdf',
        ];

        return [
            'uuid' => Str::uuid(),
            'name' => $name,
            'file_name' => $fileName,
            'original_name' => $name . '.' . $extension,
            'path' => 'media/' . $fileName,
            'mime_type' => $mimeTypes[$extension] ?? 'application/octet-stream',
            'extension' => $extension,
            'size' => $this->faker->numberBetween(1024, 10485760), // 1KB to 10MB
            'storage_disk' => 'public',
            'width' => $this->faker->numberBetween(100, 1920),
            'height' => $this->faker->numberBetween(100, 1080),
            'title' => $this->faker->sentence(),
            'alt' => $this->faker->sentence(),
            'caption' => $this->faker->paragraph(),
            'manipulations' => [],
            'custom_properties' => [],
            'generated_conversions' => [],
            'responsive_images' => [],
            'order_column' => $this->faker->numberBetween(1, 100),
        ];
    }

    /**
     * Indicate that the media is a video.
     */
    public function video(): static
    {
        return $this->state(fn (array $attributes) => [
            'mime_type' => 'video/mp4',
            'extension' => 'mp4',
            'file_name' => Str::slug($attributes['name']) . '_' . time() . '_' . uniqid() . '.mp4',
            'path' => 'media/' . Str::slug($attributes['name']) . '_' . time() . '_' . uniqid() . '.mp4',
        ]);
    }

    /**
     * Indicate that the media is an image.
     */
    public function image(): static
    {
        return $this->state(fn (array $attributes) => [
            'mime_type' => 'image/jpeg',
            'extension' => 'jpg',
            'file_name' => Str::slug($attributes['name']) . '_' . time() . '_' . uniqid() . '.jpg',
            'path' => 'media/' . Str::slug($attributes['name']) . '_' . time() . '_' . uniqid() . '.jpg',
        ]);
    }

    /**
     * Indicate that the media has a preview.
     */
    public function withPreview(): static
    {
        return $this->state(fn (array $attributes) => [
            'preview_path' => 'media/previews/preview_' . $this->faker->numberBetween(1, 1000) . '_' . time() . '.jpg',
        ]);
    }
}
