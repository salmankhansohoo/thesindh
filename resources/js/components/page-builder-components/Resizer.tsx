import React, { useState, useRef, useEffect } from 'react';
import { GripVertical } from 'lucide-react';

interface ResizerProps {
  onResize: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
  defaultWidth?: number;
  position: 'left' | 'right';
  className?: string;
  storageKey?: string;
}

export default function Resizer({ 
  onResize, 
  minWidth = 200, 
  maxWidth = 600, 
  defaultWidth = 300,
  position,
  className = '',
  storageKey
}: ResizerProps) {
  const [isResizing, setIsResizing] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(defaultWidth);
  const resizerRef = useRef<HTMLDivElement>(null);

  // Load saved width from localStorage on mount
  useEffect(() => {
    if (storageKey && typeof window !== 'undefined') {
      const savedWidth = localStorage.getItem(storageKey);
      if (savedWidth) {
        const width = parseInt(savedWidth, 10);
        if (width >= minWidth && width <= maxWidth) {
          setStartWidth(width);
          onResize(width);
        }
      }
    }
  }, [storageKey, minWidth, maxWidth, onResize]);

  // Update startWidth when defaultWidth changes
  useEffect(() => {
    setStartWidth(defaultWidth);
  }, [defaultWidth]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      // Use requestAnimationFrame for smoother updates
      requestAnimationFrame(() => {
        // Fixed the direction logic - now it works correctly for both left and right positions
        const deltaX = position === 'left' 
          ? startX - e.clientX  // For left position, moving left increases width
          : e.clientX - startX; // For right position, moving right increases width
        
        const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidth + deltaX));
        onResize(newWidth);
      });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      // Save to localStorage when resizing ends
      if (storageKey && typeof window !== 'undefined') {
        const currentWidth = resizerRef.current?.parentElement?.offsetWidth || startWidth;
        localStorage.setItem(storageKey, currentWidth.toString());
      }
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, startX, startWidth, minWidth, maxWidth, onResize, position, storageKey]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setStartX(e.clientX);
    // Use the current width from the parent element instead of defaultWidth
    const currentWidth = resizerRef.current?.parentElement?.offsetWidth || defaultWidth;
    setStartWidth(currentWidth);
  };

  return (
    <div
      ref={resizerRef}
      onMouseDown={handleMouseDown}
      className={`
        resizer absolute top-0 bottom-0 w-1.5 bg-gray-200 dark:bg-neutral-700 
        hover:bg-blue-400 dark:hover:bg-blue-500 cursor-col-resize 
        transition-all duration-150 z-50 group
        ${position === 'left' ? '-left-0.5' : '-right-0.5'}
        ${className}
      `}
      style={{
        cursor: 'col-resize'
      }}
    >
      {/* Main grip handle */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="flex flex-col items-center space-y-1">
          <div className="w-1 h-1 bg-gray-400 dark:bg-gray-500 rounded-full group-hover:bg-blue-600 dark:group-hover:bg-blue-400 transition-colors"></div>
          <div className="w-1 h-1 bg-gray-400 dark:bg-gray-500 rounded-full group-hover:bg-blue-600 dark:group-hover:bg-blue-400 transition-colors"></div>
          <div className="w-1 h-1 bg-gray-400 dark:bg-gray-500 rounded-full group-hover:bg-blue-600 dark:group-hover:bg-blue-400 transition-colors"></div>
        </div>
      </div>
      
      {/* Hover indicator */}
      <div className="absolute inset-0 bg-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-150"></div>
    </div>
  );
} 