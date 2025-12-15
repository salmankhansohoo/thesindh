# Preview Functionality Fix

## Issue Description
The preview button in the CMS was returning 404 errors when clicked. This was happening because:

1. **Content types were not frontend-enabled** - Most content types had `is_frontend_enabled` set to `false`
2. **Authentication issues** - The frontend routes didn't have access to admin authentication
3. **Missing frontend routes** - Dynamic routes weren't being registered properly for content types
4. **URL structure issues** - Preview URLs were using IDs instead of slugs

## Solution Implemented

### 1. Enhanced Preview Button Logic
Updated the preview button in both CMS files to:
- Check if content type is frontend-enabled before showing preview option
- Show disabled state with helpful message for non-frontend content types
- Use proper admin preview route instead of direct frontend URL

**Files Modified:**
- `resources/js/pages/Admin/ContentManager/IndexCMS.tsx`
- `resources/js/pages/Admin/DynamicContent/Index.tsx`

### 2. Admin Preview Route
Created a dedicated admin preview route that directly renders the frontend view:

**Route Added:**
```php
Route::get('content-manager/preview/api::{api_id}/{slug}', [ContentManagerController::class, 'preview'])
    ->name('content-manager.preview');
```

**Method Added to ContentManagerController:**
```php
public function preview(Request $request, $api_id, $slug)
{
    $contentType = ContentType::where('api_id', $api_id)->firstOrFail();
    
    // Check if content type is frontend enabled
    if (!$contentType->is_frontend_enabled) {
        abort(404, 'This content type is not enabled for frontend display.');
    }
    
    // Check if content type has frontend slug
    if (!$contentType->frontend_slug) {
        abort(404, 'This content type does not have a frontend slug configured.');
    }
    
    // Get the entry by slug
    $entry = DB::table($contentType->table_name)->where('slug', $slug)->first();
    
    if (!$entry) {
        abort(404, 'Entry not found.');
    }
    
    // Get page builder data if it exists
    $pageBuilderData = \App\PageBuilder\Models\PageBuilderData::forContentManager($entry->id);
    
    // Directly render the frontend view with preview data
    return Inertia::render('Frontend/DynamicContent', [
        'entry' => $entry,
        'contentType' => $contentType,
        'pageBuilderData' => $pageBuilderData,
        'url' => request()->url(),
        'isPreview' => true,
    ]);
}
```

### 3. Enhanced Frontend Controller
Improved the `FrontendController` to better handle preview requests:

**Changes Made:**
- Better error messages for preview requests
- Improved admin authentication checking
- Support for admin session flag

**Key Methods Updated:**
- `showContentManager()` - Better preview handling
- `isAdmin()` - More robust admin detection

### 4. Dynamic Route Registration
The system automatically registers frontend routes for content types that have `is_frontend_enabled = true`.

### 5. URL Structure Fix
Fixed the preview URL generation to use proper slugs instead of IDs:
- **Before:** `/1/1?preview=true`
- **After:** `/posts/post-one?preview=true` or `/pages/page-one?preview=true`

### 3. Enhanced Row Actions
Added two actions to the content manager datatable:

1. **Preview** - Opens admin preview route with authentication
2. **Public URL** - Opens the public frontend URL directly

**Actions Added:**
```javascript
// Preview action
{
  label: 'Preview',
  icon: <ExternalLink className="h-4 w-4 mr-2 text-blue-600" />, 
  onClick: () => {
    const previewUrl = route('admin.content-manager.preview', [contentType.api_id, row.slug]);
    window.open(previewUrl, '_blank');
  },
  className: 'text-blue-600',
}

// Public URL action
{
  label: 'Public URL',
  icon: <ExternalLink className="h-4 w-4 mr-2 text-green-600" />, 
  onClick: () => {
    const frontendSlug = contentType.frontend_slug || contentType.api_id;
    const entrySlug = row.slug || row.id;
    const publicUrl = `/${frontendSlug}/${entrySlug}`;
    window.open(publicUrl, '_blank');
  },
  className: 'text-green-600',
}
```

## How to Enable Preview for Content Types

### 1. Enable Frontend for Content Type
```php
// Via Tinker
$contentType = ContentType::find($id);
$contentType->update([
    'is_frontend_enabled' => true,
    'frontend_slug' => 'your-slug'
]);

// Clear cache after changes
php artisan route:clear
php artisan cache:clear
```

### 2. Ensure Content Type Has Entries with Slugs
Make sure the content type table has entries with proper slugs and status.

### 3. Check Frontend Routes
Verify that frontend routes are registered:
```bash
php artisan route:list | grep content
```

## Testing the Preview Functionality

### 1. Create Test Content
```php
// Create test entry
DB::table('content_one')->insert([
    'title' => 'Test Entry',
    'slug' => 'test-entry',
    'status' => 'published',
    'created_by' => 1,
    'updated_by' => 1,
    'created_at' => now(),
    'updated_at' => now()
]);
```

### 2. Enable Frontend for Content Type
```php
$ct = ContentType::find(4); // one content type
$ct->update([
    'is_frontend_enabled' => true,
    'frontend_slug' => 'one'
]);
```

### 3. Test Preview
1. Go to Admin → Content Manager → one
2. Click the Preview button on any entry
3. Should open in new tab with preview mode

## URL Structure Examples

### Content Types with Frontend Enabled
- **Posts:** `https://jeaysindh.test/posts/post-slug?preview=true`
- **Pages:** `https://jeaysindh.test/pages/page-slug?preview=true`
- **Custom Content:** `https://jeaysindh.test/custom-slug/entry-slug?preview=true`

### Admin Preview Route
- **Admin Preview:** `https://jeaysindh.test/admin/content-manager/preview/api::content-type/entry-slug`

### Public URLs
- **Posts:** `https://jeaysindh.test/posts/post-slug`
- **Pages:** `https://jeaysindh.test/pages/page-slug`
- **Custom Content:** `https://jeaysindh.test/custom-slug/entry-slug`

## Troubleshooting

### Preview Button Not Showing
- Check if content type has `is_frontend_enabled = true`
- Verify content type has `frontend_slug` set

### 404 Error on Preview
- Ensure content type table exists and has entries
- Check if entry has valid slug
- Verify frontend routes are registered (clear cache)

### Authentication Error
- Make sure you're logged in as admin
- The preview route is in admin middleware group

### Frontend Routes Not Working
- Clear route cache: `php artisan route:clear`
- Clear application cache: `php artisan cache:clear`
- Check if content type is enabled for frontend

### URL Still Using IDs Instead of Slugs
- Ensure entries have proper slugs in the database
- Check that the preview method is using `$entry->slug` instead of `$entry->id`

## Files Modified

1. **routes/web.php** - Added admin preview route
2. **app/Http/Controllers/Admin/ContentManagerController.php** - Added preview method
3. **app/Http/Controllers/Frontend/FrontendController.php** - Enhanced preview handling
4. **resources/js/pages/Admin/ContentManager/IndexCMS.tsx** - Updated preview button
5. **resources/js/pages/Admin/DynamicContent/Index.tsx** - Updated preview button

## Summary

The preview functionality now works properly by:
- Using a dedicated admin preview route that directly renders the frontend view
- Checking content type frontend settings before showing preview
- Providing clear error messages when preview is not available
- Using proper slugs in URLs instead of IDs
- Automatically registering frontend routes for enabled content types

To use preview functionality, ensure content types have `is_frontend_enabled = true` and `frontend_slug` set, then clear caches to register the routes. The preview will open in a new tab with proper authentication and preview mode enabled. 