# TheSindh

A multilingual CMS and publishing platform for the history, culture and geography of Sindh, built for Sindhi, Urdu and English from the start.

Mainstream publishing tools rarely treat Sindhi as a first-class language. TheSindh brings right-to-left layouts, Sindhi fonts, translation and research-style articles together in one application. The aim is a foundation that other underserved right-to-left language communities can reuse.

> **Status:** early stage and in active development. Expect breaking changes.

## Features

**Languages**
- Sindhi, Urdu and English enabled by default; Arabic and Hindi included but switched off
- Right-to-left and left-to-right layouts
- Font management, with a font for each language and conversion to web formats
- AI-assisted translation through a provider you configure

**Writing**
- Tiptap editor with tables, images, galleries, video, notes and pull quotes
- Footnotes, a shared source library, citations and bibliographies
- Links between articles that keep working when an address changes
- Rich text cleaned on the server on every save

**Publishing**
- Custom content types, with History, Culture, Geography and Posts ready to use
- Scheduled publishing
- Editorial workflow: submit, request changes, approve, schedule, publish, archive*
- Revision history with compare and restore*

**Administration**
- Roles and permissions, teams and account approval
- Media library, navigation menus, comments and live chat
- Audit log and login history
- Scheduled backups to the server, Google Drive or S3
- Read-only JSON API for published content

\* Needs the shared content storage, which is off by default. See [Shared content storage](#shared-content-storage).

## Built with

- **Backend:** Laravel 13, PHP 8.4 or 8.5
- **Frontend:** React 19, TypeScript, Inertia, Tailwind CSS 4, Vite
- **Editor:** Tiptap
- **Tests:** Pest

## Getting started

You need PHP 8.4 or 8.5 (with the GD, Intl and Zip extensions), Composer, Node.js 22 or newer, and SQLite or MySQL. FFmpeg is optional and is used for video previews.

1. Get the code and install the dependencies:

   ```bash
   git clone https://github.com/salmankhansohoo/thesindh.git
   cd thesindh
   composer install
   npm ci
   ```

2. Create the environment file and an application key:

   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

3. `.env.example` has production defaults. For local work, change these lines in `.env`:

   ```dotenv
   APP_ENV=local
   APP_DEBUG=true
   SESSION_SECURE_COOKIE=false
   ```

4. Create the database. This uses SQLite; for MySQL, set the `DB_*` values in `.env` and skip the first command.

   ```bash
   touch database/database.sqlite
   php artisan migrate --seed
   ```

5. Start the server, queue worker, log viewer and Vite together:

   ```bash
   composer run dev
   ```

The site runs at <http://localhost:8000>.

### Demo accounts

Seeding creates demo users for the different roles. Their sign-in details are in [`database/seeders/UsersSeeder.php`](database/seeders/UsersSeeder.php).

**Never run the full seeder on a public site.** The demo passwords are public.

## Shared content storage

The editorial workflow and revision history use a newer storage model that keeps every content type in one set of tables. To switch an existing site to it:

1. Back up the database.
2. Preview the copy, run it, then check the result:

   ```bash
   php artisan cms:migrate-entries --dry-run
   php artisan cms:migrate-entries
   php artisan cms:verify-entries
   ```

3. When the check reports that everything matches, turn on **Content storage** in the admin under **Settings › Integrations and system**.

## Tests and code checks

```bash
composer test            # PHP tests, on an in-memory SQLite database
./vendor/bin/pint --test # PHP code style
npm run types            # TypeScript
npm run format:check     # Prettier
npm run build            # Production build
```

The tests and the production build must pass. The TypeScript and code style checks still report older problems that are being cleared.

## Deployment

Run the scheduler every minute. It also processes queued jobs, so shared hosting without a permanent queue worker is fine.

```cron
* * * * * cd /path/to/site && php artisan schedule:run >> /dev/null 2>&1
```

Keep `APP_ENV=production`, `APP_DEBUG=false` and `SESSION_SECURE_COOKIE=true`, and serve the site over HTTPS. Backup destinations and translation providers are set up in the admin.

## Roadmap

- Autosave, article preview and edit-conflict handling
- Media credits, responsive images and duplicate detection
- Separate addresses for Sindhi, Urdu and English
- Search that works across all three languages
- Timelines, maps and curated collections

## Contributing

Bug reports, translations and pull requests are welcome. Help from Sindhi and Urdu readers is especially useful for wording, typography and right-to-left layout.

For larger changes, open an issue first. Please add tests for changes in behaviour and make sure `composer test` passes.

## Security

Please don't report security problems in a public issue. Contact the maintainer privately through [their GitHub profile](https://github.com/salmankhansohoo).

## Licence

The source code is released under the [MIT License](LICENSE).

The fonts in `public/fonts` belong to their respective authors and are **not** covered by the MIT License. Check each font's own terms before you reuse or redistribute it.
