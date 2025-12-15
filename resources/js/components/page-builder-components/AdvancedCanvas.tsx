import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Eye,
  Copy,
  Trash2,
  ZoomIn,
  ZoomOut,
  Grid3x3,
  Layers,
  RotateCcw,
  MousePointer,
  Hand,
  Square,
  Plus,
  EyeOff
} from 'lucide-react';
import ComponentRenderer from './renderers/ComponentRenderer';

interface CanvasElement {
  id: string;
  type: 'container' | 'section' | 'element';
  elementType: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  children?: CanvasElement[];
  parentId?: string;
  isVisible: boolean;
  isSelected: boolean;
  position: { x: number; y: number };
  size: { width: number; height: number };
  rotation?: number;
  zIndex?: number;
}

interface CanvasProps {
  elements: CanvasElement[];
  onElementsChange: (elements: CanvasElement[]) => void;
  onElementSelect: (elementId: string) => void;
  selectedElementId?: string;
  contentType?: string;
  contentId?: number;
}

interface ViewportState {
  zoom: number;
  pan: { x: number; y: number };
  gridVisible: boolean;
  snapToGrid: boolean;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  elementId?: string;
}

interface SelectionBox {
  start: { x: number; y: number };
  end: { x: number; y: number };
  active: boolean;
}

const GRID_SIZE = 20;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3;

export default function AdvancedCanvas({
  elements,
  onElementsChange,
  onElementSelect,
  selectedElementId,
  contentType,
  contentId
}: CanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [viewport, setViewport] = useState<ViewportState>({
    zoom: 1,
    pan: { x: 0, y: 0 },
    gridVisible: true,
    snapToGrid: true
  });

  const [tool, setTool] = useState<'select' | 'pan'>('select');
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });
  const [selectionBox, setSelectionBox] = useState<SelectionBox>({
    start: { x: 0, y: 0 },
    end: { x: 0, y: 0 },
    active: false
  });
  const [multiSelection, setMultiSelection] = useState<string[]>([]);
  const [hoveredElementId, setHoveredElementId] = useState<string | null>(null);
  const [isDraggedOver, setIsDraggedOver] = useState(false);
  const [manualHeight, setManualHeight] = useState<number | null>(null); // For manual height adjustment

  // Local storage key based on content type and ID
  const storageKey = `pagebuilder_${contentType || 'default'}_${contentId || 'default'}`;

  // Load elements from localStorage on component mount
  useEffect(() => {
    const savedElements = localStorage.getItem(storageKey);
    if (savedElements) {
      try {
        const parsedElements = JSON.parse(savedElements);
        if (Array.isArray(parsedElements)) {
          onElementsChange(parsedElements);
        }
      } catch (error) {
        console.error('Error loading elements from localStorage:', error);
      }
    }
  }, [contentType, contentId, storageKey, onElementsChange]);

  // Save elements to localStorage whenever elements change
  useEffect(() => {
    if (Array.isArray(elements)) {
      if (elements.length > 0) {
        localStorage.setItem(storageKey, JSON.stringify(elements));
      } else {
        // Save empty state as well
        localStorage.setItem(storageKey, JSON.stringify([]));
      }
    }
  }, [elements, storageKey]);

  // Load manual height from localStorage
  useEffect(() => {
    const heightKey = `${storageKey}_height`;
    const savedHeight = localStorage.getItem(heightKey);
    if (savedHeight) {
      try {
        const height = parseInt(savedHeight);
        if (height >= 400) {
          setManualHeight(height);
        }
      } catch (error) {
        console.error('Error loading height from localStorage:', error);
      }
    }
  }, [storageKey]);

  // Save manual height to localStorage
  useEffect(() => {
    const heightKey = `${storageKey}_height`;
    if (manualHeight) {
      localStorage.setItem(heightKey, manualHeight.toString());
    } else {
      localStorage.removeItem(heightKey);
    }
  }, [manualHeight, storageKey]);

  // Performance optimization: memoize selected elements
  const selectedElements = useMemo(() => {
    if (!Array.isArray(elements)) return [];
    return elements.filter(el => multiSelection.includes(el.id) || el.id === selectedElementId);
  }, [elements, multiSelection, selectedElementId]);  // Calculate dynamic page height based on elements with proper default height
  const pageHeight = useMemo(() => {
    // If manual height is set, use it as the minimum
    if (manualHeight) {
      if (!Array.isArray(elements) || elements.length === 0) {
        return manualHeight;
      }

      const bottomMostElement = elements.reduce((maxBottom, element) => {
        const elementBottom = (element.position?.y || 0) + (element.size?.height || 0);
        return Math.max(maxBottom, elementBottom);
      }, 0);

      return Math.max(manualHeight, bottomMostElement + 200);
    }

    // Get viewport height and set a reasonable default based on screen size
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

    // Responsive default heights based on viewport size
    let defaultHeight;
    if (viewportHeight >= 1080) {
      defaultHeight = 1200; // Large screens get more canvas space
    } else if (viewportHeight >= 768) {
      defaultHeight = Math.max(800, Math.floor(viewportHeight * 0.85)); // Medium screens
    } else {
      defaultHeight = Math.max(600, Math.floor(viewportHeight * 0.75)); // Small screens
    }

    if (!Array.isArray(elements) || elements.length === 0) {
      return defaultHeight; // Use responsive default height
    }

    const bottomMostElement = elements.reduce((maxBottom, element) => {
      const elementBottom = (element.position?.y || 0) + (element.size?.height || 0);
      return Math.max(maxBottom, elementBottom);
    }, 0);

    // Add padding and ensure minimum height (either default or content-based)
    return Math.max(defaultHeight, bottomMostElement + 200);
  }, [elements, manualHeight]);

  // Initialize canvas overlay for drawing grid and selection
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;

    const updateCanvasSize = () => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        const devicePixelRatio = window.devicePixelRatio || 1;
        canvas.width = rect.width * devicePixelRatio;
        canvas.height = rect.height * devicePixelRatio;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(devicePixelRatio, devicePixelRatio);
        }

        console.log('Canvas resized:', rect.width, 'x', rect.height, 'Device pixel ratio:', devicePixelRatio);
      } else {
        console.log('Canvas container not ready yet, rect:', rect);
      }
    };

    // Initial resize with a small delay to ensure container is rendered
    const initialResize = () => {
      updateCanvasSize();
      // Try again after a short delay if still not sized
      setTimeout(updateCanvasSize, 100);
      setTimeout(updateCanvasSize, 500);
    };

    initialResize();

    // Listen for window resize
    window.addEventListener('resize', updateCanvasSize);

    // Use ResizeObserver to detect when the canvas container changes size
    let resizeObserver: ResizeObserver | null = null;
    if (canvasRef.current) {
      resizeObserver = new ResizeObserver(updateCanvasSize);
      resizeObserver.observe(canvasRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateCanvasSize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle shortcuts when canvas is focused or no input is focused
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'g':
          if (e.shiftKey) {
            // Shift+G: Toggle snap to grid
            setViewport(prev => ({ ...prev, snapToGrid: !prev.snapToGrid }));
          } else {
            // G: Toggle grid visibility
            setViewport(prev => ({ ...prev, gridVisible: !prev.gridVisible }));
          }
          e.preventDefault();
          break;
        case 'v':
          // V: Select tool
          setTool('select');
          e.preventDefault();
          break;
        case 'h':
          // H: Pan tool
          setTool('pan');
          e.preventDefault();
          break;
        case '1':
          // 1: Reset zoom
          setViewport(prev => ({ ...prev, zoom: 1, pan: { x: 0, y: 0 } }));
          e.preventDefault();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Draw grid and overlays
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      console.log('Drawing grid with dimensions:', width, height, 'Grid visible:', viewport.gridVisible, 'Zoom:', viewport.zoom);

      // Draw main grid lines - very subtle and thin
      ctx.strokeStyle = 'rgba(156, 163, 175, 0.1)';
      ctx.lineWidth = 0.25;

      const gridSize = GRID_SIZE * viewport.zoom;
      const offsetX = viewport.pan.x % gridSize;
      const offsetY = viewport.pan.y % gridSize;

      console.log('Grid size:', gridSize, 'Offsets:', offsetX, offsetY);

      ctx.beginPath();
      for (let x = offsetX; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = offsetY; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Draw major grid lines every 5 units - slightly more visible but still subtle
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.15)';
      ctx.lineWidth = 0.5;

      const majorGridSize = gridSize * 5;
      const majorOffsetX = (viewport.pan.x % majorGridSize);
      const majorOffsetY = (viewport.pan.y % majorGridSize);

      ctx.beginPath();
      for (let x = majorOffsetX; x < width; x += majorGridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = majorOffsetY; y < height; y += majorGridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Draw center axes - very subtle
      if (viewport.zoom >= 0.5) {
        const centerX = width / 2 + viewport.pan.x;
        const centerY = height / 2 + viewport.pan.y;

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.lineWidth = 0.5;
        ctx.setLineDash([8, 8]);

        ctx.beginPath();
        // Vertical center line
        if (centerX >= 0 && centerX <= width) {
          ctx.moveTo(centerX, 0);
          ctx.lineTo(centerX, height);
        }
        // Horizontal center line
        if (centerY >= 0 && centerY <= height) {
          ctx.moveTo(0, centerY);
          ctx.lineTo(width, centerY);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };

    const drawSelectionBox = (ctx: CanvasRenderingContext2D) => {
      const { start, end } = selectionBox;
      ctx.strokeStyle = '#3b82f6';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.lineWidth = 1;

      const x = Math.min(start.x, end.x);
      const y = Math.min(start.y, end.y);
      const width = Math.abs(end.x - start.x);
      const height = Math.abs(end.y - start.y);

      ctx.fillRect(x, y, width, height);
      ctx.strokeRect(x, y, width, height);
    };

    const drawElementHighlight = (ctx: CanvasRenderingContext2D, element: CanvasElement) => {
      if (!element.isVisible) return;

      ctx.strokeStyle = '#3b82f6';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.lineWidth = 2;

      const x = (element.position.x + viewport.pan.x) * viewport.zoom;
      const y = (element.position.y + viewport.pan.y) * viewport.zoom;
      const width = element.size.width * viewport.zoom;
      const height = element.size.height * viewport.zoom;

      // Selection highlight
      ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
      ctx.strokeRect(x - 2, y - 2, width + 4, height + 4);

      // Draw resize handles
      drawResizeHandles(ctx, x, y, width, height);
    };

    const drawElementHover = (ctx: CanvasRenderingContext2D, element: CanvasElement) => {
      if (!element.isVisible) return;

      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1;

      const x = (element.position.x + viewport.pan.x) * viewport.zoom;
      const y = (element.position.y + viewport.pan.y) * viewport.zoom;
      const width = element.size.width * viewport.zoom;
      const height = element.size.height * viewport.zoom;

      ctx.strokeRect(x, y, width, height);
    };

    const drawResizeHandles = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) => {
      ctx.fillStyle = '#3b82f6';
      const handleSize = 8;

      // Corner handles
      const handles = [
        { x: x - handleSize/2, y: y - handleSize/2 }, // top-left
        { x: x + width - handleSize/2, y: y - handleSize/2 }, // top-right
        { x: x - handleSize/2, y: y + height - handleSize/2 }, // bottom-left
        { x: x + width - handleSize/2, y: y + height - handleSize/2 }, // bottom-right
        { x: x + width/2 - handleSize/2, y: y - handleSize/2 }, // top-middle
        { x: x + width/2 - handleSize/2, y: y + height - handleSize/2 }, // bottom-middle
        { x: x - handleSize/2, y: y + height/2 - handleSize/2 }, // left-middle
        { x: x + width - handleSize/2, y: y + height/2 - handleSize/2 }, // right-middle
      ];

      handles.forEach(handle => {
        ctx.fillRect(handle.x, handle.y, handleSize, handleSize);
      });
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Get the actual canvas display dimensions
    const canvasRect = canvasRef.current?.getBoundingClientRect();
    const displayWidth = canvasRect?.width || canvas.width;
    const displayHeight = canvasRect?.height || canvas.height;

    console.log('Canvas drawing - Grid visible:', viewport.gridVisible, 'Canvas size:', displayWidth, 'x', displayHeight);

    // Draw grid
    if (viewport.gridVisible) {
      console.log('About to draw grid...');
      drawGrid(ctx, displayWidth, displayHeight);
      console.log('Grid drawing completed');
    }

    // Draw selection box
    if (selectionBox.active) {
      drawSelectionBox(ctx);
    }

    // Draw element highlights
    selectedElements.forEach(element => {
      drawElementHighlight(ctx, element);
    });

    if (hoveredElementId) {
      const hoveredElement = Array.isArray(elements) ? elements.find(el => el.id === hoveredElementId) : null;
      if (hoveredElement) {
        drawElementHover(ctx, hoveredElement);
      }
    }
  }, [viewport, selectionBox, selectedElements, hoveredElementId, elements]);

  // Window resize listener to update canvas height responsively
  useEffect(() => {
    const handleResize = () => {
      // Force re-calculation of pageHeight by updating a dependency
      // Only if manual height is not set (auto mode)
      if (!manualHeight) {
        // Trigger a re-render to recalculate the pageHeight
        setViewport(prev => ({ ...prev }));
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [manualHeight]);

  const snapToGrid = (value: number): number => {
    if (!viewport.snapToGrid) return value;
    return Math.round(value / GRID_SIZE) * GRID_SIZE;
  };

  const getElementAtPosition = (x: number, y: number): CanvasElement | null => {
    // Convert screen coordinates to canvas coordinates
    const canvasX = (x - viewport.pan.x) / viewport.zoom;
    const canvasY = (y - viewport.pan.y) / viewport.zoom;

    // Find element at position (reverse order for top-to-bottom selection)
    if (!Array.isArray(elements)) return null;

    for (let i = elements.length - 1; i >= 0; i--) {
      const element = elements[i];
      if (!element.isVisible) continue;

      const { position, size } = element;
      if (
        canvasX >= position.x &&
        canvasX <= position.x + size.width &&
        canvasY >= position.y &&
        canvasY <= position.y + size.height
      ) {
        return element;
      }
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 2) return; // Ignore right clicks (handled by context menu)

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setDragStart({ x, y });
    setContextMenu({ visible: false, x: 0, y: 0 }); // Close context menu on any click

    if (tool === 'pan') {
      setIsDragging(true);
      return;
    }

    // Check if clicking on an element
    const clickedElement = getElementAtPosition(x, y);

    if (clickedElement) {
      // Handle element selection
      if (e.ctrlKey || e.metaKey) {
        // Multi-selection
        setMultiSelection(prev => {
          if (prev.includes(clickedElement.id)) {
            return prev.filter(id => id !== clickedElement.id);
          } else {
            return [...prev, clickedElement.id];
          }
        });
      } else {
        onElementSelect(clickedElement.id);
        setMultiSelection([]);
      }
      setIsDragging(true);
    } else {
      // Start selection box
      if (!e.ctrlKey && !e.metaKey) {
        setMultiSelection([]);
        onElementSelect('');
      }
      setSelectionBox({
        start: { x, y },
        end: { x, y },
        active: true
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Update hover state
    const hoveredElement = getElementAtPosition(x, y);
    setHoveredElementId(hoveredElement?.id || null);

    if (!isDragging || !dragStart) return;

    const deltaX = x - dragStart.x;
    const deltaY = y - dragStart.y;

    if (tool === 'pan') {
      // Pan viewport
      setViewport(prev => ({
        ...prev,
        pan: {
          x: prev.pan.x + deltaX,
          y: prev.pan.y + deltaY
        }
      }));
      setDragStart({ x, y });
    } else if (selectionBox.active) {
      // Update selection box
      setSelectionBox(prev => ({
        ...prev,
        end: { x, y }
      }));
    } else if (selectedElementId || multiSelection.length > 0) {
      // Move selected elements
      const elementsToMove = selectedElementId ? [selectedElementId] : multiSelection;
      if (!Array.isArray(elements)) return;

      const updatedElements = elements.map(element => {
        if (elementsToMove.includes(element.id)) {
          return {
            ...element,
            position: {
              x: snapToGrid(element.position.x + deltaX / viewport.zoom),
              y: snapToGrid(element.position.y + deltaY / viewport.zoom)
            }
          };
        }
        return element;
      });
      onElementsChange(updatedElements);
      setDragStart({ x, y });
    }
  };

  const handleMouseUp = () => {
    if (selectionBox.active) {
      // Complete selection box - select elements within box
      const { start, end } = selectionBox;
      const minX = Math.min(start.x, end.x);
      const maxX = Math.max(start.x, end.x);
      const minY = Math.min(start.y, end.y);
      const maxY = Math.max(start.y, end.y);

      const selectedIds = Array.isArray(elements) ? elements.filter(element => {
        const x = (element.position.x + viewport.pan.x) * viewport.zoom;
        const y = (element.position.y + viewport.pan.y) * viewport.zoom;
        const width = element.size.width * viewport.zoom;
        const height = element.size.height * viewport.zoom;

        return (
          x >= minX && x + width <= maxX &&
          y >= minY && y + height <= maxY &&
          element.isVisible
        );
      }).map(el => el.id) : [];

      setMultiSelection(selectedIds);
    }

    setIsDragging(false);
    setDragStart(null);
    setSelectionBox(prev => ({ ...prev, active: false }));
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const clickedElement = getElementAtPosition(x, y);

    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      elementId: clickedElement?.id
    });
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setViewport(prev => ({
        ...prev,
        zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev.zoom * delta))
      }));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggedOver(false);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (e.clientX - rect.left - viewport.pan.x) / viewport.zoom;
    const y = (e.clientY - rect.top - viewport.pan.y) / viewport.zoom;

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));

      if (data) {
        let newElement: CanvasElement;

        if (data.type === 'container' || data.elementType === 'container') {
          // Create container with full width
          newElement = {
            id: `container_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'container',
            elementType: 'container',
            content: data.content || { title: 'Container' },
            settings: data.settings || {},
            children: [],
            isVisible: true,
            isSelected: false,
            position: { x: 0, y: snapToGrid(y) }, // Full width, start at left
            size: { width: 800, height: 200 }, // Full width will be handled by CSS
            zIndex: Array.isArray(elements) ? elements.length : 0
          };
        } else if (data.type === 'section' || data.elementType === 'section') {
          // Create section (can be added to containers)
          newElement = {
            id: `section_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'section',
            elementType: 'section',
            content: data.content || { title: 'Section' },
            settings: data.settings || {},
            children: [],
            isVisible: true,
            isSelected: false,
            position: { x: snapToGrid(x), y: snapToGrid(y) },
            size: { width: 400, height: 150 },
            zIndex: Array.isArray(elements) ? elements.length : 0
          };
        } else {
          // Create regular element
          newElement = {
            id: `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'element',
            elementType: data.type || data.elementType,
            content: data.content || {},
            settings: data.settings || {},
            children: [],
            isVisible: true,
            isSelected: false,
            position: { x: snapToGrid(x), y: snapToGrid(y) },
            size: { width: 200, height: 100 },
            zIndex: Array.isArray(elements) ? elements.length : 0
          };
        }

        onElementsChange([...(Array.isArray(elements) ? elements : []), newElement]);
        onElementSelect(newElement.id);
      }
    } catch (error) {
      console.error('Error parsing drag data:', error);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggedOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only hide drag over state if we're leaving the canvas container
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggedOver(false);
    }
  };

  const duplicateElements = (elementIds: string[]) => {
    if (!Array.isArray(elements)) return;

    const elementsToDuplicate = elements.filter(el => elementIds.includes(el.id));
    const duplicatedElements = elementsToDuplicate.map(element => ({
      ...element,
      id: `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      position: {
        x: element.position.x + 20,
        y: element.position.y + 20
      },
      isSelected: false
    }));

    onElementsChange([...(Array.isArray(elements) ? elements : []), ...duplicatedElements]);
  };

  const deleteElements = (elementIds: string[]) => {
    if (!Array.isArray(elements)) return;

    const updatedElements = elements.filter(el => !elementIds.includes(el.id));
    onElementsChange(updatedElements);
    setMultiSelection([]);
    onElementSelect('');
  };

  const toggleElementVisibility = (elementIds: string[]) => {
    if (!Array.isArray(elements)) return;

    const updatedElements = elements.map(element => {
      if (elementIds.includes(element.id)) {
        return { ...element, isVisible: !element.isVisible };
      }
      return element;
    });
    onElementsChange(updatedElements);
  };

  const resetViewport = () => {
    setViewport({
      zoom: 1,
      pan: { x: 0, y: 0 },
      gridVisible: true,
      snapToGrid: true
    });
  };

  const addSectionToContainer = (containerId: string) => {
    if (!Array.isArray(elements)) return;

    const container = elements.find(el => el.id === containerId);
    if (!container) return;

    const newSection: CanvasElement = {
      id: `section_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'section',
      elementType: 'section',
      content: { title: 'New Section' },
      settings: {},
      children: [],
      parentId: containerId,
      isVisible: true,
      isSelected: false,
      position: { x: 20, y: container.children?.length ? (container.children.length * 160) + 20 : 20 },
      size: { width: 360, height: 120 },
      zIndex: Array.isArray(elements) ? elements.length : 0
    };

    // Add section to container's children
    const updatedElements = elements.map(element => {
      if (element.id === containerId) {
        return {
          ...element,
          children: [...(element.children || []), newSection]
        };
      }
      return element;
    });

    onElementsChange(updatedElements);
    onElementSelect(newSection.id);
  };

  const resetCanvas = () => {
    localStorage.removeItem(storageKey);
    onElementsChange([]);
    onElementSelect('');
  };

  // Element Action Buttons Component
  const ElementActionButtons = ({
    element,
    onDuplicate,
    onDelete,
    onToggleVisibility,
    onAddSection
  }: {
    element: CanvasElement;
    onDuplicate: () => void;
    onDelete: () => void;
    onToggleVisibility: () => void;
    onAddSection?: () => void;
  }) => {
    return (
      <div className="absolute -top-8 right-0 flex items-center space-x-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
        {element.type === 'container' && onAddSection && (
          <button
            onClick={onAddSection}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-green-600 dark:text-green-400"
            title="Add Section"
          >
            <Plus className="h-3 w-3" />
          </button>
        )}
        <button
          onClick={onDuplicate}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-blue-600 dark:text-blue-400"
          title="Duplicate"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          onClick={onToggleVisibility}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-yellow-600 dark:text-yellow-400"
          title={element.isVisible ? 'Hide' : 'Show'}
        >
          {element.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
        </button>
        <button
          onClick={onDelete}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-red-600 dark:text-red-400"
          title="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-gray-200 dark:bg-gray-900 relative">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="flex items-center space-x-4">
          {/* Tools */}
          <div className="flex items-center bg-gray-50 dark:bg-gray-700 rounded-lg p-1 border border-gray-200 dark:border-gray-600">
            <button
              onClick={() => setTool('select')}
              className={`p-2 rounded text-xs font-medium transition-all ${tool === 'select'
                ? 'bg-blue-500 text-white shadow-md'
                : 'hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}`}
              title="Select Tool (V)"
            >
              <MousePointer className="h-4 w-4" />
            </button>
            <button
              onClick={() => setTool('pan')}
              className={`p-2 rounded text-xs font-medium transition-all ${tool === 'pan'
                ? 'bg-blue-500 text-white shadow-md'
                : 'hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}`}
              title="Pan Tool (H)"
            >
              <Hand className="h-4 w-4" />
            </button>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center space-x-2 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-1 border border-gray-200 dark:border-gray-600">
            <button
              onClick={() => setViewport(prev => ({ ...prev, zoom: Math.max(MIN_ZOOM, prev.zoom * 0.9) }))}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            </button>
            <span className="text-sm font-mono text-gray-700 dark:text-gray-300 min-w-[50px] text-center">
              {Math.round(viewport.zoom * 100)}%
            </span>
            <button
              onClick={() => setViewport(prev => ({ ...prev, zoom: Math.min(MAX_ZOOM, prev.zoom * 1.1) }))}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            </button>
            <button
              onClick={resetViewport}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
              title="Reset View (1)"
            >
              <RotateCcw className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            </button>
          </div>

          {/* Canvas Height controls */}
          <div className="flex items-center space-x-2 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-1 border border-gray-200 dark:border-gray-600">
            <span className="text-xs text-gray-600 dark:text-gray-400 font-medium">Height:</span>
            <input
              type="number"
              value={manualHeight || Math.floor(pageHeight)}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                if (value >= 400) { // Minimum height
                  setManualHeight(value);
                }
              }}
              className="w-16 px-2 py-1 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              min="400"
              step="100"
              title="Canvas Height in pixels"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">px</span>

            {/* Height presets */}
            <div className="flex items-center space-x-1 border-l border-gray-300 dark:border-gray-600 pl-2">
              <button
                onClick={() => setManualHeight(1080)}
                className="px-2 py-1 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                title="HD Height (1080px)"
              >
                HD
              </button>
              <button
                onClick={() => setManualHeight(1440)}
                className="px-2 py-1 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                title="QHD Height (1440px)"
              >
                QHD
              </button>
              <button
                onClick={() => setManualHeight(2160)}
                className="px-2 py-1 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                title="4K Height (2160px)"
              >
                4K
              </button>
            </div>

            {manualHeight && (
              <button
                onClick={() => setManualHeight(null)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                title="Reset to Auto Height"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* Grid and snap controls */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewport(prev => ({ ...prev, gridVisible: !prev.gridVisible }))}
              className={`p-2 rounded transition-all ${viewport.gridVisible
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
              title={`Grid ${viewport.gridVisible ? 'ON' : 'OFF'} (Press G to toggle)`}
            >
              <Grid3x3 className="h-4 w-4" />
            </button>

            <button
              onClick={() => setViewport(prev => ({ ...prev, snapToGrid: !prev.snapToGrid }))}
              className={`p-2 rounded transition-all ${viewport.snapToGrid
                ? 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 shadow-sm'
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
              title="Snap to Grid (Shift+G)"
            >
              <Square className="h-4 w-4" />
            </button>

            {/* Grid size indicator */}
            {viewport.gridVisible && (
              <div className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs text-gray-600 dark:text-gray-400">
                <span className="font-medium">{GRID_SIZE}px</span>
              </div>
            )}
          </div>

          {/* Selection info */}
          {(selectedElementId || multiSelection.length > 0) && (
            <div className="bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 px-3 py-1 rounded-lg">
              <span className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                {multiSelection.length > 0 ? `${multiSelection.length} elements selected` : '1 element selected'}
              </span>
            </div>
          )}

          {/* Canvas Height Status */}
          <div className="bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-lg">
            <span className="text-xs text-gray-600 dark:text-gray-400">
              Canvas: {Math.floor(pageHeight)}px {manualHeight ? '(Manual)' : '(Auto)'}
            </span>
          </div>

          {/* Reset Canvas Button */}
          <button
            onClick={resetCanvas}
            className="p-2 rounded transition-all bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-800"
            title="Clear Canvas"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 relative overflow-hidden min-h-[500px]">
        <div
          ref={canvasRef}
          className="w-full h-full relative cursor-crosshair min-h-[500px]"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onContextMenu={handleContextMenu}
          onWheel={handleWheel}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{ cursor: tool === 'pan' ? 'grab' : 'default' }}
        >
          {/* Canvas overlay for grid and selection */}
          <canvas
            ref={overlayCanvasRef}
            className="absolute inset-0 pointer-events-none z-10"
            style={{ background: 'transparent' }}
          />

          {/* Canvas content */}
          <div
            className="absolute inset-0 origin-top-left transition-transform duration-200"
            style={{
              transform: `translate(${viewport.pan.x}px, ${viewport.pan.y}px) scale(${viewport.zoom})`,
            }}
          >
            {/* Page area with standard height */}
            <div className={`bg-white dark:bg-gray-800 shadow-2xl w-full max-w-5xl mx-auto relative border border-gray-200 dark:border-gray-700 transition-all duration-200 ${
              isDraggedOver ? 'border-blue-400 dark:border-blue-500 shadow-lg' : ''
            }`} style={{
              height: `${pageHeight}px`
            }}>
              {/* Elementor-like page background */}
              <div className="absolute inset-0 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900"></div>

              {/* CSS Grid overlay */}
              {viewport.gridVisible && (
                <div
                  className="absolute inset-0 pointer-events-none z-[5]"
                  style={{
                    backgroundImage: `
                      linear-gradient(rgba(156, 163, 175, 0.08) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(156, 163, 175, 0.08) 1px, transparent 1px),
                      linear-gradient(rgba(99, 102, 241, 0.12) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(99, 102, 241, 0.12) 1px, transparent 1px)
                    `,
                    backgroundSize: `
                      ${GRID_SIZE}px ${GRID_SIZE}px,
                      ${GRID_SIZE}px ${GRID_SIZE}px,
                      ${GRID_SIZE * 5}px ${GRID_SIZE * 5}px,
                      ${GRID_SIZE * 5}px ${GRID_SIZE * 5}px
                    `,
                    opacity: viewport.zoom >= 0.3 ? 0.5 : 0.3
                  }}
                />
              )}

              {/* Elements container with padding */}
              <div className="relative z-10 p-6">
                {/* Elements */}
                {Array.isArray(elements) && elements.map(element => {
                  // Ensure element has required properties
                  const position = element.position || { x: 50, y: 50 };
                  const size = element.size || { width: 300, height: 100 };

                  return (
                    <div
                      key={element.id}
                      className={`absolute transition-all duration-200 group ${!element.isVisible ? 'opacity-50' : ''}
                        ${element.id === selectedElementId ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}
                        hover:ring-1 hover:ring-blue-300 hover:ring-opacity-30`}
                      style={{
                        left: element.type === 'container' ? 0 : position.x,
                        top: position.y,
                        width: element.type === 'container' ? '100%' : size.width,
                        height: size.height,
                        zIndex: element.zIndex || 0,
                        transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined
                      }}
                    >
                      {/* Element Action Buttons */}
                      <ElementActionButtons
                        element={element}
                        onDuplicate={() => duplicateElements([element.id])}
                        onDelete={() => deleteElements([element.id])}
                        onToggleVisibility={() => toggleElementVisibility([element.id])}
                        onAddSection={element.type === 'container' ? () => addSectionToContainer(element.id) : undefined}
                      />

                      {/* Element content */}
                      <div className={`w-full h-full relative ${
                        element.type === 'container'
                          ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-dashed border-blue-300 dark:border-blue-600 rounded-lg'
                          : element.type === 'section'
                          ? 'bg-green-50 dark:bg-green-900/20 border-2 border-dashed border-green-300 dark:border-green-600 rounded-lg'
                          : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg'
                      }`}>
                        {/* Element type indicator */}
                        <div className="absolute top-2 left-2 text-xs font-medium px-2 py-1 rounded bg-white dark:bg-gray-800 shadow-sm z-10">
                          {element.type === 'container' && '📦 Container'}
                          {element.type === 'section' && '📄 Section'}
                          {element.type === 'element' && `⚡ ${element.elementType}`}
                        </div>

                        {/* Render container children */}
                        {element.type === 'container' && element.children && element.children.length > 0 && (
                          <div className="p-4 pt-12">
                            {element.children.map(child => (
                              <div
                                key={child.id}
                                className={`relative mb-4 transition-all duration-200 group ${!child.isVisible ? 'opacity-50' : ''}
                                  ${child.id === selectedElementId ? 'ring-2 ring-green-500 ring-opacity-50' : ''}
                                  hover:ring-1 hover:ring-green-300 hover:ring-opacity-30`}
                                style={{
                                  width: child.size?.width || 360,
                                  height: child.size?.height || 120,
                                }}
                              >
                                {/* Section Action Buttons */}
                                <ElementActionButtons
                                  element={child}
                                  onDuplicate={() => duplicateElements([child.id])}
                                  onDelete={() => deleteElements([child.id])}
                                  onToggleVisibility={() => toggleElementVisibility([child.id])}
                                />

                                <div className="w-full h-full bg-green-50 dark:bg-green-900/20 border-2 border-dashed border-green-300 dark:border-green-600 rounded-lg">
                                  <div className="absolute top-2 left-2 text-xs font-medium px-2 py-1 rounded bg-white dark:bg-gray-800 shadow-sm">
                                    📄 Section
                                  </div>
                                  <div className="p-4 pt-8">
                                    <ComponentRenderer element={child} />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Render regular element content */}
                        {element.type !== 'container' && (
                          <div className="p-4 pt-8">
                            <ComponentRenderer element={element} />
                          </div>
                        )}

                        {/* Container empty state */}
                        {element.type === 'container' && (!element.children || element.children.length === 0) && (
                          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                            <div className="text-center">
                              <Layers className="h-8 w-8 mx-auto mb-2" />
                              <p className="text-sm">Drop sections here or click + to add</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Empty state with drag and drop area */}
                {(!Array.isArray(elements) || elements.length === 0) && (
                  <div className={`h-full flex items-center justify-center transition-all duration-200 ${
                    isDraggedOver
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-dashed border-blue-400 dark:border-blue-500 m-4 rounded-lg'
                      : 'text-gray-400'
                  }`}>
                    <div className="text-center p-8">
                      {isDraggedOver ? (
                        <>
                          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                            <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                          </div>
                          <h3 className="text-lg font-medium text-blue-900 dark:text-blue-100 mb-2">
                            Drop Here
                          </h3>
                          <p className="text-sm text-blue-700 dark:text-blue-300">
                            Release to add your element to the page
                          </p>
                        </>
                      ) : (
                        <>
                          <Layers className="h-12 w-12 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                            Start Building Your Page
                          </h3>
                          <p className="text-sm mb-4">
                            Drag containers, sections, or elements from the sidebar to start creating your page
                          </p>
                          <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4 border-2 border-dashed border-gray-300 dark:border-gray-600">
                            <svg className="w-8 h-8 mx-auto mb-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                            </svg>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              Drop Zone: Elements dropped here will appear on your page
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu.visible && (
        <div
          className="fixed bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 z-50 min-w-48"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.elementId ? (
            <>
              <button
                onClick={() => {
                  duplicateElements([contextMenu.elementId!]);
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </button>
              <button
                onClick={() => {
                  const element = Array.isArray(elements) ? elements.find(el => el.id === contextMenu.elementId) : null;
                  if (element) {
                    toggleElementVisibility([element.id]);
                  }
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Eye className="h-4 w-4 mr-2" />
                Toggle Visibility
              </button>
              <button
                onClick={() => {
                  deleteElements([contextMenu.elementId!]);
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="flex items-center w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setViewport(prev => ({ ...prev, gridVisible: !prev.gridVisible }));
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Grid3x3 className="h-4 w-4 mr-2" />
                Toggle Grid
              </button>
              <button
                onClick={() => {
                  resetViewport();
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset View
              </button>
            </>
          )}
        </div>
      )}

      {/* Keyboard shortcuts help */}
      {/* <div className="absolute bottom-4 right-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-xs text-gray-600 dark:text-gray-400 opacity-75 hover:opacity-100 transition-opacity">
        <div className="space-y-1">
          <div><kbd>Ctrl+Wheel</kbd> Zoom</div>
          <div><kbd>Ctrl+Click</kbd> Multi-select</div>
          <div><kbd>Right Click</kbd> Context menu</div>
          <div><kbd>Space+Drag</kbd> Pan (or use hand tool)</div>
        </div>
      </div> */}
    </div>
  );
}
