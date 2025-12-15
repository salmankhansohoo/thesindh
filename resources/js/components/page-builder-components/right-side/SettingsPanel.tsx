import React, { useState } from 'react';
import { 
  Layout, 
  Palette, 
  Type, 
  Image, 
  Settings, 
  Code2, 
  Eye, 
  EyeOff,
  Copy,
  Trash2,
  Move,
  Lock,
  Unlock,
  ChevronDown,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Layers,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Link,
  Unlink,
  List,
  ListOrdered,
  Quote,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  FileText,
  Square,
  Grid3X3,
  Columns,
  Rows,
  ArrowUp,
  ArrowDown,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight,
  Zap,
  Droplets,
  Sun,
  Moon,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import Resizer from '@/components/page-builder-components/Resizer';

// Utility function to get user-friendly element names
const getFriendlyElementName = (elementType: string): string => {
  const friendlyNames: Record<string, string> = {
    'container': 'Container',
    'section': 'Section',
    'row': 'Row',
    'column': 'Column',
    'grid-container': 'Grid Container',
    'grid-item': 'Grid Item',
    'flex-container': 'Flex Container',
    'flex-item': 'Flex Item',
    'heading': 'Heading',
    'text': 'Text',
    'paragraph': 'Paragraph',
    'button': 'Button',
    'image': 'Image',
    'video': 'Video',
    'link': 'Link',
    'list': 'List',
    'divider': 'Divider',
    'spacer': 'Spacer',
    'icon': 'Icon',
    'form': 'Form',
    'input': 'Input',
    'textarea': 'Textarea',
    'select': 'Select',
    'checkbox': 'Checkbox',
    'radio': 'Radio',
    'card': 'Card',
    'modal': 'Modal',
    'tabs': 'Tabs',
    'accordion': 'Accordion',
    'slider': 'Slider',
    'gallery': 'Gallery',
    'testimonial': 'Testimonial',
    'pricing-table': 'Pricing Table',
    'countdown': 'Countdown',
    'progress-bar': 'Progress Bar',
    'social-icons': 'Social Icons',
    'map': 'Map',
    'embed': 'Embed',
    'html': 'HTML',
    'shortcode': 'Shortcode'
  };
  
  return friendlyNames[elementType] || elementType.charAt(0).toUpperCase() + elementType.slice(1);
};

interface SettingsPanelProps {
  selectedElement?: any;
  onSettingsChange?: (id: string, settings: any) => void;
  width?: number;
  onWidthChange?: (width: number) => void;
}

export default function SettingsPanel({ 
  selectedElement, 
  onSettingsChange,
  width = 320,
  onWidthChange 
}: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState<string | null>('display');

  const toggleSection = (section: string) => {
    // Accordion behavior - only one section can be open at a time
    setActiveSection(activeSection === section ? null : section);
  };

  const isExpanded = (section: string) => activeSection === section;

  const handleSettingChange = (key: string, value: any) => {
    if (selectedElement && onSettingsChange) {
      const updatedSettings = {
        ...selectedElement.settings,
        [key]: value
      };
      onSettingsChange(selectedElement.id, updatedSettings);
    }
  };

  const handlePaddingChange = (side: string, value: string) => {
    if (selectedElement && onSettingsChange) {
      const currentPadding = selectedElement.settings.padding || {};
      const updatedPadding = {
        ...currentPadding,
        [side]: parseInt(value) || 0
      };
      const updatedSettings = {
        ...selectedElement.settings,
        padding: updatedPadding
      };
      onSettingsChange(selectedElement.id, updatedSettings);
    }
  };

  const handleMarginChange = (side: string, value: string) => {
    if (selectedElement && onSettingsChange) {
      const currentMargin = selectedElement.settings.margin || {};
      const updatedMargin = {
        ...currentMargin,
        [side]: parseInt(value) || 0
      };
      const updatedSettings = {
        ...selectedElement.settings,
        margin: updatedMargin
      };
      onSettingsChange(selectedElement.id, updatedSettings);
    }
  };

  const handleContentChange = (key: string, value: any) => {
    if (selectedElement && onSettingsChange) {
      const updatedContent = {
        ...selectedElement.content,
        [key]: value
      };
      const updatedSettings = {
        ...selectedElement.settings,
        content: updatedContent
      };
      onSettingsChange(selectedElement.id, updatedSettings);
    }
  };

  const renderSpacingControl = (label: string, value: number, onChange: (value: string) => void) => (
    <div className="flex items-center space-x-2">
      <input
        type="number"
        value={value || 0}
        onChange={(e) => onChange(e.target.value)}
        className="w-16 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
        min="0"
      />
      <span className="text-xs text-gray-500">px</span>
    </div>
  );

  const renderColorControl = (label: string, value: string, onChange: (value: string) => void) => (
    <div className="flex items-center space-x-2">
      <input
        type="color"
        value={value || '#000000'}
        onChange={(e) => onChange(e.target.value)}
        className="w-8 h-8 border border-gray-300 dark:border-neutral-600 rounded cursor-pointer"
      />
      <input
        type="text"
        value={value || '#000000'}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700 font-mono"
        placeholder="#000000"
      />
    </div>
  );

  const renderTypographyControls = () => {
    if (!selectedElement?.elementType || !['heading', 'paragraph', 'text', 'button'].includes(selectedElement.elementType)) {
      return null;
    }

    return (
      <div className="space-y-4">
        {/* Text Content */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Text Content
          </label>
          <textarea
            rows={3}
            value={selectedElement?.content?.text || selectedElement?.settings?.content?.text || ''}
            onChange={(e) => handleContentChange('text', e.target.value)}
            className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700 resize-none"
            placeholder="Enter text content..."
          />
        </div>

        {/* Font Size */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Font Size
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              value={selectedElement?.settings?.fontSize || 16}
              onChange={(e) => handleSettingChange('fontSize', parseInt(e.target.value) || 16)}
              className="w-20 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
              min="8"
              max="72"
            />
            <span className="text-xs text-gray-500">px</span>
          </div>
        </div>

        {/* Font Weight */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Font Weight
          </label>
          <select
            value={selectedElement?.settings?.fontWeight || 'normal'}
            onChange={(e) => handleSettingChange('fontWeight', e.target.value)}
            className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
          >
            <option value="100">Thin (100)</option>
            <option value="200">Extra Light (200)</option>
            <option value="300">Light (300)</option>
            <option value="400">Normal (400)</option>
            <option value="500">Medium (500)</option>
            <option value="600">Semi Bold (600)</option>
            <option value="700">Bold (700)</option>
            <option value="800">Extra Bold (800)</option>
            <option value="900">Black (900)</option>
          </select>
        </div>

        {/* Line Height */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Line Height
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              step="0.1"
              value={selectedElement?.settings?.lineHeight || 1.5}
              onChange={(e) => handleSettingChange('lineHeight', parseFloat(e.target.value) || 1.5)}
              className="w-20 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
              min="0.5"
              max="3"
            />
            <span className="text-xs text-gray-500">em</span>
          </div>
        </div>

        {/* Text Color */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Text Color
          </label>
          {renderColorControl('Text Color', selectedElement?.settings?.color || '#000000', (value) => handleSettingChange('color', value))}
        </div>

        {/* Text Alignment */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Text Alignment
          </label>
          <div className="flex space-x-1">
            {[
              { value: 'left', icon: AlignLeft },
              { value: 'center', icon: AlignCenter },
              { value: 'right', icon: AlignRight },
              { value: 'justify', icon: AlignJustify }
            ].map(({ value, icon: Icon }) => (
              <button
                key={value}
                onClick={() => handleSettingChange('textAlign', value)}
                className={`p-2 rounded border ${
                  selectedElement?.settings?.textAlign === value
                    ? 'bg-blue-100 border-blue-500 text-blue-600'
                    : 'bg-white dark:bg-neutral-700 border-gray-300 dark:border-neutral-600 text-gray-600 dark:text-gray-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>

        {/* Text Decoration */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Text Decoration
          </label>
          <div className="flex space-x-1">
            {[
              { value: 'none', label: 'None' },
              { value: 'underline', label: 'Underline' },
              { value: 'line-through', label: 'Strikethrough' }
            ].map(({ value, label }) => (
              <button
                key={value}
                onClick={() => handleSettingChange('textDecoration', value)}
                className={`px-3 py-1 text-xs rounded border ${
                  selectedElement?.settings?.textDecoration === value
                    ? 'bg-blue-100 border-blue-500 text-blue-600'
                    : 'bg-white dark:bg-neutral-700 border-gray-300 dark:border-neutral-600 text-gray-600 dark:text-gray-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderFlexGridSettings = () => {
    const display = selectedElement?.settings?.display;
    
    if (display === 'flex') {
      return (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Flex Direction
            </label>
            <select
              value={selectedElement?.settings?.flexDirection || 'row'}
              onChange={(e) => handleSettingChange('flexDirection', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="row">Row</option>
              <option value="column">Column</option>
              <option value="row-reverse">Row Reverse</option>
              <option value="column-reverse">Column Reverse</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Justify Content
            </label>
            <select
              value={selectedElement?.settings?.justifyContent || 'flex-start'}
              onChange={(e) => handleSettingChange('justifyContent', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="flex-start">Start</option>
              <option value="center">Center</option>
              <option value="flex-end">End</option>
              <option value="space-between">Space Between</option>
              <option value="space-around">Space Around</option>
              <option value="space-evenly">Space Evenly</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Align Items
            </label>
            <select
              value={selectedElement?.settings?.alignItems || 'stretch'}
              onChange={(e) => handleSettingChange('alignItems', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="stretch">Stretch</option>
              <option value="flex-start">Start</option>
              <option value="center">Center</option>
              <option value="flex-end">End</option>
              <option value="baseline">Baseline</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Flex Wrap
            </label>
            <select
              value={selectedElement?.settings?.flexWrap || 'nowrap'}
              onChange={(e) => handleSettingChange('flexWrap', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="nowrap">No Wrap</option>
              <option value="wrap">Wrap</option>
              <option value="wrap-reverse">Wrap Reverse</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Gap
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={selectedElement?.settings?.gap || 0}
                onChange={(e) => handleSettingChange('gap', parseInt(e.target.value) || 0)}
                className="w-20 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
                min="0"
              />
              <span className="text-xs text-gray-500">px</span>
            </div>
          </div>
        </div>
      );
    }

    if (display === 'grid') {
      return (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Grid Template Columns
            </label>
            <select
              value={selectedElement?.settings?.gridTemplateColumns || '1fr'}
              onChange={(e) => handleSettingChange('gridTemplateColumns', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="1fr">1 Column</option>
              <option value="repeat(2, 1fr)">2 Columns</option>
              <option value="repeat(3, 1fr)">3 Columns</option>
              <option value="repeat(4, 1fr)">4 Columns</option>
              <option value="repeat(6, 1fr)">6 Columns</option>
              <option value="repeat(12, 1fr)">12 Columns</option>
              <option value="auto">Auto</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Grid Template Rows
            </label>
            <select
              value={selectedElement?.settings?.gridTemplateRows || 'auto'}
              onChange={(e) => handleSettingChange('gridTemplateRows', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="auto">Auto</option>
              <option value="1fr">1 Row</option>
              <option value="repeat(2, 1fr)">2 Rows</option>
              <option value="repeat(3, 1fr)">3 Rows</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Gap
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Row Gap</label>
                <input
                  type="number"
                  value={selectedElement?.settings?.rowGap || 0}
                  onChange={(e) => handleSettingChange('rowGap', parseInt(e.target.value) || 0)}
                  className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Column Gap</label>
                <input
                  type="number"
                  value={selectedElement?.settings?.columnGap || 0}
                  onChange={(e) => handleSettingChange('columnGap', parseInt(e.target.value) || 0)}
                  className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
                  min="0"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Justify Items
            </label>
            <select
              value={selectedElement?.settings?.justifyItems || 'stretch'}
              onChange={(e) => handleSettingChange('justifyItems', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="stretch">Stretch</option>
              <option value="start">Start</option>
              <option value="center">Center</option>
              <option value="end">End</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Align Items
            </label>
            <select
              value={selectedElement?.settings?.alignItems || 'stretch'}
              onChange={(e) => handleSettingChange('alignItems', e.target.value)}
              className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700"
            >
              <option value="stretch">Stretch</option>
              <option value="start">Start</option>
              <option value="center">Center</option>
              <option value="end">End</option>
            </select>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <aside
      className="h-full bg-white dark:bg-neutral-900 border-l border-gray-200 dark:border-neutral-800 shadow-lg flex flex-col overflow-hidden relative"
      style={{ width }}
    >
      {/* Resizer */}
      {onWidthChange && (
        <Resizer
          position="left"
          onResize={onWidthChange}
          minWidth={300}
          maxWidth={600}
          defaultWidth={width}
          storageKey="page-builder-right-sidebar-width"
        />
      )}

      {/* Header */}
      <div className="panel-header p-3 border-b border-gray-200 dark:border-neutral-700">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
          {selectedElement ? `Edit ${getFriendlyElementName(selectedElement.elementType)}` : 'Settings'}
        </h2>
        {selectedElement && (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {getFriendlyElementName(selectedElement.elementType)} Element
          </div>
        )}
      </div>

      {/* Settings Content */}
      <div className="settings-content flex-1 overflow-y-auto p-3 relative z-10">
        {!selectedElement ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 bg-gray-100 dark:bg-neutral-700 rounded-full flex items-center justify-center mx-auto mb-2">
              <Settings className="h-4 w-4 text-gray-400" />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Select an element to edit its settings
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Display Panel */}
            <div className="rounded border border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800 overflow-hidden">
              <button
                onClick={() => toggleSection('display')}
                className="w-full flex items-center justify-between px-3 py-2 text-left focus:outline-none hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors rounded-t"
              >
                <span className="text-xs font-semibold text-gray-900 dark:text-white">Display</span>
                <div className={`transform transition-transform duration-200 ${isExpanded('display') ? 'rotate-180' : ''}`}>
                  <ChevronDown className="h-3 w-3" />
                </div>
              </button>
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  isExpanded('display') 
                    ? 'max-h-[500px] opacity-100' 
                    : 'max-h-0 opacity-0'
                }`}
              >
                <div className="px-3 pb-2 pt-1 space-y-2 text-xs border-t border-gray-100 dark:border-neutral-700">
                  <label className="block mb-1">Display</label>
                  <select 
                    className="w-full border border-gray-300 dark:border-neutral-600 rounded px-1 py-1 bg-white dark:bg-neutral-700 text-xs"
                    value={selectedElement?.settings?.display || 'block'}
                    onChange={(e) => handleSettingChange('display', e.target.value)}
                  >
                    <option value="block">Block</option>
                    <option value="inline">Inline</option>
                    <option value="flex">Flex</option>
                    <option value="grid">Grid</option>
                  </select>
                  {renderFlexGridSettings()}
                </div>
              </div>
            </div>

            {/* Spacing Panel */}
            <div className="rounded border border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800 overflow-hidden">
              <button
                onClick={() => toggleSection('spacing')}
                className="w-full flex items-center justify-between px-3 py-2 text-left focus:outline-none hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors rounded-t"
              >
                <span className="text-xs font-semibold text-gray-900 dark:text-white">Spacing</span>
                <div className={`transform transition-transform duration-200 ${isExpanded('spacing') ? 'rotate-180' : ''}`}>
                  <ChevronDown className="h-3 w-3" />
                </div>
              </button>
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  isExpanded('spacing') 
                    ? 'max-h-[500px] opacity-100' 
                    : 'max-h-0 opacity-0'
                }`}
              >
                <div className="px-3 pb-2 pt-1 space-y-2 text-xs border-t border-gray-100 dark:border-neutral-700">
                  <label className="block mb-1">Padding</label>
                  <div className="grid grid-cols-4 gap-1 mb-2">
                    {['top', 'right', 'bottom', 'left'].map(side => (
                      <input
                        key={side}
                        type="number"
                        value={selectedElement?.settings?.padding?.[side] || 0}
                        onChange={e => handlePaddingChange(side, e.target.value)}
                        className="w-full border border-gray-300 dark:border-neutral-600 rounded px-1 py-1 text-xs"
                        placeholder={side.charAt(0).toUpperCase()}
                        min="0"
                      />
                    ))}
                  </div>
                  <label className="block mb-1">Margin</label>
                  <div className="grid grid-cols-4 gap-1">
                    {['top', 'right', 'bottom', 'left'].map(side => (
                      <input
                        key={side}
                        type="number"
                        value={selectedElement?.settings?.margin?.[side] || 0}
                        onChange={e => handleMarginChange(side, e.target.value)}
                        className="w-full border border-gray-300 dark:border-neutral-600 rounded px-1 py-1 text-xs"
                        placeholder={side.charAt(0).toUpperCase()}
                        min="0"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Background Panel */}
            <div className="rounded border border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800 overflow-hidden">
              <button
                onClick={() => toggleSection('background')}
                className="w-full flex items-center justify-between px-3 py-2 text-left focus:outline-none hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors rounded-t"
              >
                <span className="text-xs font-semibold text-gray-900 dark:text-white">Background</span>
                <div className={`transform transition-transform duration-200 ${isExpanded('background') ? 'rotate-180' : ''}`}>
                  <ChevronDown className="h-3 w-3" />
                </div>
              </button>
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  isExpanded('background') 
                    ? 'max-h-[500px] opacity-100' 
                    : 'max-h-0 opacity-0'
                }`}
              >
                <div className="px-3 pb-2 pt-1 space-y-2 text-xs border-t border-gray-100 dark:border-neutral-700">
                  <label className="block mb-1">Background Color</label>
                  {renderColorControl('Background Color', selectedElement?.settings?.backgroundColor || '#ffffff', (value) => handleSettingChange('backgroundColor', value))}
                </div>
              </div>
            </div>

            {/* Border Panel */}
            <div className="rounded border border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800 overflow-hidden">
              <button
                onClick={() => toggleSection('border')}
                className="w-full flex items-center justify-between px-3 py-2 text-left focus:outline-none hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors rounded-t"
              >
                <span className="text-xs font-semibold text-gray-900 dark:text-white">Border</span>
                <div className={`transform transition-transform duration-200 ${isExpanded('border') ? 'rotate-180' : ''}`}>
                  <ChevronDown className="h-3 w-3" />
                </div>
              </button>
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  isExpanded('border') 
                    ? 'max-h-[500px] opacity-100' 
                    : 'max-h-0 opacity-0'
                }`}
              >
                <div className="px-3 pb-2 pt-1 space-y-2 text-xs border-t border-gray-100 dark:border-neutral-700">
                  <label className="block mb-1">Border Width</label>
                  <input
                    type="number"
                    value={selectedElement?.settings?.borderWidth || 0}
                    onChange={e => handleSettingChange('borderWidth', e.target.value)}
                    className="w-full border border-gray-300 dark:border-neutral-600 rounded px-1 py-1 text-xs mb-2"
                    min="0"
                  />
                  <label className="block mb-1">Border Color</label>
                  {renderColorControl('Border Color', selectedElement?.settings?.borderColor || '#000000', (value) => handleSettingChange('borderColor', value))}
                  <label className="block mb-1">Border Radius</label>
                  <input
                    type="number"
                    value={selectedElement?.settings?.borderRadius || 0}
                    onChange={e => handleSettingChange('borderRadius', e.target.value)}
                    className="w-full border border-gray-300 dark:border-neutral-600 rounded px-1 py-1 text-xs"
                    min="0"
                  />
                </div>
              </div>
            </div>

            {/* Typography Panel */}
            {selectedElement?.elementType && ['heading', 'paragraph', 'text', 'button'].includes(selectedElement.elementType) && (
              <div className="rounded border border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800 overflow-hidden">
                <button
                  onClick={() => toggleSection('typography')}
                  className="w-full flex items-center justify-between px-3 py-2 text-left focus:outline-none hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors rounded-t"
                >
                  <span className="text-xs font-semibold text-gray-900 dark:text-white">Typography</span>
                  <div className={`transform transition-transform duration-200 ${isExpanded('typography') ? 'rotate-180' : ''}`}>
                    <ChevronDown className="h-3 w-3" />
                  </div>
                </button>
                <div 
                  className={`transition-all duration-300 ease-in-out overflow-hidden ${
                    isExpanded('typography') 
                      ? 'max-h-[500px] opacity-100' 
                      : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="px-3 pb-2 pt-1 space-y-2 text-xs border-t border-gray-100 dark:border-neutral-700">
                    {renderTypographyControls()}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
} 