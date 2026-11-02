<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * A database update that was not started, for a reason the admin can act on (another update is
 * running, no fresh backup could be made). Its message is shown as is; other failures are not.
 */
class UpdateBlocked extends RuntimeException {}
