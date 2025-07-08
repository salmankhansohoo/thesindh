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
        resizer absolute top-0 bottom-0 w-1 group cursor-col-resize z-[9999] pointer-events-auto
        transition-all duration-200 ease-out
        ${position === 'right' ? 'right-0' : 'left-0'}
        ${isResizing ? 'w-2' : 'w-1 hover:w-1.5'}
        ${className}
      `}
      style={{
        cursor: 'col-resize',
        position: 'absolute',
        zIndex: 9999
      }}
    >
      {/* Main resizer line */}
      <div className={`
        absolute inset-0 rounded-full transition-all duration-200 ease-out
        ${isResizing 
          ? 'bg-blue-500 dark:bg-blue-400 shadow-lg shadow-blue-500/50 dark:shadow-blue-400/50' 
          : 'bg-transparent group-hover:bg-gray-300 dark:group-hover:bg-gray-600'
        }
      `} />
      
      {/* Central grip indicator - only visible on hover/active */}
      <div className={`
        absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2
        transition-all duration-200 ease-out
        ${isResizing || 'group-hover'}
          ? 'opacity-100 scale-100' 
          : 'opacity-0 scale-50'
        }
      `}>
        {/* Modern minimal grip */}
        <div className={`
          w-6 h-16 rounded-full flex items-center justify-center
          backdrop-blur-sm border transition-all duration-200 ease-out
          ${isResizing 
            ? 'bg-blue-500/90 dark:bg-blue-400/90 border-blue-400 dark:border-blue-300 shadow-xl shadow-blue-500/30' 
            : 'bg-white/80 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 group-hover:bg-gray-50 dark:group-hover:bg-gray-750 group-hover:border-gray-300 dark:group-hover:border-gray-600'
          }
        `}>
          {/* Grip dots - simple and clean */}
          <div className="flex flex-col space-y-0.5">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className={`
                  w-0.5 h-0.5 rounded-full transition-all duration-200 ease-out
                  ${isResizing 
                    ? 'bg-white dark:bg-gray-100' 
                    : 'bg-gray-400 dark:bg-gray-500 group-hover:bg-gray-600 dark:group-hover:bg-gray-400'
                  }
                `}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Edge highlight when active */}
      {isResizing && (
        <>
          <div className={`
            absolute inset-y-0 -left-0.5 w-0.5 rounded-full
            bg-blue-400/60 dark:bg-blue-300/60 animate-pulse
          `} />
          <div className={`
            absolute inset-y-0 -right-0.5 w-0.5 rounded-full
            bg-blue-400/60 dark:bg-blue-300/60 animate-pulse
          `} />
        </>
      )}
    </div>
  );
} 