<?php

namespace App\Services;

use Exception;

/**
 * Native PHP encoder that wraps TrueType/OpenType (sfnt) fonts as WOFF and WOFF2.
 *
 * WOFF stores each table zlib-compressed. WOFF2 stores all tables in one Brotli
 * stream using the "null" table transforms, which every WOFF2 decoder must accept.
 * Neither needs Python or any external binary: Brotli comes from the PHP extension
 * when it is loaded, otherwise from PureBrotliCompressor.
 */
class WebFontEncoder
{
    /** WOFF2 known-table index (spec section 5.1). Index 63 means an explicit tag follows. */
    private const WOFF2_KNOWN_TAGS = [
        'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep',
        'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE',
        'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt',
        'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar',
        'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
    ];

    public function toWoff(string $sfnt): string
    {
        [$flavor, $tables] = $this->parseSfnt($sfnt);

        $numTables = count($tables);
        $offset = 44 + 20 * $numTables;
        $directory = '';
        $data = '';

        foreach ($tables as $table) {
            $compressed = gzcompress($table['data'], 9);
            // Tables that do not shrink are stored uncompressed, as the spec requires.
            $stored = ($compressed !== false && strlen($compressed) < $table['length']) ? $compressed : $table['data'];

            $directory .= $table['tag'].pack('NNNN', $offset, strlen($stored), $table['length'], $table['checksum']);
            $padded = $this->pad4($stored);
            $data .= $padded;
            $offset += strlen($padded);
        }

        $header = 'wOFF'.pack('NNnnNnnNNNNN',
            $flavor,
            $offset,
            $numTables,
            0,
            $this->sfntSize($tables),
            1, 0,
            0, 0, 0, 0, 0
        );

        return $header.$directory.$data;
    }

    public function toWoff2(string $sfnt): string
    {
        [$flavor, $tables] = $this->parseSfnt($sfnt);

        $directory = '';
        $stream = '';

        foreach ($tables as $table) {
            $tag = $table['tag'];
            $index = array_search($tag, self::WOFF2_KNOWN_TAGS, true);
            // glyf/loca use transform version 3 for "null transform"; other tables use version 0.
            $transformVersion = in_array($tag, ['glyf', 'loca'], true) ? 3 : 0;

            $directory .= chr(($transformVersion << 6) | ($index === false ? 63 : $index));
            if ($index === false) {
                $directory .= $tag;
            }
            $directory .= $this->uintBase128($table['length']);

            $stream .= $table['data'];
        }

        $compressed = function_exists('brotli_compress')
            ? brotli_compress($stream, 11, defined('BROTLI_FONT') ? BROTLI_FONT : 2)
            : (new PureBrotliCompressor)->compress($stream);
        if ($compressed === false) {
            throw new Exception('Brotli compression failed.');
        }

        $length = 48 + strlen($directory) + strlen($compressed);
        $padding = (4 - $length % 4) % 4;

        $header = 'wOF2'.pack('NNnnNNnnNNNNN',
            $flavor,
            $length + $padding,
            count($tables),
            0,
            $this->sfntSize($tables),
            strlen($compressed),
            1, 0,
            0, 0, 0, 0, 0
        );

        return $header.$directory.$compressed.str_repeat("\0", $padding);
    }

    /**
     * @return array{0: int, 1: array<int, array{tag: string, checksum: int, length: int, data: string}>}
     */
    private function parseSfnt(string $sfnt): array
    {
        if (strlen($sfnt) < 12) {
            throw new Exception('File is too small to be a font.');
        }

        $flavor = unpack('N', $sfnt, 0)[1];
        if (substr($sfnt, 0, 4) === 'ttcf') {
            throw new Exception('Font collections (.ttc) cannot be converted to web fonts.');
        }
        if (! in_array($flavor, [0x00010000, 0x4F54544F /* OTTO */, 0x74727565 /* true */], true)) {
            throw new Exception('Not a TrueType/OpenType font (unknown sfnt version).');
        }

        $numTables = unpack('n', $sfnt, 4)[1];
        if ($numTables === 0 || strlen($sfnt) < 12 + 16 * $numTables) {
            throw new Exception('Font table directory is truncated.');
        }

        $tables = [];
        for ($i = 0; $i < $numTables; $i++) {
            $record = 12 + 16 * $i;
            $tag = substr($sfnt, $record, 4);
            ['checksum' => $checksum, 'offset' => $offset, 'length' => $length] = unpack('Nchecksum/Noffset/Nlength', $sfnt, $record + 4);

            if ($offset + $length > strlen($sfnt)) {
                throw new Exception("Font table '{$tag}' points past the end of the file.");
            }

            $tables[$tag] = [
                'tag' => $tag,
                'checksum' => $checksum,
                'length' => $length,
                'data' => substr($sfnt, $offset, $length),
            ];
        }

        // Both formats expect the table directory in ascending tag order.
        ksort($tables, SORT_STRING);

        return [$flavor, array_values($tables)];
    }

    private function sfntSize(array $tables): int
    {
        $size = 12 + 16 * count($tables);
        foreach ($tables as $table) {
            $size += ($table['length'] + 3) & ~3;
        }

        return $size;
    }

    private function pad4(string $data): string
    {
        return $data.str_repeat("\0", (4 - strlen($data) % 4) % 4);
    }

    private function uintBase128(int $value): string
    {
        $bytes = chr($value & 0x7F);
        $value >>= 7;
        while ($value > 0) {
            $bytes = chr(0x80 | ($value & 0x7F)).$bytes;
            $value >>= 7;
        }

        return $bytes;
    }
}
