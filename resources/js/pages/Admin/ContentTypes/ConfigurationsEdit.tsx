import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Edit, X, GripVertical, Plus, Maximize2, Minimize2, ArrowLeft } from 'lucide-react';
import ContentTypeSidebar from './partials/sidebar';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { toast } from 'sonner';

// Placeholder fields for demo
const allFields = [
  { id: 'title', label: 'title' },
  { id: 'featuredImage', label: 'featuredImage' },
  { id: 'gallery', label: 'gallery' },
  { id: 'description', label: 'description' },
];

const initialColumns = [
  ['featuredImage', 'gallery'],
  ['description'],
];

const breadcrumbs = [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Content Types', href: route('admin.content-types.index') },
  { title: 'Configure Edit', href: '#' },
];

const ConfigurationsEdit: React.FC = (props: any) => {
  // Accept contentTypes and contentType from props (from Inertia)
  const { contentType, fields, contentTypes = [], auth, container_settings } = props;
  
  // Initialize entryTitle from container_settings if available, otherwise default to 'title'
  const [entryTitle, setEntryTitle] = useState(container_settings?.entryTitle || 'title');

  // Initialize layout from container_settings if available, otherwise empty array
  const initialLayout = (container_settings && container_settings.layout && container_settings.layout.length > 0)
    ? container_settings.layout
    : [];

  // New flexible grid state: array of rows, each with array of columns, each with a fieldId or null
  const [layout, setLayout] = useState<any[]>(initialLayout);
  const [insertOpen, setInsertOpen] = useState(false);
  const [saving, setSaving] = useState(false);



  // Compute available fields not in the grid (excluding title field and featured image fields)
  const titleFieldId = entryTitle || 'title';
  const availableFieldIds = (fields || []).filter((f: any) => {
    const isFeaturedImage = f.api_id === 'featured_image' || f.api_id === 'featuredimage';
    return f.api_id !== titleFieldId && !isFeaturedImage;
  }).map((f: any) => f.api_id);
  const usedFieldIds = layout.flatMap((row: any) => row.columns.map((col: any) => col.fieldId)).filter(Boolean);
  const unusedFieldIds = availableFieldIds.filter((id: string) => !usedFieldIds.includes(id));

  // Add a new row
  const handleAddRow = () => {
    setLayout(prev => [...prev, { columns: [{ fieldId: null }] }]);
  };

  // Add a new column to a row
  const handleAddColumn = (rowIdx: number) => {
    setLayout(prev => prev.map((row: any, idx: number) => idx === rowIdx ? { ...row, columns: [...row.columns, { fieldId: null }] } : row));
  };

  // Remove a row
  const handleRemoveRow = (rowIdx: number) => {
    setLayout(prev => prev.filter((_, idx) => idx !== rowIdx));
  };

  // Remove a column from a row
  const handleRemoveColumn = (rowIdx: number, colIdx: number) => {
    setLayout(prev => prev.map((row: any, idx: number) => idx === rowIdx ? { ...row, columns: row.columns.filter((_: any, cidx: number) => cidx !== colIdx) } : row));
  };

  // Insert a field into the first available empty column, or add a new row if none
  const handleInsertField = (fieldId: string) => {
    setLayout(prev => {
      // Try to fill an empty column
      for (let r = 0; r < prev.length; r++) {
        for (let c = 0; c < prev[r].columns.length; c++) {
          if (!prev[r].columns[c].fieldId) {
            const newRows = prev.map((row: any, idx: number) => idx === r ? { ...row, columns: row.columns.map((col: any, colIdx: number) => colIdx === c ? { fieldId } : col) } : row);
            return newRows;
          }
        }
      }
      // Otherwise, add as a new row with one column
      return [...prev, { columns: [{ fieldId }] }];
    });
    setInsertOpen(false);
  };

  // Remove a field from a column
  const handleRemoveField = (rowIdx: number, colIdx: number) => {
    setLayout(prev => prev.map((row: any, idx: number) => idx === rowIdx ? { ...row, columns: row.columns.map((col: any, cidx: number) => cidx === colIdx ? { fieldId: null } : col) } : row));
  };

  // Drag and drop logic for nested grid
  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const srcRowIdx = parseInt(result.source.droppableId.replace('row-', ''));
    const srcColIdx = result.source.index;
    const dstRowIdx = parseInt(result.destination.droppableId.replace('row-', ''));
    const dstColIdx = result.destination.index;

    setLayout(prev => {
      const newLayout = prev.map(row => ({
        ...row,
        columns: row.columns.map((col: any) => col ? { ...col } : { fieldId: null })
      }));

      // Defensive: check source and destination columns exist
      if (
        !newLayout[srcRowIdx] ||
        !newLayout[srcRowIdx].columns[srcColIdx] ||
        !newLayout[dstRowIdx] ||
        !newLayout[dstRowIdx].columns[dstColIdx]
      ) {
        return prev; // do nothing if invalid
      }

      const srcFieldId = newLayout[srcRowIdx].columns[srcColIdx].fieldId;
      const dstFieldId = newLayout[dstRowIdx].columns[dstColIdx].fieldId;

      // Swap if destination has a field, else move
      newLayout[srcRowIdx].columns[srcColIdx].fieldId = dstFieldId || null;
      newLayout[dstRowIdx].columns[dstColIdx].fieldId = srcFieldId;

      return newLayout;
    });
  };

  // Initial layout: fill from fields if empty and no backend layout exists
  React.useEffect(() => {
    if (
      layout.length === 0 && 
      fields && 
      fields.length > 0 &&
      (!container_settings || !container_settings.layout || container_settings.layout.length === 0)
    ) {
      // Default: two columns per row (excluding title field and featured image fields)
      const titleFieldId = entryTitle || 'title';
      const availableFieldIds = fields.filter((f: any) => {
        const isFeaturedImage = f.api_id === 'featured_image' || f.api_id === 'featuredimage';
        return f.api_id !== titleFieldId && !isFeaturedImage;
      }).map((f: any) => f.api_id);
      const newLayout = [];
      for (let i = 0; i < availableFieldIds.length; i += 2) {
        if (i + 1 < availableFieldIds.length) {
          newLayout.push({ columns: [{ fieldId: availableFieldIds[i] }, { fieldId: availableFieldIds[i + 1] }] });
        } else {
          newLayout.push({ columns: [{ fieldId: availableFieldIds[i] }] });
        }
      }
      setLayout(newLayout);
    }
    // eslint-disable-next-line
  }, [fields, container_settings, entryTitle]);

  // Sidebar selection logic (for now, just select the current contentType)
  const [selectedType, setSelectedType] = useState(contentType);
  const handleSidebarSelect = (ct: any) => {
    setSelectedType(ct);
    // Navigate to the config page for the selected type
    router.get(`/admin/content-types/api::${ct.api_id}/configurations/edit`);
  };

  // Save handler: send PUT request to server
  const handleSave = async () => {
    setSaving(true);
    try {
      await router.put(
        `/admin/content-types/${contentType.id}/layout/update`,
        { entryTitle, layout },
        {
          onSuccess: () => toast.success('Layout updated successfully'),
          onError: () => toast.error('Failed to update layout'),
          preserveScroll: true,
          onFinish: () => setSaving(false),
        }
      );
    } catch (e) {
      toast.error('Failed to update layout');
      setSaving(false);
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth} noPadding>
      <Head title="Configure Content Type View" />
      <div className="flex w-full min-h-0">
        <ContentTypeSidebar
          contentTypes={contentTypes}
          selectedType={selectedType}
          onSelect={handleSidebarSelect}
          onCreate={() => {}}
          mode="config"
        />
        <div className="flex-1 min-w-0 flex flex-col items-center p-2">
          <div className="w-full bg-white dark:bg-neutral-900 border border-muted-foreground/10 p-8 mt-0">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  className="px-4"
                  onClick={() => router.get(`/admin/content-types/api::${contentType.api_id}`)}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" /> Go Back
                </Button>
                <div>
                  <h1 className="text-2xl font-bold">Configure the view — {contentType?.name || 'About'}</h1>
                  <div className="text-muted-foreground mt-1">Customize how the edit view will look like.</div>
                </div>
              </div>
              <Button variant="secondary" className="px-8" onClick={handleSave} disabled={saving}>
                {saving ? <span className="animate-spin mr-2">⏳</span> : null}Save
              </Button>
            </div>
            <div className="mb-8">
              <h2 className="text-lg font-semibold mb-2">Settings</h2>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Entry title</label>
                <Select value={entryTitle} onValueChange={setEntryTitle}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Select entry title" />
                  </SelectTrigger>
                  <SelectContent>
                    {(fields || []).map((f: any) => (
                      <SelectItem key={f.api_id} value={f.api_id}>{f.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="text-xs text-muted-foreground mt-1">Set the displayed field of your entry</div>
              </div>
            </div>
            <hr className="border-muted-foreground/20 my-8" />
            <div>
              <h2 className="text-lg font-semibold mb-2">View</h2>
              <div className="text-sm mb-2">Displayed Fields</div>
              <div className="text-xs text-muted-foreground mb-4">Drag & drop the fields to build the layout</div>
              <Button variant="outline" className="mb-4" onClick={handleAddRow}><Plus className="h-4 w-4 mr-1" /> Add Row</Button>
              <DragDropContext onDragEnd={onDragEnd}>
                <div className="flex flex-col gap-4">
                  {layout.map((row: any, rowIdx: number) => (
                    <div key={rowIdx} className="relative flex flex-col border border-muted-foreground/20 rounded-lg p-2 mb-2 bg-muted/10">
                      {/* Row Remove Button at top right */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 right-2 z-10"
                        onClick={() => handleRemoveRow(rowIdx)}
                        title="Remove Row"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="flex items-center mb-2">
                        <span className="font-semibold mr-2">Row {rowIdx + 1}</span>
                        <Button variant="ghost" size="icon" className="ml-2" onClick={() => handleAddColumn(rowIdx)} title="Add Column"><Plus className="h-4 w-4" /></Button>
                      </div>
                      <Droppable droppableId={`row-${rowIdx}`} direction="horizontal" key={rowIdx}>
                        {(provided) => (
                          <div ref={provided.innerRef} {...provided.droppableProps} className="flex gap-4">
                            {row.columns.map((col: any, colIdx: number) => (
                              <Draggable
                                draggableId={col.fieldId ? `field-${col.fieldId}` : `empty-${rowIdx}-${colIdx}`}
                                index={colIdx}
                                key={col.fieldId ? `field-${col.fieldId}` : `empty-${rowIdx}-${colIdx}`}
                                isDragDisabled={!col.fieldId}
                              >
                                {(provided, snapshot) => (
                                  <div
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    {...(col.fieldId ? provided.dragHandleProps : {})}
                                    className="relative flex-1 min-w-[220px] bg-white dark:bg-neutral-900 border border-dashed border-muted-foreground/20 rounded-lg p-2 flex flex-col items-center transition-colors"
                                  >
                                    {/* Column Remove Button at top right of column */}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="absolute top-2 right-2 z-10"
                                      onClick={() => handleRemoveColumn(rowIdx, colIdx)}
                                      title="Remove Column"
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                    {col.fieldId ? (
                                      <div className="w-full flex items-center mt-6">
                                        <span className="cursor-grab mr-2"><GripVertical className="h-4 w-4" /></span>
                                        <span className="flex-1 font-mono flex items-center gap-2">
                                          {(fields || []).find((f: any) => f.api_id === col.fieldId)?.name || col.fieldId}
                                          {(fields || []).find((f: any) => f.api_id === col.fieldId)?.is_default && (
                                            <span className="text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">Default</span>
                                          )}
                                        </span>
                                        <Button variant="ghost" size="icon" className="cursor-pointer ml-1" onClick={() => handleRemoveField(rowIdx, colIdx)}><X className="h-4 w-4" /></Button>
                                      </div>
                                    ) : (
                                      <span className="text-xs text-muted-foreground mt-6">Empty</span>
                                    )}
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </div>
                  ))}
                </div>
              </DragDropContext>
              <div className="mt-4">
                <Popover open={insertOpen} onOpenChange={setInsertOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" className="w-full justify-start text-muted-foreground cursor-pointer" disabled={unusedFieldIds.length === 0}>
                      <Plus className="h-4 w-4 mr-1" /> Insert another field
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-0">
                    <div className="flex flex-col">
                      {unusedFieldIds.map((id: string) => {
                        const field = (fields || []).find((f: any) => f.api_id === id);
                        return (
                          <Button key={id} variant="ghost" className="justify-start w-full" onClick={() => handleInsertField(id)}>
                            <span className="flex items-center gap-2">
                              {field?.name || id}
                              {field?.is_default && (
                                <span className="text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">Default</span>
                              )}
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default ConfigurationsEdit; 