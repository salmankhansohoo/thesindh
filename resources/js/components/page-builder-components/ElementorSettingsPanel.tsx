import React, { useState, useEffect } from 'react';
import {
  Layout,
  Palette,
  Type,
  Image,
  Settings,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  RotateCcw,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
  Monitor,
  Smartphone,
  Tablet,
  MousePointer,
  Move,
  Square,
  Circle,
  Zap,
  Link,
  Shield,
  Globe,
  Layers,
  Grid3X3,
  Columns,
  Rows,
  MoreHorizontal,
  Paintbrush,
  Ruler,
  Target,
  Filter,
  Sun,
  Moon,
  FileText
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

interface CanvasElement {
  id: string;
  type: string;
  elementType: string;
  content: any;
  settings: any;
  children?: CanvasElement[];
  isVisible: boolean;
  isSelected: boolean;
}

interface ElementorSettingsPanelProps {
  selectedElement?: CanvasElement;
  onSettingsChange?: (id: string, settings: any) => void;
  onContentChange?: (id: string, content: any) => void;
  width?: number;
  onWidthChange?: (width: number) => void;
}

export default function ElementorSettingsPanel({
  selectedElement,
  onSettingsChange,
  onContentChange,
  width = 350,
  onWidthChange
}: ElementorSettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['content', 'style']));
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const toggleSection = (section: string) => {
    const newOpenSections = new Set(openSections);
    if (newOpenSections.has(section)) {
      newOpenSections.delete(section);
    } else {
      newOpenSections.add(section);
    }
    setOpenSections(newOpenSections);
  };

  const handleSettingChange = (key: string, value: any) => {
    if (selectedElement && onSettingsChange) {
      const updatedSettings = {
        ...selectedElement.settings,
        [key]: value
      };
      onSettingsChange(selectedElement.id, updatedSettings);
    }
  };

  const handleContentChange = (key: string, value: any) => {
    console.log('=== SETTINGS PANEL CONTENT CHANGE ===');
    console.log('Element:', selectedElement?.id, selectedElement?.elementType);
    console.log('Key:', key, 'Value:', value);
    console.log('onContentChange function:', onContentChange);
    
    if (selectedElement && onContentChange) {
      const updatedContent = {
        ...selectedElement.content,
        [key]: value
      };
      console.log('Updated content:', updatedContent);
      onContentChange(selectedElement.id, updatedContent);
    } else {
      console.warn('Missing selectedElement or onContentChange callback');
    }
  };

  const handleSpacingChange = (type: 'margin' | 'padding', side: string, value: string) => {
    if (selectedElement && onSettingsChange) {
      const currentValue = selectedElement.settings[type] || {};
      // Allow empty string, handle "0" properly, and parse numbers correctly
      let parsedValue: number | string = value;
      if (value !== '' && !isNaN(Number(value))) {
        parsedValue = Number(value);
      }
      const updatedValue = {
        ...currentValue,
        [side]: parsedValue
      };
      handleSettingChange(type, updatedValue);
    }
  };

  const handleBorderChange = (property: string, value: any) => {
    if (selectedElement && onSettingsChange) {
      const currentBorder = selectedElement.settings.border || {};
      const updatedBorder = {
        ...currentBorder,
        [property]: value
      };
      handleSettingChange('border', updatedBorder);
    }
  };

  if (!selectedElement) {
    return (
      <div className="elementor-settings-panel h-full bg-white border-l border-gray-200" style={{ width }}>
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Settings</h3>
          </div>
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center text-gray-500">
              <Settings className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h4 className="text-lg font-medium mb-2">No Element Selected</h4>
              <p className="text-sm">Click on an element to edit its settings</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const renderContentTab = () => (
    <div className="space-y-4">
      {/* Element-specific content controls */}
      {selectedElement.elementType === 'heading' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
            <input
              type="text"
              value={selectedElement.content.text || ''}
              onChange={(e) => handleContentChange('text', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              placeholder="Enter heading text..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">HTML Tag</label>
            <select
              value={selectedElement.content.level || 'h2'}
              onChange={(e) => handleContentChange('level', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="h1">H1</option>
              <option value="h2">H2</option>
              <option value="h3">H3</option>
              <option value="h4">H4</option>
              <option value="h5">H5</option>
              <option value="h6">H6</option>
            </select>
          </div>
        </div>
      )}

      {selectedElement.elementType === 'text' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Text</label>
          <textarea
            value={selectedElement.content.text || ''}
            onChange={(e) => handleContentChange('text', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            rows={4}
            placeholder="Enter your text..."
          />
        </div>
      )}

      {selectedElement.elementType === 'button' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Button Text</label>
            <input
              type="text"
              value={selectedElement.content.text || ''}
              onChange={(e) => handleContentChange('text', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              placeholder="Click Me"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Link</label>
            <input
              type="url"
              value={selectedElement.content.url || ''}
              onChange={(e) => handleContentChange('url', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              placeholder="https://example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Link Target</label>
            <select
              value={selectedElement.content.target || '_self'}
              onChange={(e) => handleContentChange('target', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="_self">Same Window</option>
              <option value="_blank">New Window</option>
            </select>
          </div>
        </div>
      )}

      {selectedElement.elementType === 'image' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
            <input
              type="url"
              value={selectedElement.content.src || ''}
              onChange={(e) => handleContentChange('src', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              placeholder="https://example.com/image.jpg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Alt Text</label>
            <input
              type="text"
              value={selectedElement.content.alt || ''}
              onChange={(e) => handleContentChange('alt', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              placeholder="Image description"
            />
          </div>
        </div>
      )}
    </div>
  );

  const renderStyleTab = () => (
    <div className="space-y-6">
      {/* Typography */}
      {(selectedElement.elementType === 'heading' || selectedElement.elementType === 'text') && (
        <div className="border border-gray-200 rounded-lg">
          <button
            onClick={() => toggleSection('typography')}
            className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 rounded-t-lg"
          >
            <div className="flex items-center space-x-2">
              <Type className="h-4 w-4" />
              <span className="font-medium">Typography</span>
            </div>
            {openSections.has('typography') ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
          {openSections.has('typography') && (
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Font Size</label>
                <input
                  type="text"
                  value={selectedElement.settings.fontSize || ''}
                  onChange={(e) => handleSettingChange('fontSize', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="16px"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Font Weight</label>
                <select
                  value={selectedElement.settings.fontWeight || 'normal'}
                  onChange={(e) => handleSettingChange('fontWeight', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="normal">Normal</option>
                  <option value="bold">Bold</option>
                  <option value="lighter">Lighter</option>
                  <option value="100">100</option>
                  <option value="200">200</option>
                  <option value="300">300</option>
                  <option value="400">400</option>
                  <option value="500">500</option>
                  <option value="600">600</option>
                  <option value="700">700</option>
                  <option value="800">800</option>
                  <option value="900">900</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Text Color</label>
                <input
                  type="color"
                  value={selectedElement.settings.color || '#000000'}
                  onChange={(e) => handleSettingChange('color', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Text Align</label>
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
                      className={`p-2 border rounded ${
                        selectedElement.settings.textAlign === value
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Background */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('background')}
          className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 rounded-t-lg"
        >
          <div className="flex items-center space-x-2">
            <Palette className="h-4 w-4" />
            <span className="font-medium">Background</span>
          </div>
          {openSections.has('background') ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        {openSections.has('background') && (
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Background Color</label>
              <input
                type="color"
                value={selectedElement.settings.backgroundColor || '#ffffff'}
                onChange={(e) => handleSettingChange('backgroundColor', e.target.value)}
                className="w-full h-10 border border-gray-300 rounded-md"
              />
            </div>
          </div>
        )}
      </div>

      {/* Border */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('border')}
          className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 rounded-t-lg"
        >
          <div className="flex items-center space-x-2">
            <Square className="h-4 w-4" />
            <span className="font-medium">Border</span>
          </div>
          {openSections.has('border') ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        {openSections.has('border') && (
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Border Width</label>
              <input
                type="number"
                value={selectedElement.settings.border?.width || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  const numValue = value === '' ? 0 : Number(value);
                  handleBorderChange('width', numValue);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Border Style</label>
              <select
                value={selectedElement.settings.border?.style || 'solid'}
                onChange={(e) => handleBorderChange('style', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
                <option value="double">Double</option>
                <option value="groove">Groove</option>
                <option value="ridge">Ridge</option>
                <option value="inset">Inset</option>
                <option value="outset">Outset</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Border Color</label>
              <input
                type="color"
                value={selectedElement.settings.border?.color || '#000000'}
                onChange={(e) => handleBorderChange('color', e.target.value)}
                className="w-full h-10 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Border Radius</label>
              <input
                type="number"
                value={selectedElement.settings.borderRadius ? parseInt(selectedElement.settings.borderRadius) : ''}
                onChange={(e) => {
                  const value = e.target.value;
                  handleSettingChange('borderRadius', value === '' ? '0px' : `${value}px`);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                min="0"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderAdvancedTab = () => (
    <div className="space-y-6">
      {/* Layout */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('layout')}
          className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 rounded-t-lg"
        >
          <div className="flex items-center space-x-2">
            <Layout className="h-4 w-4" />
            <span className="font-medium">Layout</span>
          </div>
          {openSections.has('layout') ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        {openSections.has('layout') && (
          <div className="p-4 space-y-4">
            {/* Margin */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Margin</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Top"
                  value={selectedElement.settings.margin?.top || ''}
                  onChange={(e) => handleSpacingChange('margin', 'top', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <input
                  type="number"
                  placeholder="Right"
                  value={selectedElement.settings.margin?.right || ''}
                  onChange={(e) => handleSpacingChange('margin', 'right', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <input
                  type="number"
                  placeholder="Bottom"
                  value={selectedElement.settings.margin?.bottom || ''}
                  onChange={(e) => handleSpacingChange('margin', 'bottom', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <input
                  type="number"
                  placeholder="Left"
                  value={selectedElement.settings.margin?.left || ''}
                  onChange={(e) => handleSpacingChange('margin', 'left', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
              </div>
            </div>

            {/* Padding */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Padding</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Top"
                  value={selectedElement.settings.padding?.top || ''}
                  onChange={(e) => handleSpacingChange('padding', 'top', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <input
                  type="number"
                  placeholder="Right"
                  value={selectedElement.settings.padding?.right || ''}
                  onChange={(e) => handleSpacingChange('padding', 'right', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <input
                  type="number"
                  placeholder="Bottom"
                  value={selectedElement.settings.padding?.bottom || ''}
                  onChange={(e) => handleSpacingChange('padding', 'bottom', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <input
                  type="number"
                  placeholder="Left"
                  value={selectedElement.settings.padding?.left || ''}
                  onChange={(e) => handleSpacingChange('padding', 'left', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                />
              </div>
            </div>

            {/* Width & Height */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Width</label>
                <input
                  type="text"
                  value={selectedElement.settings.width || ''}
                  onChange={(e) => handleSettingChange('width', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="auto"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Height</label>
                <input
                  type="text"
                  value={selectedElement.settings.height || ''}
                  onChange={(e) => handleSettingChange('height', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="auto"
                />
              </div>
            </div>

            {/* Position */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
              <select
                value={selectedElement.settings.position || 'static'}
                onChange={(e) => handleSettingChange('position', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="static">Static</option>
                <option value="relative">Relative</option>
                <option value="absolute">Absolute</option>
                <option value="fixed">Fixed</option>
                <option value="sticky">Sticky</option>
              </select>
            </div>

            {/* Z-Index */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Z-Index</label>
              <input
                type="number"
                value={selectedElement.settings.zIndex || ''}
                onChange={(e) => handleSettingChange('zIndex', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="auto"
              />
            </div>
          </div>
        )}
      </div>

      {/* Visibility */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('visibility')}
          className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 hover:bg-gray-100 rounded-t-lg"
        >
          <div className="flex items-center space-x-2">
            <Eye className="h-4 w-4" />
            <span className="font-medium">Visibility</span>
          </div>
          {openSections.has('visibility') ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        {openSections.has('visibility') && (
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Display</label>
              <select
                value={selectedElement.settings.display || 'block'}
                onChange={(e) => handleSettingChange('display', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="block">Block</option>
                <option value="inline">Inline</option>
                <option value="inline-block">Inline Block</option>
                <option value="flex">Flex</option>
                <option value="grid">Grid</option>
                <option value="none">None</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Opacity</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={selectedElement.settings.opacity || 1}
                onChange={(e) => handleSettingChange('opacity', parseFloat(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-gray-500 mt-1">
                {Math.round((selectedElement.settings.opacity || 1) * 100)}%
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="elementor-settings-panel h-full bg-white dark:bg-neutral-800 border-l border-gray-200 dark:border-neutral-700 flex flex-col relative" style={{ width }}>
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
      <div className="flex-shrink-0 p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Edit Element</h3>
          <div className="flex space-x-1">
            <button
              onClick={() => setDevice('desktop')}
              className={`p-1 rounded ${device === 'desktop' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              onClick={() => setDevice('tablet')}
              className={`p-1 rounded ${device === 'tablet' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <Tablet className="h-4 w-4" />
            </button>
            <button
              onClick={() => setDevice('mobile')}
              className={`p-1 rounded ${device === 'mobile' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="text-sm text-gray-600 mb-4">
          {getFriendlyElementName(selectedElement.elementType)} Element
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {[
            { key: 'content', label: 'Content', icon: FileText },
            { key: 'style', label: 'Style', icon: Palette },
            { key: 'advanced', label: 'Advanced', icon: Settings }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as 'content' | 'style' | 'advanced')}
              className={`flex-1 px-3 py-2 text-xs font-medium border-b-2 ${
                activeTab === key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon className="h-3 w-3 mx-auto mb-1" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'content' && renderContentTab()}
        {activeTab === 'style' && renderStyleTab()}
        {activeTab === 'advanced' && renderAdvancedTab()}
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Element ID: {selectedElement.id.slice(-8)}</span>
          <div className="flex space-x-2">
            <button
              className="text-blue-600 hover:text-blue-800"
              title="Copy Element"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              className="text-red-600 hover:text-red-800"
              title="Delete Element"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
