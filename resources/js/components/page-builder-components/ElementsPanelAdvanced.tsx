import React, { useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import Resizer from '@/components/page-builder-components/Resizer';
import { basicComponents, ComponentElement } from './components/BasicComponents';
import { generalComponents } from './components/GeneralComponents';
import { formComponents } from './components/FormComponents';
import { proComponents } from './components/ProComponents';
import { themeComponents } from './components/ThemeComponents';
import { productComponents } from './components/ProductComponents';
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
    'Layout Containers': true,
    'Grid Systems': false,
    'Flex Layout': false,
    'Basic Elements': false,
    'General': false,
    'Form': false,
    'Pro': false,
    'Theme': false,
    ...(productFeaturesEnabled && { 'Product Elements': false })
  });

  const allComponents = [
    ...containerComponents,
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
    setExpandedCategories(prev => {
      // Accordion behavior - only one category can be open at a time
      const newExpanded: Record<string, boolean> = {};
      
      // Close all categories first
      Object.keys(prev).forEach(key => {
        newExpanded[key] = false;
      });
      
      // If the clicked category was not expanded, expand it
      if (!prev[category]) {
        newExpanded[category] = true;
      }
      
      return newExpanded;
    });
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

    // Check if sidebar is compact
    const isCompact = width < 300;

    return (
      <div
        key={uniqueKey}
        draggable
        onDragStart={(e) => handleElementDragStart(e, component)}
        onClick={() => handleElementClick(component)}
        className={`
          group relative cursor-pointer transition-all duration-200 ease-out
          bg-white hover:bg-blue-50 dark:bg-gray-800 dark:hover:bg-blue-900/20
          border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600
          rounded-lg hover:shadow-lg active:scale-95
          ${isCompact ? 'p-2 min-h-[50px]' : 'p-2.5 min-h-[55px]'}
        `}
      >
        {/* Modern card layout */}
        <div className="flex items-center h-full space-x-2">
          {/* Icon container */}
          <div className={`
            flex-shrink-0 flex items-center justify-center rounded-lg
            bg-gradient-to-br from-blue-500/10 to-purple-500/10 
            group-hover:from-blue-500/20 group-hover:to-purple-500/20
            transition-all duration-200
            ${isCompact ? 'w-7 h-7' : 'w-8 h-8'}
          `}>
            <IconComponent className={`
              text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300
              transition-colors duration-200
              ${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'}
            `} />
          </div>
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className={`
              font-medium text-gray-900 dark:text-gray-100 leading-tight
              group-hover:text-blue-900 dark:group-hover:text-blue-100
              transition-colors duration-200 truncate
              ${isCompact ? 'text-xs' : 'text-sm'}
            `}>
              {component.name}
            </h3>
            {!isCompact && (
              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 leading-tight mt-0.5 truncate">
                {component.description}
              </p>
            )}
          </div>
        </div>
        
        {/* Subtle hover gradient */}
        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/0 to-purple-500/0 group-hover:from-blue-500/5 group-hover:to-purple-500/5 transition-all duration-200 pointer-events-none" />
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200 relative pr-3" style={{ width }}>
      {/* Search */}
      <div className="p-3 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search elements..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white hover:bg-gray-50 transition-colors"
          />
        </div>
      </div>

      {/* Elements */}
      <div className="flex-1 overflow-y-auto">
        {filteredComponents ? (
          // Search results
          <div className="p-3">
            <div className="text-sm text-gray-500 mb-3">
              {filteredComponents.length} result{filteredComponents.length !== 1 ? 's' : ''} found
            </div>
            <div className={`grid gap-2 ${
              width < 250 ? 'grid-cols-1' : 
              width < 320 ? 'grid-cols-2' : 
              'grid-cols-3'
            }`}>
              {filteredComponents.map((component, index) => renderComponent(component, index))}
            </div>
          </div>
        ) : (
          // Categories with accordion behavior and animations
          <div className="p-3 space-y-2">
            {Object.entries(componentsByCategory).map(([category, components]) => (
              <div key={category} className="border border-gray-200 rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleCategory(category)}
                  className="flex items-center justify-between w-full p-3 text-left text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 transition-colors duration-200"
                >
                  <div className="flex items-center">
                    <span>{category}</span>
                    <span className="ml-2 text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
                      {components.length}
                    </span>
                  </div>
                  <div className={`transform transition-transform duration-200 ${expandedCategories[category] ? 'rotate-180' : ''}`}>
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                {/* Animated collapsible content */}
                <div 
                  className={`transition-all duration-300 ease-in-out overflow-hidden ${
                    expandedCategories[category] 
                      ? 'max-h-[2000px] opacity-100' 
                      : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className={`p-2.5 bg-white border-t border-gray-100 grid gap-1.5 ${
                    width < 250 ? 'grid-cols-1' : 
                    width < 320 ? 'grid-cols-2' : 
                    'grid-cols-3'
                  }`}>
                    {components.map((component: ComponentElement, index: number) => renderComponent(component, index))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-500 text-center">
          <div className="font-medium">Drag to canvas or click to add</div>
          <div className="mt-0.5 text-gray-400">
            {allComponents.length} elements • All free to use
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
