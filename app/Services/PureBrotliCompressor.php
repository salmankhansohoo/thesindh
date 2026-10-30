<?php

namespace App\Services;

/**
 * Brotli (RFC 7932) compressor in plain PHP, used for WOFF2 when the brotli extension is
 * missing. It emits LZ77 matches with one set of Huffman codes per meta-block and skips
 * Brotli's advanced features (context modeling, block splitting, static dictionary), so the
 * output is somewhat larger than real Brotli but decodes with any compliant decoder.
 */
class PureBrotliCompressor
{
    private const WINDOW_BITS = 22;

    private const META_BLOCK_SIZE = 1 << 20;

    private const MIN_MATCH = 4;

    private const MAX_CHAIN = 32;

    private const NICE_MATCH = 128;

    private const INSERT_BASE = [0, 1, 2, 3, 4, 5, 6, 8, 10, 14, 18, 26, 34, 50, 66, 98, 130, 194, 322, 578, 1090, 2114, 6210, 22594];

    private const INSERT_EXTRA = [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 12, 14, 24];

    private const COPY_BASE = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 18, 22, 30, 38, 54, 70, 102, 134, 198, 326, 582, 1094, 2118];

    private const COPY_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 24];

    /** Insert-and-copy symbol block offsets, indexed by [insert code >> 3][copy code >> 3] (section 5). */
    private const COMMAND_OFFSET = [[128, 192, 384], [256, 320, 512], [448, 576, 640]];

    /** Order in which code-length code lengths are stored (section 3.5). */
    private const CODE_LENGTH_ORDER = [1, 2, 3, 4, 0, 5, 17, 6, 16, 7, 8, 9, 10, 11, 12, 13, 14, 15];

    /** Fixed prefix code for code-length code lengths 0..5, as [bit count, value written LSB first]. */
    private const CODE_LENGTH_CODE = [[2, 0], [4, 7], [3, 3], [2, 2], [2, 1], [4, 15]];

    private string $out = '';

    private int $bitBuffer = 0;

    private int $bitCount = 0;

    public function compress(string $data): string
    {
        $this->out = '';
        $this->bitBuffer = 0;
        $this->bitCount = 0;

        // Stream header: a set bit, then WBITS - 17 in three bits.
        $this->writeBits(1, 1);
        $this->writeBits(3, self::WINDOW_BITS - 17);

        $length = strlen($data);
        $maxDistance = (1 << self::WINDOW_BITS) - 16;
        $head = [];
        $prev = [];
        $lastDistance = 4;

        for ($start = 0; $start < $length; $start += self::META_BLOCK_SIZE) {
            $end = min($length, $start + self::META_BLOCK_SIZE);
            $commands = $this->findCommands($data, $start, $end, $head, $prev, $maxDistance);
            $lastDistance = $this->writeMetaBlock($data, $start, $end, $commands, $lastDistance);
        }

        // Closing meta-block: ISLAST and ISLASTEMPTY.
        $this->writeBits(1, 1);
        $this->writeBits(1, 1);
        if ($this->bitCount > 0) {
            $this->out .= chr($this->bitBuffer & 0xFF);
        }

        return $this->out;
    }

    /**
     * Greedy LZ77 over [start, end) with hash chains that may reach back into earlier
     * meta-blocks. Returns commands as [literal start, insert length, copy length, distance];
     * a trailing literal-only command has copy length 0.
     */
    private function findCommands(string $data, int $start, int $end, array &$head, array &$prev, int $maxDistance): array
    {
        $commands = [];
        $literalStart = $start;
        $i = $start;
        $limit = $end - self::MIN_MATCH;

        while ($i <= $limit) {
            $key = substr($data, $i, self::MIN_MATCH);
            [$bestLength, $bestDistance] = $this->longestMatch($data, $i, $end, $head[$key] ?? -1, $prev, $maxDistance);
            $prev[$i] = $head[$key] ?? -1;
            $head[$key] = $i;

            // Lazy matching: emit a literal instead when the next position has a longer match.
            if ($bestLength >= self::MIN_MATCH && $bestLength < self::NICE_MATCH && $i + 1 <= $limit) {
                $nextKey = substr($data, $i + 1, self::MIN_MATCH);
                [$nextLength] = $this->longestMatch($data, $i + 1, $end, $head[$nextKey] ?? -1, $prev, $maxDistance);
                if ($nextLength > $bestLength + 1) {
                    $i++;

                    continue;
                }
            }

            if ($bestLength < self::MIN_MATCH) {
                $i++;

                continue;
            }

            $commands[] = [$literalStart, $i - $literalStart, $bestLength, $bestDistance];
            $matchEnd = $i + $bestLength;
            for ($i++, $stop = min($matchEnd, $limit + 1); $i < $stop; $i++) {
                $k = substr($data, $i, self::MIN_MATCH);
                $prev[$i] = $head[$k] ?? -1;
                $head[$k] = $i;
            }
            $i = $literalStart = $matchEnd;
        }

        if ($literalStart < $end) {
            $commands[] = [$literalStart, $end - $literalStart, 0, 0];
        }

        return $commands;
    }

    /**
     * Longest earlier match for position $i, following the hash chain from $candidate.
     */
    private function longestMatch(string $data, int $i, int $end, int $candidate, array &$prev, int $maxDistance): array
    {
        $maxLength = $end - $i;
        $bestLength = 0;
        $bestDistance = 0;
        $chain = self::MAX_CHAIN;

        while ($candidate >= 0 && $chain-- > 0 && $i - $candidate <= $maxDistance) {
            // Chained positions share the 4-byte key, so only bytes past it need comparing.
            if ($data[$candidate + $bestLength] === $data[$i + $bestLength]) {
                $len = self::MIN_MATCH;
                while ($len < $maxLength && $data[$candidate + $len] === $data[$i + $len]) {
                    $len++;
                }
                if ($len > $bestLength) {
                    $bestLength = $len;
                    $bestDistance = $i - $candidate;
                    if ($len >= self::NICE_MATCH || $len >= $maxLength) {
                        break;
                    }
                }
            }
            $candidate = $prev[$candidate] ?? -1;
        }

        return [$bestLength, $bestDistance];
    }

    private function writeMetaBlock(string $data, int $start, int $end, array $commands, int $lastDistance): int
    {
        // Pass 1: turn commands into symbols and collect histograms.
        $literalHistogram = [];
        $commandHistogram = [];
        $distanceHistogram = [];
        $encoded = [];

        foreach ($commands as [$literalStart, $insert, $copy, $distance]) {
            $insertCode = $this->lengthCode(self::INSERT_BASE, $insert);
            $copyCode = $copy > 0 ? $this->lengthCode(self::COPY_BASE, $copy) : 0;
            $symbol = self::COMMAND_OFFSET[$insertCode >> 3][$copyCode >> 3] | (($insertCode & 7) << 3) | ($copyCode & 7);
            $commandHistogram[$symbol] = ($commandHistogram[$symbol] ?? 0) + 1;

            if ($insert > 0) {
                foreach (count_chars(substr($data, $literalStart, $insert), 1) as $byte => $count) {
                    $literalHistogram[$byte] = ($literalHistogram[$byte] ?? 0) + $count;
                }
            }

            $distanceSymbol = null;
            if ($copy > 0) {
                if ($distance === $lastDistance) {
                    $distanceSymbol = [0, 0, 0];
                } else {
                    $distanceSymbol = $this->distanceCode($distance);
                    $lastDistance = $distance;
                }
                $distanceHistogram[$distanceSymbol[0]] = ($distanceHistogram[$distanceSymbol[0]] ?? 0) + 1;
            }

            $encoded[] = [
                $symbol,
                $insertCode, $insert - self::INSERT_BASE[$insertCode],
                $copyCode, $copy > 0 ? $copy - self::COPY_BASE[$copyCode] : 0,
                $literalStart, $insert,
                $distanceSymbol,
            ];
        }

        // Meta-block header: not last, MLEN, compressed, one block type per category,
        // NPOSTFIX = NDIRECT = 0, literal context mode LSB6, one literal and one distance tree.
        $this->writeBits(1, 0);
        $mlenMinusOne = $end - $start - 1;
        $nibbles = $mlenMinusOne < (1 << 16) ? 4 : ($mlenMinusOne < (1 << 20) ? 5 : 6);
        $this->writeBits(2, $nibbles - 4);
        $this->writeBits($nibbles * 4, $mlenMinusOne);
        $this->writeBits(1, 0);
        $this->writeBits(3, 0);
        $this->writeBits(6, 0);
        $this->writeBits(2, 0);
        $this->writeBits(2, 0);

        $literalCodes = $this->storePrefixCode($literalHistogram, 8);
        $commandCodes = $this->storePrefixCode($commandHistogram, 10);
        $distanceCodes = $this->storePrefixCode($distanceHistogram, 6);

        // Pass 2: write the commands.
        foreach ($encoded as [$symbol, $insertCode, $insertExtra, $copyCode, $copyExtra, $literalStart, $insert, $distanceSymbol]) {
            $this->writeBits($commandCodes[$symbol][0], $commandCodes[$symbol][1]);
            $this->writeBits(self::INSERT_EXTRA[$insertCode], $insertExtra);
            $this->writeBits(self::COPY_EXTRA[$copyCode], $copyExtra);

            for ($p = $literalStart, $stop = $literalStart + $insert; $p < $stop; $p++) {
                [$bits, $code] = $literalCodes[ord($data[$p])];
                $this->writeBits($bits, $code);
            }

            if ($distanceSymbol !== null) {
                [$code, $extraBits, $extra] = $distanceSymbol;
                $this->writeBits($distanceCodes[$code][0], $distanceCodes[$code][1]);
                $this->writeBits($extraBits, $extra);
            }
        }

        return $lastDistance;
    }

    private function lengthCode(array $bases, int $length): int
    {
        for ($code = count($bases) - 1; $bases[$code] > $length; $code--);

        return $code;
    }

    /**
     * Distance code, extra bit count and extra bits for NPOSTFIX = 0, NDIRECT = 0 (section 4).
     */
    private function distanceCode(int $distance): array
    {
        $x = $distance + 3;
        $extraBits = strlen(decbin($x)) - 2;
        $prefix = ($x >> $extraBits) & 1;

        return [16 + 2 * ($extraBits - 1) + $prefix, $extraBits, $x & ((1 << $extraBits) - 1)];
    }

    /**
     * Write a prefix code for the histogram and return symbol => [bit count, bits to write].
     */
    private function storePrefixCode(array $histogram, int $alphabetBits): array
    {
        if (count($histogram) <= 4) {
            return $this->storeSimplePrefixCode($histogram, $alphabetBits);
        }

        $lengths = $this->huffmanLengths($histogram, 15);
        $maxSymbol = max(array_keys($lengths));

        // Symbol code lengths are stored literally (no 16/17 run-length codes).
        $sequence = [];
        $lengthHistogram = [];
        for ($symbol = 0; $symbol <= $maxSymbol; $symbol++) {
            $length = $lengths[$symbol] ?? 0;
            $sequence[] = $length;
            $lengthHistogram[$length] = ($lengthHistogram[$length] ?? 0) + 1;
        }

        $lengthCodeLengths = count($lengthHistogram) === 1
            ? [array_key_first($lengthHistogram) => 1]
            : $this->huffmanLengths($lengthHistogram, 5);

        $stored = array_map(fn ($symbol) => $lengthCodeLengths[$symbol] ?? 0, self::CODE_LENGTH_ORDER);
        $skip = 0;
        if ($stored[0] === 0 && $stored[1] === 0) {
            $skip = $stored[2] === 0 ? 3 : 2;
        }
        $count = count($stored);
        if (count($lengthCodeLengths) > 1) {
            while ($stored[$count - 1] === 0) {
                $count--;
            }
        }

        $this->writeBits(2, $skip);
        for ($i = $skip; $i < $count; $i++) {
            [$bits, $value] = self::CODE_LENGTH_CODE[$stored[$i]];
            $this->writeBits($bits, $value);
        }

        // A lone code-length symbol is decoded without reading any bits.
        $lengthCodes = count($lengthCodeLengths) === 1
            ? [array_key_first($lengthCodeLengths) => [0, 0]]
            : $this->canonicalCodes($lengthCodeLengths);
        foreach ($sequence as $length) {
            $this->writeBits($lengthCodes[$length][0], $lengthCodes[$length][1]);
        }

        return $this->canonicalCodes($lengths);
    }

    private function storeSimplePrefixCode(array $histogram, int $alphabetBits): array
    {
        if ($histogram === []) {
            $histogram = [0 => 1];
        }
        arsort($histogram);
        $symbols = array_keys($histogram);
        $count = count($symbols);

        $this->writeBits(2, 1);
        $this->writeBits(2, $count - 1);
        foreach ($symbols as $symbol) {
            $this->writeBits($alphabetBits, $symbol);
        }

        $lengths = match ($count) {
            1 => [$symbols[0] => 0],
            2 => [$symbols[0] => 1, $symbols[1] => 1],
            // The first listed symbol gets the 1-bit code.
            3 => [$symbols[0] => 1, $symbols[1] => 2, $symbols[2] => 2],
            4 => array_fill_keys($symbols, 2),
        };
        if ($count === 4) {
            $this->writeBits(1, 0);
        }

        return $count === 1 ? [$symbols[0] => [0, 0]] : $this->canonicalCodes($lengths);
    }

    /**
     * Huffman code lengths limited to $limit bits; rarely used symbols are weighted up until it fits.
     */
    private function huffmanLengths(array $histogram, int $limit): array
    {
        for ($floor = 1; ; $floor *= 2) {
            $leaves = [];
            foreach ($histogram as $symbol => $count) {
                $leaves[] = [max($count, $floor), [$symbol]];
            }
            usort($leaves, fn ($a, $b) => $a[0] <=> $b[0] ?: $a[1][0] <=> $b[1][0]);

            $depths = array_fill_keys(array_keys($histogram), 0);
            $merged = [];
            $l = $m = 0;
            $take = function () use (&$leaves, &$merged, &$l, &$m) {
                if ($m >= count($merged) || ($l < count($leaves) && $leaves[$l][0] <= $merged[$m][0])) {
                    return $leaves[$l++];
                }

                return $merged[$m++];
            };

            for ($nodes = count($leaves); $nodes > 1; $nodes--) {
                $a = $take();
                $b = $take();
                foreach ([...$a[1], ...$b[1]] as $symbol) {
                    $depths[$symbol]++;
                }
                $merged[] = [$a[0] + $b[0], [...$a[1], ...$b[1]]];
            }

            if (max($depths) <= $limit) {
                return $depths;
            }
        }
    }

    /**
     * Canonical prefix codes (ordered by length, then symbol), bit-reversed for LSB-first output.
     */
    private function canonicalCodes(array $lengths): array
    {
        ksort($lengths);
        $countPerLength = array_fill(0, 16, 0);
        foreach ($lengths as $length) {
            if ($length > 0) {
                $countPerLength[$length]++;
            }
        }

        $next = [];
        $code = 0;
        for ($bits = 1; $bits <= 15; $bits++) {
            $code = ($code + ($bits > 1 ? $countPerLength[$bits - 1] : 0)) << 1;
            $next[$bits] = $code;
        }

        $codes = [];
        foreach ($lengths as $symbol => $length) {
            if ($length > 0) {
                $value = $next[$length]++;
                $reversed = 0;
                for ($i = 0; $i < $length; $i++) {
                    $reversed = ($reversed << 1) | (($value >> $i) & 1);
                }
                $codes[$symbol] = [$length, $reversed];
            }
        }

        return $codes;
    }

    private function writeBits(int $count, int $value): void
    {
        if ($count === 0) {
            return;
        }
        $this->bitBuffer |= $value << $this->bitCount;
        $this->bitCount += $count;
        while ($this->bitCount >= 8) {
            $this->out .= chr($this->bitBuffer & 0xFF);
            $this->bitBuffer >>= 8;
            $this->bitCount -= 8;
        }
    }
}
