# Field Layout System Documentation

## Overview

The field layout system ensures that fields are displayed in the correct sequence in both Create and Edit forms, with support for container-based layouts and fallback to natural field order.

## Components

### 1. FieldLayoutRenderer (`resources/js/components/ui/field-layout-renderer.tsx`)
The core component that handles field rendering based on container settings and field layout types.

### 2. Create Component (`resources/js/pages/Admin/ContentManager/Create.tsx`)
Handles field rendering for creating new content entries.

### 3. Edit Component (`resources/js/pages/Admin/ContentManager/Edit.tsx`)
Handles field rendering for editing existing content entries.

## Field Layout Logic

### Default Sequence (No Container Settings)
When `container_settings` is empty or not provided:

1. **Title Field**: Rendered first with inline slug editing
2. **Remaining Fields**: Rendered in their natural order from the `fields` array, sorted by `order` property
3. **Layout Types**: Each field's `layout.type` determines its column width:
   - `single`: 1 column
   - `double`: 2 columns
   - `standalone`: Full width
   - `1-6`: Specific column counts

### Container-Based Sequence (With Container Settings)
When `container_settings` is provided:

1. **Title Field**: Rendered separately if not assigned to any container
2. **Container Fields**: Rendered according to container configuration
3. **Additional Fields**: Unassigned fields rendered after containers

## Field Sequencing Rules

### Priority Order
1. **Title Field** (if not in container) - Always rendered first
2. **Container Fields** - Container-defined sequence
3. **Unassigned Fields** - Natural order after containers
4. **Default Layout** - All fields in natural order when no containers exist

### Field Filtering
Both Create and Edit components filter fields before passing to FieldLayoutRenderer:

```typescript
// Exclude featured_image and title (if rendered separately)
const fieldsForRenderer = fields.filter(f => 
  f.api_id !== 'featured_image' && 
  !(shouldRenderTitleSeparately && f.api_id === 'title')
);
```

## Container Settings Structure

The actual container_settings structure uses a layout array with columns:

```typescript
interface ContainerColumn {
  fieldId: string | null;
}

interface ContainerRow {
  columns: ContainerColumn[];
}

interface ContainerLayout {
  layout: ContainerRow[];
  entryTitle?: string;
}
```

### Example Container Settings
```json
{
  "layout": [
    {
      "columns": [
        {
          "fieldId": "title"
        },
        {
          "fieldId": null
        }
      ]
    },
    {
      "columns": [
        {
          "fieldId": "featuredimage"
        },
        {
          "fieldId": "number"
        }
      ]
    },
    {
      "columns": [
        {
          "fieldId": "description"
        }
      ]
    }
  ],
  "entryTitle": "title"
}
```

## Field Layout Types

### Grid Layout
Fields are grouped by their layout type and rendered in appropriate columns:

```typescript
// Group fields by layout
const groupedFields: { [key: string]: FieldData[] } = {};
const standaloneFields: FieldData[] = [];

fieldList.forEach((field, index) => {
  const layout = field.layout?.type || '1';
  
  if (layout === 'standalone') {
    standaloneFields.push(field);
  } else {
    const gridKey = `grid_${layout}`;
    if (!groupedFields[gridKey]) {
      groupedFields[gridKey] = [];
    }
    groupedFields[gridKey].push(field);
  }
});
```

### Column Mapping
- `single` → 1 column
- `double` → 2 columns
- `standalone` → Full width
- `1-6` → Specific column count

## Implementation in Create and Edit Components

### Common Logic
Both Create and Edit components use the same field rendering logic:

```typescript
const renderFields = () => {
  const titleField = fields.find(f => f.api_id === 'title');
  
  // Get container field IDs
  const getContainerFieldIds = () => {
    const fieldIds = new Set<string>();
    if (container_settings?.layout) {
      container_settings.layout.forEach(row => {
        row.columns.forEach(column => {
          if (column.fieldId) {
            fieldIds.add(column.fieldId);
          }
        });
      });
    }
    return fieldIds;
  };

  const containerFieldIds = getContainerFieldIds();
  
  // Check if title should be rendered separately
  const shouldRenderTitleSeparately = titleField && 
    !containerFieldIds.has(titleField.id?.toString() || titleField.api_id);
  
  // Filter fields for renderer
  const fieldsForRenderer = fields.filter(f => 
    f.api_id !== 'featured_image' && 
    !(shouldRenderTitleSeparately && f.api_id === 'title')
  );

  return (
    <>
      {/* Render title field separately if needed */}
      {shouldRenderTitleSeparately && renderField(titleField, 0)}
      
      {/* Render remaining fields using FieldLayoutRenderer */}
      <FieldLayoutRenderer
        fields={fieldsForRenderer}
        renderField={renderField}
        container_settings={container_settings}
      />
    </>
  );
};
```

## Field ID Matching

The FieldLayoutRenderer uses a robust field ID matching system:

1. **Direct ID Match**: `field.id?.toString() === fieldId`
2. **API ID Match**: `field.api_id === fieldId`
3. **Name Match**: `field.name.toLowerCase() === fieldId.toLowerCase()`

This ensures compatibility even when field IDs change between container configuration and actual field data.

## Field Ordering

### With Container Settings
Fields are rendered according to the container layout structure:
- Each row contains columns
- Each column can have a fieldId or be null (empty)
- Fields are rendered in the exact order specified in the layout

### Without Container Settings
Fields are sorted by their `order` property:
```typescript
const sortFieldsByOrder = (fieldList: FieldData[]) => {
  return fieldList.sort((a, b) => {
    const orderA = a.order ?? 999;
    const orderB = b.order ?? 999;
    return orderA - orderB;
  });
};
```

## Error Handling

### Missing Fields
When container_settings reference fields that don't exist:

1. **Warning Display**: Shows warning with missing field IDs
2. **Graceful Degradation**: Continues rendering available fields
3. **User Guidance**: Provides instructions to update container configuration

### Empty Columns
When columns have null fieldId:

1. **Empty Space**: Renders empty column space
2. **Grid Layout**: Maintains grid structure
3. **Visual Consistency**: Preserves layout integrity

## Usage Examples

### Basic Field Layout (No Containers)
```typescript
// Fields render in natural order sorted by 'order' property
<FieldLayoutRenderer
  fields={fields}
  renderField={renderField}
  container_settings={undefined}
/>
```

### Container-Based Layout
```typescript
// Fields render according to container configuration
<FieldLayoutRenderer
  fields={fields}
  renderField={renderField}
  container_settings={container_settings}
/>
```

### Mixed Layout (Title + Containers)
```typescript
// Title field rendered separately, others in containers
{shouldRenderTitleSeparately && renderField(titleField, 0)}
<FieldLayoutRenderer
  fields={fieldsForRenderer}
  renderField={renderField}
  container_settings={container_settings}
/>
```

## Best Practices

1. **Field Ordering**: Always define fields with proper `order` values
2. **Container Configuration**: Use containers for complex layouts
3. **Title Field**: Keep title field separate for better UX
4. **Layout Types**: Use appropriate layout types for field grouping
5. **Error Handling**: Always handle missing field scenarios gracefully

## Testing Scenarios

1. **No Container Settings**: Fields should render in order sequence
2. **With Container Settings**: Fields should render in container sequence
3. **Missing Fields**: Should show warnings and continue rendering
4. **Title Field**: Should render separately when not in container
5. **Layout Types**: Should respect field layout configurations
6. **Create vs Edit**: Both should behave identically for field layout
7. **Empty Columns**: Should maintain grid structure with empty spaces 