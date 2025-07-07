import React, { useState } from 'react';
import { Search, ChevronDown, ChevronRight } from 'lucide-react';
import Resizer from '@/components/page-builder-components/Resizer';
import { basicComponents, ComponentElement } from './components/BasicComponents';
import { generalComponents } from './components/GeneralComponents';
import { formComponents } from './components/FormComponents';
import { proComponents } from './components/ProComponents';
import { themeComponents } from './components/ThemeComponents';
import { productComponents } from './components/ProductComponents';
import { sectionComponents } from './components/SectionComponents';
import { containerComponents } from './components/ContainerComponents';

interface ElementData {
  type: string;
  elementType: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  isVisible: boolean;
  isSelected: boolean;
  id: string;
}

interface ElementsPanelProps {
  onElementDragStart?: (elementType: string, elementData: ElementData) => void;
  onElementAdd?: (elementType: string, elementData: ElementData) => void;
  width?: number;
  onWidthChange?: (width: number) => void;
  productFeaturesEnabled?: boolean;
}

export default function ElementsPanel({
  onElementDragStart,
  onElementAdd,
  width = 280,
  onWidthChange,
  productFeaturesEnabled = false
}: ElementsPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    Structure: true,
    Basic: true,
    General: false,
    Form: false,
    Pro: false,
    Theme: false,
    ...(productFeaturesEnabled && { 'Product Elements': false })
  });

  const allComponents = [
    ...containerComponents,
    ...sectionComponents,
    ...basicComponents,
    ...generalComponents,
    ...formComponents,
    ...proComponents,
    ...themeComponents,
    ...(productFeaturesEnabled ? productComponents : [])
  ];

  // Group components by category
  const componentsByCategory = allComponents.reduce((acc, component) => {
    if (!acc[component.category]) {
      acc[component.category] = [];
    }
    acc[component.category].push(component);
    return acc;
  }, {} as Record<string, ComponentElement[]>);

  // Filter components based on search term
  const filteredComponents = searchTerm
    ? allComponents.filter(component =>
        component.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        component.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : null;

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const handleElementDragStart = (e: React.DragEvent, component: ComponentElement) => {
    const elementData: ElementData = {
      type: component.id,
      elementType: component.id,
      content: component.defaultContent,
      settings: component.defaultSettings,
      isVisible: true,
      isSelected: false,
      id: `${component.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    e.dataTransfer.setData('application/json', JSON.stringify(elementData));
    if (onElementDragStart) {
      onElementDragStart(component.id, elementData);
    }
  };

  const handleElementClick = (component: ComponentElement) => {
    const elementData: ElementData = {
      type: component.id,
      elementType: component.id,
      content: component.defaultContent,
      settings: component.defaultSettings,
      isVisible: true,
      isSelected: false,
      id: `${component.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    if (onElementAdd) {
      onElementAdd(component.id, elementData);
    }
  };

  const renderComponent = (component: ComponentElement, index?: number) => {
    const IconComponent = component.icon;
    const uniqueKey = `${component.category}-${component.id}-${index || 0}`;

    return (
      <div
        key={uniqueKey}
        draggable
        onDragStart={(e) => handleElementDragStart(e, component)}
        onClick={() => handleElementClick(component)}
        className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-sm cursor-pointer transition-all duration-200 group"
      >
        <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg mr-3 group-hover:bg-blue-50 transition-colors">
          <IconComponent className="h-5 w-5 text-gray-600 group-hover:text-blue-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center">
            <h3 className="text-sm font-medium text-gray-900 truncate">
              {component.name}
            </h3>
            {component.isPro && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                Pro
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
            {component.description}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200" style={{ width }}>
      {/* Search */}
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search elements..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
        </div>
      </div>

      {/* Elements */}
      <div className="flex-1 overflow-y-auto">
        {filteredComponents ? (
          // Search results
          <div className="p-4">
            <div className="text-sm text-gray-500 mb-3">
              {filteredComponents.length} result{filteredComponents.length !== 1 ? 's' : ''} found
            </div>
            <div className="space-y-2">
              {filteredComponents.map((component, index) => renderComponent(component, index))}
            </div>
          </div>
        ) : (
          // Categories
          <div className="p-4 space-y-4">
            {Object.entries(componentsByCategory).map(([category, components]) => (
              <div key={category} className="space-y-2">
                <button
                  onClick={() => toggleCategory(category)}
                  className="flex items-center justify-between w-full p-2 text-left text-sm font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center">
                    <span>{category}</span>
                    <span className="ml-2 text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
                      {components.length}
                    </span>
                  </div>
                  {expandedCategories[category] ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                {expandedCategories[category] && (
                  <div className="space-y-2 pl-2">
                    {components.map((component: ComponentElement, index: number) => renderComponent(component, index))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-500 text-center">
          <div>Drag elements to canvas or click to add</div>
          <div className="mt-1">
            {allComponents.length} elements available
          </div>
        </div>
      </div>

      {/* Resizer */}
      {onWidthChange && (
        <Resizer
          position="right"
          onResize={onWidthChange}
          minWidth={200}
          maxWidth={400}
        />
      )}
    </div>
  );
}
