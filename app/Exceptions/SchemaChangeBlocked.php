<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Thrown before a schema statement executes during a seeder preview, because MySQL
 * commits DDL immediately and the preview's rollback could not undo it.
 */
class SchemaChangeBlocked extends RuntimeException
{
    public function __construct(private string $sql)
    {
        parent::__construct('Schema change blocked during preview.');
    }

    public function statement(): string
    {
        return mb_strimwidth(preg_replace('/\s+/', ' ', $this->sql), 0, 90, '…');
    }
}
