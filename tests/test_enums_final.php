<?php

require_once 'vendor/autoload.php';

use App\Enums\FontFormat;
use App\Enums\ConversionStatus;

echo "Final Enum Implementation Test\n";
echo "=============================\n\n";

echo "FontFormat Enum Tests:\n";
echo "- All formats: " . implode(', ', FontFormat::allFormats()) . "\n";
echo "- Input formats: " . implode(', ', FontFormat::inputFormats()) . "\n";
echo "- Output formats: " . implode(', ', FontFormat::outputFormats()) . "\n";
echo "- Recommended formats: " . implode(', ', FontFormat::recommendedFormats()) . "\n";
echo "- TTF display name: " . FontFormat::TTF->displayName() . "\n";
echo "- WOFF is output format: " . (FontFormat::WOFF->isOutputFormat() ? 'Yes' : 'No') . "\n";
echo "- TTF is input format: " . (FontFormat::TTF->isInputFormat() ? 'Yes' : 'No') . "\n\n";

echo "ConversionStatus Enum Tests:\n";
echo "- All statuses: " . implode(', ', ConversionStatus::allStatuses()) . "\n";
echo "- Active statuses: " . implode(', ', ConversionStatus::activeStatuses()) . "\n";
echo "- Terminal statuses: " . implode(', ', ConversionStatus::terminalStatuses()) . "\n";
echo "- PROCESSING display name: " . ConversionStatus::PROCESSING->displayName() . "\n";
echo "- PROCESSING is active: " . (ConversionStatus::PROCESSING->isActive() ? 'Yes' : 'No') . "\n";
echo "- COMPLETED is terminal: " . (ConversionStatus::COMPLETED->isTerminal() ? 'Yes' : 'No') . "\n";
echo "- FAILED is failed: " . (ConversionStatus::FAILED->isFailed() ? 'Yes' : 'No') . "\n";
echo "- COMPLETED is successful: " . (ConversionStatus::COMPLETED->isSuccessful() ? 'Yes' : 'No') . "\n";
echo "- PROCESSING color class: " . ConversionStatus::PROCESSING->colorClass() . "\n";

echo "\nEnum implementation test completed successfully!\n";
