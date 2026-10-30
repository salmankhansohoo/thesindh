<?php

namespace App\Jobs;

use App\Models\Font;
use App\Services\FontConversionService;
use App\Enums\ConversionStatus;
use App\Enums\FontFormat;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Exception;

class ConvertFontJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $timeout = 300; // 5 minutes timeout
    public $tries = 3;

    protected Font $font;
    protected array $formats;
    protected ?int $userId;

    /**
     * Create a new job instance.
     */
    public function __construct(Font $font, ?array $formats = null, ?int $userId = null)
    {
        $this->font = $font;
        $this->formats = $formats ?: FontFormat::recommendedFormats();
        $this->userId = $userId;

        // Set the queue name based on priority
        $this->onQueue('font-conversion');
    }

    /**
     * Execute the job.
     */
    public function handle(FontConversionService $conversionService): void
    {
        try {
            Log::info("Starting font conversion job for font ID: {$this->font->id}");

            // Update font status to processing
            $this->font->update([
                'conversion_status' => ConversionStatus::PROCESSING->value,
                'conversion_started_at' => now(),
                'conversion_error' => null,
            ]);

            // Broadcast processing status
            $this->broadcastStatus(ConversionStatus::PROCESSING->value, 'Font conversion started...');

            // Get the full path to the font file
            $inputPath = $this->font->sourceFilePath();

            if (!$inputPath || !file_exists($inputPath)) {
                throw new Exception("Font file not found: {$inputPath}");
            }

            // Perform the conversion
            $convertedFiles = $conversionService->convertFont($inputPath, $this->formats);

            $errorSummary = collect($conversionService->getErrors())
                ->map(fn ($reason, $format) => strtoupper($format).': '.$reason)
                ->implode(' | ');

            if (empty($convertedFiles)) {
                throw new Exception($errorSummary ?: 'No files were converted.');
            }

            // Update font record with conversion data
            $this->font->update([
                'font_variants' => array_keys($convertedFiles),
                'converted_files' => $convertedFiles,
                'last_converted_at' => now(),
                'conversion_status' => ConversionStatus::COMPLETED->value,
                'conversion_completed_at' => now(),
                'conversion_error' => $errorSummary ?: null,
            ]);

            Log::info("Font conversion completed successfully for font ID: {$this->font->id}", [
                'converted_files' => array_keys($convertedFiles),
                'total_files' => count($convertedFiles)
            ]);

            // Broadcast success status
            $this->broadcastStatus(ConversionStatus::COMPLETED->value, 'Font conversion completed successfully!', $convertedFiles);

        } catch (Exception $e) {
            Log::error("Font conversion failed for font ID: {$this->font->id}", [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Update font record with error
            $this->font->update([
                'conversion_status' => ConversionStatus::FAILED->value,
                'conversion_error' => $e->getMessage(),
                'conversion_completed_at' => now(),
            ]);

            // Broadcast error status
            $this->broadcastStatus(ConversionStatus::FAILED->value, $e->getMessage());

            // Re-throw to trigger retry mechanism
            throw $e;
        }
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        Log::error("Font conversion job permanently failed for font ID: {$this->font->id}", [
            'error' => $exception->getMessage(),
            'attempts' => $this->attempts()
        ]);

        $this->font->update([
            'conversion_status' => ConversionStatus::FAILED->value,
            'conversion_error' => "Job failed after {$this->attempts()} attempts: " . $exception->getMessage(),
            'conversion_completed_at' => now(),
        ]);

        // Broadcast final failure status
        $this->broadcastStatus(ConversionStatus::FAILED->value, "Font conversion failed permanently after {$this->attempts()} attempts");
    }

    /**
     * Broadcast conversion status updates
     */
    protected function broadcastStatus(string $status, string $message, array $convertedFiles = []): void
    {
        // Using Laravel Broadcasting (you can implement WebSocket/Pusher here)
        // For now, we'll use cache to store the status for polling
        \Cache::put("font_conversion_status_{$this->font->id}", [
            'font_id' => $this->font->id,
            'status' => $status,
            'message' => $message,
            'converted_files' => $convertedFiles,
            'timestamp' => now()->toISOString(),
            'user_id' => $this->userId,
        ], now()->addMinutes(30));

        // Log the status for debugging
        Log::info("Font conversion status broadcast", [
            'font_id' => $this->font->id,
            'status' => $status,
            'message' => $message
        ]);
    }

    /**
     * Get the tags for the job.
     */
    public function tags(): array
    {
        return ['font-conversion', "font:{$this->font->id}", "user:{$this->userId}"];
    }
}
