import React, { useState } from 'react';
import { 
  Type, 
  Bold, 
  Italic, 
  Underline, 
  Strikethrough, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  AlignJustify,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  FileText,
  List,
  ListOrdered,
  Quote,
  Code,
  Link,
  Unlink,
  Palette,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  Move,
  Settings
} from 'lucide-react';

interface TypographyPanelProps {
  selectedElement?: any;
  onTypographyChange?: (settings: any) => void;
}

export default function TypographyPanel({ selectedElement, onTypographyChange }: TypographyPanelProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>(['text', 'font', 'spacing']);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const isExpanded = (section: string) => expandedSections.includes(section);

  return (
    <div className="h-full flex flex-col">
      {/* Panel Header */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Typography</h2>
        {selectedElement && (
          <p className="text-sm text-gray-500 mt-1">
            Text Settings
          </p>
        )}
      </div>

      {/* Typography Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-6">
          {/* Text Content */}
          <div>
            <button
              onClick={() => toggleSection('text')}
              className="flex items-center justify-between w-full text-left mb-3"
            >
              <div className="flex items-center space-x-2">
                <Type className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">Text Content</span>
              </div>
              {isExpanded('text') ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
            
            {isExpanded('text') && (
              <div className="space-y-3 pl-6">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text
                  </label>
                  <textarea 
                    rows={3}
                    placeholder="Enter your text..."
                    className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 resize-none"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    HTML Tag
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 text-xs">
                      <Heading1 className="h-3 w-3 mx-auto" />
                      H1
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 text-xs">
                      <Heading2 className="h-3 w-3 mx-auto" />
                      H2
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 text-xs">
                      <Heading3 className="h-3 w-3 mx-auto" />
                      H3
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 text-xs">
                      <FileText className="h-3 w-3 mx-auto" />
                      P
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 text-xs">
                      <List className="h-3 w-3 mx-auto" />
                      UL
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 text-xs">
                      <ListOrdered className="h-3 w-3 mx-auto" />
                      OL
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Font Settings */}
          <div>
            <button
              onClick={() => toggleSection('font')}
              className="flex items-center justify-between w-full text-left mb-3"
            >
              <div className="flex items-center space-x-2">
                <Type className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">Font</span>
              </div>
              {isExpanded('font') ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
            
            {isExpanded('font') && (
              <div className="space-y-3 pl-6">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Font Family
                  </label>
                  <select className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700">
                    <option>Arial, sans-serif</option>
                    <option>Helvetica, sans-serif</option>
                    <option>Times New Roman, serif</option>
                    <option>Georgia, serif</option>
                    <option>Courier New, monospace</option>
                    <option>Verdana, sans-serif</option>
                    <option>Trebuchet MS, sans-serif</option>
                    <option>Impact, sans-serif</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Font Size
                  </label>
                  <div className="flex items-center space-x-2">
                    <input type="number" min="8" max="72" defaultValue="16" className="flex-1 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1" />
                    <span className="text-xs text-gray-500">px</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Font Weight
                  </label>
                  <select className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700">
                    <option>Normal (400)</option>
                    <option>Light (300)</option>
                    <option>Medium (500)</option>
                    <option>Semi Bold (600)</option>
                    <option>Bold (700)</option>
                    <option>Extra Bold (800)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Line Height
                  </label>
                  <div className="flex items-center space-x-2">
                    <input type="number" min="0.5" max="3" step="0.1" defaultValue="1.5" className="flex-1 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1" />
                    <span className="text-xs text-gray-500">em</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Text Formatting */}
          <div>
            <button
              onClick={() => toggleSection('formatting')}
              className="flex items-center justify-between w-full text-left mb-3"
            >
              <div className="flex items-center space-x-2">
                <Bold className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">Formatting</span>
              </div>
              {isExpanded('formatting') ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
            
            {isExpanded('formatting') && (
              <div className="space-y-3 pl-6">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text Style
                  </label>
                  <div className="flex space-x-1">
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Bold">
                      <Bold className="h-4 w-4" />
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Italic">
                      <Italic className="h-4 w-4" />
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Underline">
                      <Underline className="h-4 w-4" />
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Strikethrough">
                      <Strikethrough className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text Align
                  </label>
                  <div className="flex space-x-1">
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Align Left">
                      <AlignLeft className="h-4 w-4" />
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Align Center">
                      <AlignCenter className="h-4 w-4" />
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Align Right">
                      <AlignRight className="h-4 w-4" />
                    </button>
                    <button className="p-2 border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700" title="Justify">
                      <AlignJustify className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text Transform
                  </label>
                  <select className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 bg-white dark:bg-neutral-700">
                    <option>None</option>
                    <option>Uppercase</option>
                    <option>Lowercase</option>
                    <option>Capitalize</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Text Color */}
          <div>
            <button
              onClick={() => toggleSection('color')}
              className="flex items-center justify-between w-full text-left mb-3"
            >
              <div className="flex items-center space-x-2">
                <Palette className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">Color</span>
              </div>
              {isExpanded('color') ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
            
            {isExpanded('color') && (
              <div className="space-y-3 pl-6">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text Color
                  </label>
                  <input type="color" className="w-full h-8 border border-gray-300 dark:border-neutral-600 rounded" />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Link Color
                  </label>
                  <input type="color" className="w-full h-8 border border-gray-300 dark:border-neutral-600 rounded" />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Hover Color
                  </label>
                  <input type="color" className="w-full h-8 border border-gray-300 dark:border-neutral-600 rounded" />
                </div>
              </div>
            )}
          </div>

          {/* Text Spacing */}
          <div>
            <button
              onClick={() => toggleSection('spacing')}
              className="flex items-center justify-between w-full text-left mb-3"
            >
              <div className="flex items-center space-x-2">
                <Move className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">Spacing</span>
              </div>
              {isExpanded('spacing') ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
            
            {isExpanded('spacing') && (
              <div className="space-y-3 pl-6">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Letter Spacing
                  </label>
                  <div className="flex items-center space-x-2">
                    <input type="range" min="-2" max="10" defaultValue="0" className="flex-1" />
                    <span className="text-xs text-gray-500 w-8">0px</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Word Spacing
                  </label>
                  <div className="flex items-center space-x-2">
                    <input type="range" min="-5" max="20" defaultValue="0" className="flex-1" />
                    <span className="text-xs text-gray-500 w-8">0px</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text Indent
                  </label>
                  <div className="flex items-center space-x-2">
                    <input type="number" min="0" max="100" defaultValue="0" className="flex-1 text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1" />
                    <span className="text-xs text-gray-500">px</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Advanced Text */}
          <div>
            <button
              onClick={() => toggleSection('advanced')}
              className="flex items-center justify-between w-full text-left mb-3"
            >
              <div className="flex items-center space-x-2">
                <Settings className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">Advanced</span>
              </div>
              {isExpanded('advanced') ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
            
            {isExpanded('advanced') && (
              <div className="space-y-3 pl-6">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Text Shadow
                  </label>
                  <input type="text" placeholder="0 1px 2px rgba(0,0,0,0.1)" className="w-full text-sm border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 font-mono" />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Custom CSS
                  </label>
                  <textarea 
                    rows={3}
                    placeholder="Enter custom CSS for text..."
                    className="w-full text-xs border border-gray-300 dark:border-neutral-600 rounded px-2 py-1 font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 