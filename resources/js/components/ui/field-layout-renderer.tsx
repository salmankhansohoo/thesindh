import React from 'react';
import { Badge } from '@/components/ui/badge';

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

interface FieldData {
  id?: string;
  name: string;
  api_id: string;
  type: string;
  order?: number;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  is_default?: boolean;
  options: Record<string, unknown>;
  validations: string[];
  layout?: {
    type: 'single' | 'double' | 'standalone' | '1' | '2' | '3' | '4' | '5' | '6';
    position?: number;
  };
}

interface FieldLayoutRendererProps {
  fields: FieldData[];
  container_settings?: ContainerLayout;
  renderField: (field: FieldData, index: number) => React.ReactNode;
  className?: string;
}

export function FieldLayoutRenderer({ 
  fields, 
  container_settings, 
  renderField, 
  className = '' 
}: FieldLayoutRendererProps) {

  // Get field by ID with improved matching
  const getFieldById = (fieldId: string): FieldData | undefined => {
    // First try to match by api_id (most common case)
    let field = fields.find(field => field.api_id === fieldId);
    if (field) {
      return field;
    }
    
    // If no match by api_id, try by ID (as string)
    field = fields.find(field => field.id?.toString() === fieldId);
    if (field) {
      return field;
    }
    
    // If no match by ID, try by name (case-insensitive)
    field = fields.find(field => 
      field.name.toLowerCase() === fieldId.toLowerCase()
    );
    if (field) {
      return field;
    }
    
    return undefined;
  };

  // Sort fields by their order property
  const sortFieldsByOrder = (fieldList: FieldData[]) => {
    return fieldList.sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      return orderA - orderB;
    });
  };

  // Render fields in default order (one field at a time)
  const renderFieldsInOrder = () => {
    if (fields.length === 0) return null;

    // Filter out title and featured image fields
    const titleFieldId = container_settings?.entryTitle || 'title';
    const filteredFields = fields.filter(field => {
      const isFeaturedImage = field.api_id === 'featured_image' || field.api_id === 'featuredimage';
      return field.api_id !== titleFieldId && !isFeaturedImage;
    });

    if (filteredFields.length === 0) return null;

    // Sort fields by order
    const sortedFields = sortFieldsByOrder(filteredFields);

    return (
      <div className="space-y-6">
        {sortedFields.map((field, index) => (
          <div key={field.id || field.api_id || index} className="w-full">
            {renderField(field, fields.indexOf(field))}
          </div>
        ))}
      </div>
    );
  };

  // Render a column
  const renderColumn = (column: ContainerColumn, rowIndex: number, columnIndex: number) => {
    if (!column.fieldId) {
      return (
        <div key={`empty-${rowIndex}-${columnIndex}`} className="min-h-[100px]">
          {/* Empty column */}
        </div>
      );
    }

    const field = getFieldById(column.fieldId);
    
    if (!field) {
      return (
        <div key={`missing-${rowIndex}-${columnIndex}`} className="min-h-[100px] p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-yellow-800 text-sm font-medium">Missing Field</p>
          <p className="text-yellow-700 text-xs">Field ID: {column.fieldId}</p>
          <p className="text-yellow-600 text-xs mt-1">
            This field may have been deleted or its ID changed. Please update the container configuration.
          </p>
        </div>
      );
    }

    return (
      <div key={field.id || field.api_id || `${rowIndex}-${columnIndex}`}>
        {renderField(field, fields.indexOf(field))}
      </div>
    );
  };

  // Render a row
  const renderRow = (row: ContainerRow, rowIndex: number) => {
    return (
      <div key={`row-${rowIndex}`} className="space-y-3">
        <div className={`grid grid-cols-1 md:grid-cols-${Math.min(row.columns.length, 6)} gap-4`}>
          {row.columns.map((column, columnIndex) => 
            renderColumn(column, rowIndex, columnIndex)
          )}
        </div>
      </div>
    );
  };

  // Render container layout
  const renderContainerLayout = () => {
    if (!container_settings?.layout) return null;

    const titleFieldId = container_settings.entryTitle || 'title';

    // Filter out title field and featured image field columns, remove rows that only contained these fields
    const filteredLayout = container_settings.layout
      .map(row => ({
        ...row,
        columns: row.columns.filter(col => {
          if (!col.fieldId) return true;
          const field = getFieldById(col.fieldId);
          // Exclude title field and featured image fields from layout (but keep other default fields like description)
          const isFeaturedImage = col.fieldId === 'featured_image' || col.fieldId === 'featuredimage';
          return col.fieldId !== titleFieldId && !isFeaturedImage;
        })
      }))
      .filter(row => row.columns.length > 0); // Remove rows that are now empty after filtering

    const totalFields = filteredLayout.reduce((total, row) => 
      total + row.columns.filter(col => col.fieldId).length, 0
    );

    // Get all unmatched field IDs (excluding title field and default fields since they're handled separately)
    const unmatchedIds: string[] = [];
    
    filteredLayout.forEach((row, rowIndex) => {
      row.columns.forEach((col, colIndex) => {
        if (col.fieldId) {
          const field = getFieldById(col.fieldId);
          if (!field) {
            unmatchedIds.push(col.fieldId);
          }
        }
      });
    });

    return (
      <div className="space-y-6">
        {/* Show warning if there are missing fields */}
        {unmatchedIds.length > 0 && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-yellow-800 font-medium text-sm">Missing Fields Warning</p>
            <p className="text-yellow-700 text-xs mt-1">
              The following field IDs are assigned to this layout but not found: {unmatchedIds.join(', ')}
            </p>
            <p className="text-yellow-600 text-xs mt-1">
              These fields may have been deleted or their IDs changed. Please update the container configuration in the Content Type settings.
            </p>
          </div>
        )}
        
        {/* Render rows */}
        {filteredLayout.map((row, rowIndex) => renderRow(row, rowIndex))}
        
        {/* Show message if layout is empty */}
        {totalFields === 0 && (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-sm">No fields in this layout</p>
          </div>
        )}
      </div>
    );
  };

  // Render fields that are not in container layout in their normal sequence
  const renderRemainingFields = () => {
    if (!container_settings?.layout) return null;

    const titleFieldId = container_settings.entryTitle || 'title';
    
    // Get all field IDs that are in the container layout
    const containerFieldIds = new Set<string>();
    container_settings.layout.forEach(row => {
      row.columns.forEach(column => {
        if (column.fieldId) {
          containerFieldIds.add(column.fieldId);
        }
      });
    });

    // Filter fields that are not in container layout and not excluded fields
    const remainingFields = fields.filter(field => {
      const isFeaturedImage = field.api_id === 'featured_image' || field.api_id === 'featuredimage';
      const isExcluded = field.api_id === titleFieldId || isFeaturedImage;
      const isInContainer = containerFieldIds.has(field.api_id);
      
      return !isExcluded && !isInContainer;
    });

    if (remainingFields.length === 0) return null;

    // Sort remaining fields by their order
    const sortedRemainingFields = sortFieldsByOrder(remainingFields);

    return (
      <div className="space-y-6">
        {sortedRemainingFields.map((field, index) => (
          <div key={field.id || field.api_id || index} className="w-full">
            {renderField(field, fields.indexOf(field))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Priority 1: Render container layout if available */}
      {container_settings?.layout && container_settings.layout.length > 0 ? (
        <>
          {renderContainerLayout()}
          {renderRemainingFields()}
        </>
      ) : (
        /* Priority 2: Render fields in default order if no container layout */
        renderFieldsInOrder()
      )}

      {/* Show message if no fields at all */}
      {fields.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p>No fields to display</p>
        </div>
      )}
    </div>
  );
}

export default FieldLayoutRenderer; 