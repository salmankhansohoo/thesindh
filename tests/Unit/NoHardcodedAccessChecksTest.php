<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * Milestone 2.6.3 (roles plan §10): access is decided by permissions and role slugs, never by a
 * user's id, a role's display name or a LIKE match on it. Names change (Editor became Managing
 * Editor) and ids differ between sites, so such checks silently grant or deny the wrong people.
 * Runs with the PHP tests in CI.
 */
class NoHardcodedAccessChecksTest extends TestCase
{
    private const PATTERNS = [
        'user id 1 treated as special' => '/(\.|->)id\s*[!=]==?\s*1\b|getKey\(\)\s*[!=]==?\s*1\b|whereKey\(1\)/',
        'role display name compared' => "/(role|roles)\\??\\.name[^;\\n]{0,40}(admin|editor|author)|->name\\s*[!=]==?\\s*'(Super Admin|Admin|Managing Editor|Editor|Author|Contributor)'|contains\\('name',\\s*'|where\\('name',\\s*'(Super Admin|Admin|Editor)'|toLowerCase\\(\\)\\s*===\\s*'(super ?admin|admin|editor)'/i",
        'LIKE match on a role' => "/like['\"]?\\s*,\\s*['\"]%?(super|admin|editor)/i",
    ];

    public function test_no_access_check_uses_an_id_a_role_name_or_like(): void
    {
        $root = dirname(__DIR__, 2);
        $found = [];

        foreach (['app' => '/\.php$/', 'routes' => '/\.php$/', 'resources/js' => '/\.(tsx?|jsx?)$/'] as $dir => $extensions) {
            $files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator("{$root}/{$dir}", RecursiveDirectoryIterator::SKIP_DOTS));
            foreach ($files as $file) {
                if (! preg_match($extensions, $file->getFilename())) {
                    continue;
                }
                foreach (file($file->getPathname()) as $number => $line) {
                    foreach (self::PATTERNS as $label => $pattern) {
                        if (preg_match($pattern, $line)) {
                            $found[] = sprintf('%s:%d (%s) %s', substr($file->getPathname(), strlen($root) + 1), $number + 1, $label, trim($line));
                        }
                    }
                }
            }
        }

        $this->assertSame([], $found, "Check permissions or role slugs instead:\n".implode("\n", $found));
    }
}
