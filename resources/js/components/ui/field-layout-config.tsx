import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Grid, Square, Move } from 'lucide-react';

interface FieldLayoutConfigProps {
  value?: {
    type: 'single' | 'double' | 'standalone' | '1' | '2' | '3' | '4' | '5' | '6';
    position?: number;
  };
  onChange: (layout: { type: 'single' | 'double' | 'standalone' | '1' | '2' | '3' | '4' | '5' | '6'; position?: number }) => void;
  className?: string;
}

export function FieldLayoutConfig({ value, onChange, className = '' }: FieldLayoutConfigProps) {
  const layoutType = value?.type || 'single';
  
  const layoutOptions = [
    { type: '1' as const, label: '1 Column', icon: Square, description: 'Full width' },
    { type: '2' as const, label: '2 Columns', icon: Grid, description: 'Half width' },
    { type: '3' as const, label: '3 Columns', icon: Grid, description: 'One-third width' },
    { type: '4' as const, label: '4 Columns', icon: Grid, description: 'One-fourth width' },
    { type: '5' as const, label: '5 Columns', icon: Grid, description: 'One-fifth width' },
    { type: '6' as const, label: '6 Columns', icon: Grid, description: 'One-sixth width' },
    { type: 'standalone' as const, label: 'Standalone', icon: Move, description: 'Outside normal sequence' },
  ];

  return (
    <div className={`space-y-2 ${className}`}>
      <Label className="text-xs text-muted-foreground">Layout:</Label>
      <div className="flex flex-wrap items-center gap-1">
        {layoutOptions.map((option) => {
          const Icon = option.icon;
          const isSelected = layoutType === option.type;
          
          return (
            <Button
              key={option.type}
              type="button"
              variant={isSelected ? 'default' : 'outline'}
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() => onChange({ 
                type: option.type, 
                position: option.type === 'standalone' ? 0 : undefined 
              })}
              title={`${option.label} - ${option.description}`}
            >
              <Icon className="h-3 w-3 mr-1" />
              {option.type}
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {layoutType === 'standalone' 
          ? 'This field will appear outside the normal field sequence'
          : `This field will take up ${layoutType === '1' ? 'full' : `${layoutType}/6`} of the row width`
        }
      </p>
    </div>
  );
}

export default FieldLayoutConfig; 