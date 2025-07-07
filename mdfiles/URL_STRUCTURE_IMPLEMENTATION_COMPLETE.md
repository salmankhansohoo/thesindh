# URL Structure System Implementation

## Overview
This implementation provides a comprehensive URL structure management system similar to WordPress permalinks, allowing administrators to configure how URLs are generated for different content types across the CMS.

## Features Implemented

### 1. URL Structure Service (`App\Services\UrlStructureService`)
- WordPress-style URL patterns (slug, ID, date-based, category-based, custom)
- Dynamic URL generation for posts, pages, and dynamic content types
- Pattern processing with placeholder replacement
- Support for hierarchical content and custom patterns

### 2. Global Settings Integration
- Database storage of URL structure preferences
- Admin interface for configuring URL patterns
- Support for different patterns per content type
- Preview functionality for URL patterns

### 3. Model Integration
- `HasFrontendUrl` trait for consistent URL generation across models
- Route key name configuration based on URL structure type
- Automatic slug generation when not provided
- Support for date-based and hierarchical URLs

### 4. Admin Interface
- React-based settings page (`/admin/settings/url-structure`)
- Real-time preview of URL patterns
- Tab-based interface for different content types
- WordPress-like pattern selection with examples

## Available URL Patterns

### Basic Patterns
- **Post name**: `/{slug}` → `/my-awesome-post`
- **Numeric ID**: `/{id}` → `/123`
- **Date and name**: `/{year}/{month}/{day}/{slug}` → `/2025/06/21/my-awesome-post`
- **Date and ID**: `/{year}/{month}/{day}/{id}` → `/2025/06/21/123`
- **Month and name**: `/{year}/{month}/{slug}` → `/2025/06/my-awesome-post`
- **Category and name**: `/{category}/{slug}` → `/technology/my-awesome-post`
- **Custom structure**: User-defined patterns

### Placeholder Support
- `{slug}` - URL-friendly version of title
- `{id}` - Numeric ID
- `{title}` - Original title
- `{year}` - 4-digit year (2025)
- `{month}` - 2-digit month (06)
- `{day}` - 2-digit day (21)
- `{monthname}` - Month name (June)
- `{category}` - Category slug (for posts)
- `{parent}` - Parent page slug (for pages)

## Usage Examples

### In Controllers
```php
// Generate URL for a post
$urlService = app(\App\Services\UrlStructureService::class);
$url = $urlService->generatePostUrl($post);

// Generate URL for a page
$url = $urlService->generatePageUrl($page);

// Generate URL for dynamic content
$url = $urlService->generateContentManagerUrl($content, $contentType);
```

### In Models (using HasFrontendUrl trait)
```php
// Get frontend URL for any model
$post = Post::find(1);
$url = $post->getFrontendUrl();

$page = Page::find(1);
$url = $page->getFrontendUrl();
```

### In Blade Templates
```php
// Using model method
{{ $post->getFrontendUrl() }}

// Using service directly
{{ app(\App\Services\UrlStructureService::class)->generatePostUrl($post) }}
```

## Database Schema

### Global Settings
- `url_structure_type` - Default URL structure type
- `post_url_structure` - Pattern for post URLs
- `page_url_structure` - Pattern for page URLs  
- `date_format_for_urls` - Date format for URL generation
- `custom_url_patterns` - JSON array of custom patterns

### Content Types (Enhanced)
- `frontend_slug` - Custom slug for frontend URLs
- `url_pattern` - URL pattern for individual entries
- `is_frontend_enabled` - Enable frontend display
- `seo_settings` - JSON SEO configuration

## Route Model Binding
- Models automatically use appropriate route key based on URL structure settings
- Supports both `id` and `slug` based routing
- ContentType model uses `api_id` for admin routes

## Frontend Integration
- Ready for frontend route generation
- SEO-friendly URL structures
- Support for multilingual URLs (extensible)
- Hierarchical page support

## Administration
- Accessible via: `/admin/settings/url-structure`
- Requires `view-settings` and `edit-settings` permissions
- Real-time URL preview functionality
- WordPress-style interface familiarity

## Migration Status
- ✅ URL structure settings migration completed
- ✅ ContentType model enhanced with frontend URL fields
- ✅ Global settings seeded with default patterns
- ✅ All models integrated with HasFrontendUrl trait

This implementation provides a robust foundation for URL management that can be extended for multilingual support, custom post types, and advanced SEO features.
