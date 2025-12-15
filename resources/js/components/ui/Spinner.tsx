import React from 'react';

export default function Spinner({ className = '' }: { className?: string }) {
  return (
    <span className="absolute right-3 top-1/2 transform -translate-y-1/2 z-20">
        <div className={`animate-spin rounded-full h-4 w-4 border-b-2 border-primary ${className}`}></div>
    </span>
  );
} 