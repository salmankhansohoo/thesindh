import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, FolderOpen, FolderClosed, GripVertical, Settings, Rows, PlusCircle, Edit2, Eye, EyeOff } from 'lucide-react';
import { DragDropContext, Droppable, Draggable, DropResult, DroppableProvided, DraggableProvided, DraggableStateSnapshot } from '@hello-pangea/dnd';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';

interface ContainerSection {
  id: string;
  name: string;
  fieldIds: string[];
  className?: string;
  showName?: boolean;
}

interface ContainerRow {
  id: string;
  name?: string;
  sections: ContainerSection[];
  showName?: boolean;
}

interface FieldContainer {
  id: string;
  name: string;
  description?: string;
  rows: ContainerRow[];
  isCollapsible: boolean;
  isCollapsed: boolean;
  className?: string;
}

interface FieldContainerConfigProps {
  container_settings: FieldContainer[];
  oncontainer_settingsChange: (container_settings: FieldContainer[]) => void;
  availableFields: Array<{ id: string; name: string; api_id: string }>;
  className?: string;
}

export function FieldContainerConfig({ 
  container_settings, 
  onContainerSettingsChange, 
  availableFields, 
  className = '' 
}: FieldContainerConfigProps) {
  const { t } = useTranslation();
  const { prompt: promptDialog } = useConfirmDialog();
  const [newContainerName, setNewContainerName] = useState('');
  const [newSectionName, setNewSectionName] = useState('');
  const [newRowName, setNewRowName] = useState('');
  const [activeContainer, setActiveContainer] = useState<string | null>(null);
  const [sectionNameModal, setSectionNameModal] = useState<{
    isOpen: boolean;
    containerId: string;
    rowId: string;
  }>({
    isOpen: false,
    containerId: '',
    rowId: '',
  });
  const [rowNameModal, setRowNameModal] = useState<{
    isOpen: boolean;
    containerId: string;
    rowId: string;
    currentName?: string;
  }>({
    isOpen: false,
    containerId: '',
    rowId: '',
    currentName: '',
  });
  const [fieldSelectionModal, setFieldSelectionModal] = useState<{
    isOpen: boolean;
    containerId: string;
    rowId: string;
    sectionId: string;
  }>({
    isOpen: false,
    containerId: '',
    rowId: '',
    sectionId: '',
  });

  // Initialize with default container if none exist
  React.useEffect(() => {
    if (container_settings.length === 0) {
      const defaultContainer: FieldContainer = {
        id: `container_${Date.now()}`,
        name: 'Main Content',
        rows: [{
          id: `row_${Date.now()}`,
          name: 'Row 1',
          showName: true,
          sections: [{
            id: `section_${Date.now()}`,
            name: 'Column 1',
            fieldIds: [],
            showName: false,
          }]
        }],
        isCollapsible: true,
        isCollapsed: false,
      };
      onContainerSettingsChange([defaultContainer]);
    }
  }, [container_settings.length, onContainerSettingsChange]);

  const addContainer = () => {
    if (!newContainerName.trim()) return;
    
    const newContainer: FieldContainer = {
      id: `container_${Date.now()}`,
      name: newContainerName.trim(),
      rows: [{
        id: `row_${Date.now()}`,
        name: 'Row 1',
        showName: true,
        sections: [{
          id: `section_${Date.now()}`,
          name: 'Default Section',
          fieldIds: [],
          showName: false,
        }]
      }],
      isCollapsible: true,
      isCollapsed: false,
    };
    
    onContainerSettingsChange([...container_settings, newContainer]);
    setNewContainerName('');
  };

  const removeContainer = (containerId: string) => {
    onContainerSettingsChange(container_settings.filter(c => c.id !== containerId));
  };

  const updateContainer = (containerId: string, updates: Partial<FieldContainer>) => {
    onContainerSettingsChange(container_settings.map(c => 
      c.id === containerId ? { ...c, ...updates } : c
    ));
  };

  const addRowToContainer = (containerId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    const newRow: ContainerRow = {
      id: `row_${Date.now()}`,
      name: `Row ${container.rows.length + 1}`,
      showName: true,
      sections: [{
        id: `section_${Date.now()}`,
        name: 'New Section',
        fieldIds: [],
        showName: false,
      }]
    };

    updateContainer(containerId, {
      rows: [...container.rows, newRow]
    });
  };

  const removeRowFromContainer = (containerId: string, rowId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    updateContainer(containerId, {
      rows: container.rows.filter(r => r.id !== rowId)
    });
  };

  const updateRow = (containerId: string, rowId: string, updates: Partial<ContainerRow>) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    updateContainer(containerId, {
      rows: container.rows.map(r => 
        r.id === rowId ? { ...r, ...updates } : r
      )
    });
  };

  const addSectionToRow = (containerId: string, rowId: string) => {
    setSectionNameModal({
      isOpen: true,
      containerId,
      rowId,
    });
  };

  const setRowColumns = (containerId: string, rowId: string, columnCount: number) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    const row = container.rows.find(r => r.id === rowId);
    if (!row) return;

    // Create new sections based on column count
    const newSections: ContainerSection[] = [];
    for (let i = 0; i < columnCount; i++) {
      newSections.push({
        id: `section_${Date.now()}_${i}`,
        name: `Column ${i + 1}`,
        fieldIds: [],
        showName: false,
      });
    }

    updateContainer(containerId, {
      rows: container.rows.map(r => 
        r.id === rowId 
          ? { ...r, sections: newSections }
          : r
      )
    });
  };

  const openSectionNameModal = (containerId: string, rowId: string) => {
    setSectionNameModal({
      isOpen: true,
      containerId,
      rowId,
    });
  };

  const closeSectionNameModal = () => {
    setSectionNameModal({
      isOpen: false,
      containerId: '',
      rowId: '',
    });
    setNewSectionName('');
  };

  const openRowNameModal = (containerId: string, rowId: string, currentName?: string) => {
    setRowNameModal({
      isOpen: true,
      containerId,
      rowId,
      currentName,
    });
    setNewRowName(currentName || '');
  };

  const closeRowNameModal = () => {
    setRowNameModal({
      isOpen: false,
      containerId: '',
      rowId: '',
      currentName: '',
    });
    setNewRowName('');
  };

  const handleSectionNameSubmit = () => {
    if (!newSectionName.trim()) return;
    
    const { containerId, rowId } = sectionNameModal;
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    const row = container.rows.find(r => r.id === rowId);
    if (!row) return;

    const newSection: ContainerSection = {
      id: `section_${Date.now()}`,
      name: newSectionName.trim(),
      fieldIds: [],
      showName: false,
    };

    updateContainer(containerId, {
      rows: container.rows.map(r => 
        r.id === rowId 
          ? { ...r, sections: [...r.sections, newSection] }
          : r
      )
    });
    closeSectionNameModal();
  };

  const handleRowNameSubmit = () => {
    if (!newRowName.trim()) return;
    
    const { containerId, rowId } = rowNameModal;
    updateRow(containerId, rowId, { name: newRowName.trim() });
    closeRowNameModal();
  };

  const removeSectionFromRow = (containerId: string, rowId: string, sectionId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    updateContainer(containerId, {
      rows: container.rows.map(r => 
        r.id === rowId 
          ? { ...r, sections: r.sections.filter(s => s.id !== sectionId) }
          : r
      )
    });
  };

  const updateSection = (containerId: string, rowId: string, sectionId: string, updates: Partial<ContainerSection>) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    updateContainer(containerId, {
      rows: container.rows.map(r => 
        r.id === rowId 
          ? { 
              ...r, 
              sections: r.sections.map(s => 
                s.id === sectionId ? { ...s, ...updates } : s
              ) 
            }
          : r
      )
    });
  };

  const addFieldToSection = (containerId: string, rowId: string, sectionId: string, fieldId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    const row = container.rows.find(r => r.id === rowId);
    if (!row) return;

    const section = row.sections.find(s => s.id === sectionId);
    if (!section) return;

    updateSection(containerId, rowId, sectionId, {
      fieldIds: [...section.fieldIds, fieldId]
    });
  };

  const removeFieldFromSection = (containerId: string, rowId: string, sectionId: string, fieldId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return;

    const row = container.rows.find(r => r.id === rowId);
    if (!row) return;

    const section = row.sections.find(s => s.id === sectionId);
    if (!section) return;

    updateSection(containerId, rowId, sectionId, {
      fieldIds: section.fieldIds.filter(id => id !== fieldId)
    });
  };

  const getAvailableFieldsForSection = (containerId: string, rowId: string, sectionId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return availableFields;
    
    // Get all used field IDs from this container
    const usedFieldIds = new Set<string>();
    container.rows.forEach(row => {
      row.sections.forEach(section => {
        section.fieldIds.forEach(id => usedFieldIds.add(id));
      });
    });
    
    return availableFields.filter(field => !usedFieldIds.has(field.id));
  };

  const getSectionFieldNames = (containerId: string, rowId: string, sectionId: string) => {
    const container = container_settings.find(c => c.id === containerId);
    if (!container) return [];
    
    const row = container.rows.find(r => r.id === rowId);
    if (!row) return [];
    
    const section = row.sections.find(s => s.id === sectionId);
    if (!section) return [];
    
    return section.fieldIds.map(fieldId => 
      availableFields.find(f => f.id === fieldId)?.name || fieldId
    );
  };

  const getContainerFieldCount = (container: FieldContainer) => {
    return container.rows.reduce((total, row) => 
      total + row.sections.reduce((rowTotal, section) => 
        rowTotal + section.fieldIds.length, 0
      ), 0
    );
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    if (type === 'container') {
      const reorderedContainerSettings = Array.from(container_settings);
      const [removed] = reorderedContainerSettings.splice(source.index, 1);
      reorderedContainerSettings.splice(destination.index, 0, removed);
      onContainerSettingsChange(reorderedContainerSettings);
    } else if (type === 'row') {
      const containerId = source.droppableId;
      const container = container_settings.find(c => c.id === containerId);
      if (!container) return;

      const reorderedRows = Array.from(container.rows);
      const [removed] = reorderedRows.splice(source.index, 1);
      reorderedRows.splice(destination.index, 0, removed);
      updateContainer(containerId, { rows: reorderedRows });
    } else if (type === 'section') {
      const [containerId, rowId] = source.droppableId.split('|');
      const container = container_settings.find(c => c.id === containerId);
      if (!container) return;

      const row = container.rows.find(r => r.id === rowId);
      if (!row) return;

      const reorderedSections = Array.from(row.sections);
      const [removed] = reorderedSections.splice(source.index, 1);
      reorderedSections.splice(destination.index, 0, removed);
      
      updateContainer(containerId, {
        rows: container.rows.map(r => 
          r.id === rowId ? { ...r, sections: reorderedSections } : r
        )
      });
    }
  };

  const openFieldSelectionModal = (containerId: string, rowId: string, sectionId: string) => {
    setFieldSelectionModal({
      isOpen: true,
      containerId,
      rowId,
      sectionId,
    });
  };

  const closeFieldSelectionModal = () => {
    setFieldSelectionModal({
      isOpen: false,
      containerId: '',
      rowId: '',
      sectionId: '',
    });
  };

  const handleFieldSelection = (fieldId: string) => {
    const { containerId, rowId, sectionId } = fieldSelectionModal;
    addFieldToSection(containerId, rowId, sectionId, fieldId);
    closeFieldSelectionModal();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {container_settings.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <FolderClosed className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Initializing default container...</p>
        </div>
      )}

      {container_settings.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Field ContainerSettings</Label>
            <div className="flex items-center gap-2">
              <Input
                value={newContainerName}
                onChange={(e) => setNewContainerName(e.target.value)}
                placeholder="Container name..."
                className="w-48"
                onKeyPress={(e) => e.key === 'Enter' && addContainer()}
              />
              <Button type="button" size="sm" onClick={addContainer} disabled={!newContainerName.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="container_settings" type="container">
          {(provided: DroppableProvided) => (
            <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
              {container_settings.map((container, index) => (
                <Draggable key={container.id} draggableId={container.id} index={index}>
                  {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={`${snapshot.isDragging ? 'opacity-50' : ''}`}
                    >
                      <Card className="border-dashed">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div {...provided.dragHandleProps} className="cursor-grab">
                                <GripVertical className="h-4 w-4 text-muted-foreground" />
                              </div>
                              <FolderOpen className="h-4 w-4" />
                              <CardTitle className="text-base">{container.name}</CardTitle>
                              <Badge variant="outline">
                                {getContainerFieldCount(container)} fields
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setActiveContainer(activeContainer === container.id ? null : container.id)}
                              >
                                <Settings className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeContainer(container.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Container Settings */}
                          {activeContainer === container.id && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                              <div>
                                <Label className="text-xs">Description</Label>
                                <Input
                                  value={container.description || ''}
                                  onChange={(e) => updateContainer(container.id, { description: e.target.value })}
                                  placeholder="Optional description..."
                                  className="mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs">CSS Classes</Label>
                                <Input
                                  value={container.className || ''}
                                  onChange={(e) => updateContainer(container.id, { className: e.target.value })}
                                  placeholder="e.g., bg-muted p-4"
                                  className="mt-1"
                                />
                              </div>
                            </div>
                          )}

                          {/* Rows */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label className="text-sm font-medium">Rows</Label>
                              <Button type="button" size="sm" onClick={() => addRowToContainer(container.id)}>
                                <PlusCircle className="h-4 w-4 mr-2" />
                                Add Row
                              </Button>
                            </div>

                            <Droppable droppableId={container.id} type="row">
                              {(provided: DroppableProvided) => (
                                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                                  {container.rows.map((row, rowIndex) => (
                                    <Draggable key={row.id} draggableId={row.id} index={rowIndex}>
                                      {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
                                        <div
                                          ref={provided.innerRef}
                                          {...provided.draggableProps}
                                          className={`border rounded-lg p-3 ${snapshot.isDragging ? 'opacity-50' : ''}`}
                                        >
                                          <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                              <div {...provided.dragHandleProps} className="cursor-grab">
                                                <GripVertical className="h-3 w-3 text-muted-foreground" />
                                              </div>
                                              <Rows className="h-4 w-4" />
                                              <div className="flex items-center gap-2">
                                                <span className="font-medium text-sm">
                                                  {row.name || `Row ${rowIndex + 1}`}
                                                </span>
                                                <Button
                                                  type="button"
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => openRowNameModal(container.id, row.id, row.name)}
                                                  className="h-4 w-4 p-0"
                                                >
                                                  <Edit2 className="h-3 w-3" />
                                                </Button>
                                              </div>
                                              <Badge variant="outline" className="text-xs">
                                                {row.sections.length} columns, {row.sections.reduce((acc, s) => acc + s.fieldIds.length, 0)} fields
                                              </Badge>
                                            </div>
                                            <div className="flex items-center gap-2">
                                              {/* Row Name Visibility Toggle */}
                                              <div className="flex items-center gap-1">
                                                <Label className="text-xs">Show Row Name:</Label>
                                                <ModernToggle
                                                  checked={row.showName !== false}
                                                  onCheckedChange={(checked) => updateRow(container.id, row.id, { showName: checked })}
                                                  className="scale-75"
                                                />
                                              </div>
                                              {/* Column Count Control */}
                                              <div className="flex items-center gap-1">
                                                <Label className="text-xs">Columns:</Label>
                                                <select
                                                  value={row.sections.length}
                                                  onChange={(e) => setRowColumns(container.id, row.id, parseInt(e.target.value))}
                                                  className="text-xs border rounded px-1 py-0.5"
                                                >
                                                  {[1, 2, 3, 4, 5, 6].map(num => (
                                                    <option key={num} value={num}>{num}</option>
                                                  ))}
                                                </select>
                                              </div>
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => addSectionToRow(container.id, row.id)}
                                              >
                                                <Plus className="h-3 w-3" />
                                              </Button>
                                              {container.rows.length > 1 && (
                                                <Button
                                                  type="button"
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => removeRowFromContainer(container.id, row.id)}
                                                >
                                                  <Trash2 className="h-3 w-3" />
                                                </Button>
                                              )}
                                            </div>
                                          </div>

                                          {/* Sections in Row */}
                                          <Droppable droppableId={`${container.id}|${row.id}`} type="section">
                                            {(provided: DroppableProvided) => (
                                              <div {...provided.droppableProps} ref={provided.innerRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                {row.sections.map((section, sectionIndex) => (
                                                  <Draggable key={section.id} draggableId={section.id} index={sectionIndex}>
                                                    {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
                                                      <div
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                        className={`border rounded-lg p-3 ${snapshot.isDragging ? 'opacity-50' : ''} bg-muted/30`}
                                                      >
                                                        <div className="flex items-center justify-between mb-2">
                                                          <div className="flex items-center gap-2">
                                                            <div {...provided.dragHandleProps} className="cursor-grab">
                                                              <GripVertical className="h-3 w-3 text-muted-foreground" />
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                              <span className="font-medium text-sm">{section.name}</span>
                                                              <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={async () => {
                                                                  const newName = await promptDialog({ title: t('admin.dialogs.rename_column', 'Rename column'), label: t('admin.dialogs.column_name', 'Column name'), defaultValue: section.name, confirmLabel: t('admin.dialogs.rename', 'Rename') });
                                                                  if (newName !== null) {
                                                                    updateSection(container.id, row.id, section.id, { name: newName });
                                                                  }
                                                                }}
                                                                className="h-4 w-4 p-0"
                                                              >
                                                                <Edit2 className="h-3 w-3" />
                                                              </Button>
                                                            </div>
                                                            <Badge variant="outline" className="text-xs">{section.fieldIds.length} fields</Badge>
                                                          </div>
                                                          <div className="flex items-center gap-2">
                                                            {/* Column Name Visibility Toggle */}
                                                            <div className="flex items-center gap-1">
                                                              <ModernToggle
                                                                checked={section.showName === true}
                                                                onCheckedChange={(checked) => updateSection(container.id, row.id, section.id, { showName: checked })}
                                                                className="scale-75"
                                                              />
                                                              {section.showName ? (
                                                                <Eye className="h-3 w-3" />
                                                              ) : (
                                                                <EyeOff className="h-3 w-3" />
                                                              )}
                                                            </div>
                                                            <Button
                                                              type="button"
                                                              variant="ghost"
                                                              size="sm"
                                                              onClick={() => openFieldSelectionModal(container.id, row.id, section.id)}
                                                            >
                                                              <Plus className="h-3 w-3" />
                                                            </Button>
                                                            {row.sections.length > 1 && (
                                                              <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => removeSectionFromRow(container.id, row.id, section.id)}
                                                              >
                                                                <Trash2 className="h-3 w-3" />
                                                              </Button>
                                                            )}
                                                          </div>
                                                        </div>

                                                        {/* Section Fields */}
                                                        {section.fieldIds.length > 0 && (
                                                          <div className="space-y-2">
                                                            <Label className="text-xs">Fields in this column:</Label>
                                                            <div className="flex flex-wrap gap-1">
                                                              {getSectionFieldNames(container.id, row.id, section.id).map((fieldName, fieldIndex) => (
                                                                <Badge
                                                                  key={section.fieldIds[fieldIndex]}
                                                                  variant="secondary"
                                                                  className="text-xs"
                                                                >
                                                                  {fieldName}
                                                                  <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-4 w-4 p-0 ml-1 hover:bg-destructive hover:text-destructive-foreground"
                                                                    onClick={() => removeFieldFromSection(container.id, row.id, section.id, section.fieldIds[fieldIndex])}
                                                                  >
                                                                    <Trash2 className="h-3 w-3" />
                                                                  </Button>
                                                                </Badge>
                                                              ))}
                                                            </div>
                                                          </div>
                                                        )}
                                                        {section.fieldIds.length === 0 && (
                                                          <div className="text-center py-2 text-muted-foreground">
                                                            <p className="text-xs">No fields in this column</p>
                                                            <p className="text-xs">Click + to add fields</p>
                                                          </div>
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
                                      )}
                                    </Draggable>
                                  ))}
                                  {provided.placeholder}
                                </div>
                              )}
                            </Droppable>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {/* Field Selection Modal */}
      <Dialog open={fieldSelectionModal.isOpen} onOpenChange={closeFieldSelectionModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Field to Section</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Label>Select a field to add:</Label>
            <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto">
              {getAvailableFieldsForSection(
                fieldSelectionModal.containerId, 
                fieldSelectionModal.rowId, 
                fieldSelectionModal.sectionId
              ).map((field) => (
                <Button
                  key={field.id}
                  type="button"
                  variant="outline"
                  className="justify-start"
                  onClick={() => handleFieldSelection(field.id)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {field.name}
                  <span className="text-xs text-muted-foreground ml-2">({field.api_id})</span>
                </Button>
              ))}
              {getAvailableFieldsForSection(
                fieldSelectionModal.containerId, 
                fieldSelectionModal.rowId, 
                fieldSelectionModal.sectionId
              ).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  All fields are already assigned to this container
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Section Name Modal */}
      <Dialog open={sectionNameModal.isOpen} onOpenChange={closeSectionNameModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enter Section Name</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Label>Section Name:</Label>
            <Input
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
              placeholder="Enter section name..."
            />
          </div>
          <div className="flex justify-end">
            <Button type="button" size="sm" onClick={handleSectionNameSubmit}>
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Row Name Modal */}
      <Dialog open={rowNameModal.isOpen} onOpenChange={closeRowNameModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Row Name</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Label>Row Name:</Label>
            <Input
              value={newRowName}
              onChange={(e) => setNewRowName(e.target.value)}
              placeholder="Enter row name..."
            />
          </div>
          <div className="flex justify-end">
            <Button type="button" size="sm" onClick={handleRowNameSubmit}>
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default FieldContainerConfig; 