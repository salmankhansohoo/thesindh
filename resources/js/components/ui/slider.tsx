import React from 'react';

interface SliderProps {
  value: number[];
  onValueChange: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  onValueChange,
  min = 0,
  max = 1,
  step = 0.01,
  orientation = 'horizontal',
  className = '',
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    onValueChange([val]);
  };

  return (
    <div
      className={`flex items-center ${orientation === 'vertical' ? 'flex-col h-24' : 'w-full'} ${className}`}
      style={{ minWidth: orientation === 'vertical' ? 24 : undefined }}
    >
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value[0]}
        onChange={handleChange}
        className={`slider-thumb slider-track ${orientation === 'vertical' ? 'vertical-slider' : ''}`}
        style={{
          width: orientation === 'vertical' ? 24 : '100%',
          height: orientation === 'vertical' ? 96 : 24,
          writingMode: orientation === 'vertical' ? ('bt-lr' as any) : ('lr-tb' as any),
          WebkitAppearance: 'none',
          background: 'transparent',
        }}
        aria-orientation={orientation}
      />
      <style>{`
        input[type='range'].slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          background: transparent;
        }
        input[type='range'].slider-thumb:focus {
          outline: none;
        }
        input[type='range'].slider-thumb::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #2563eb;
          border: 2px solid #fff;
          box-shadow: 0 1px 4px rgba(0,0,0,0.15);
          cursor: pointer;
          transition: background 0.2s;
        }
        input[type='range'].slider-thumb:active::-webkit-slider-thumb {
          background: #1d4ed8;
        }
        input[type='range'].slider-thumb::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #2563eb;
          border: 2px solid #fff;
          box-shadow: 0 1px 4px rgba(0,0,0,0.15);
          cursor: pointer;
          transition: background 0.2s;
        }
        input[type='range'].slider-thumb:active::-moz-range-thumb {
          background: #1d4ed8;
        }
        input[type='range'].slider-thumb::-ms-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #2563eb;
          border: 2px solid #fff;
          box-shadow: 0 1px 4px rgba(0,0,0,0.15);
          cursor: pointer;
          transition: background 0.2s;
        }
        input[type='range'].slider-track {
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
        }
        input[type='range'].slider-thumb::-webkit-slider-runnable-track {
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
        }
        input[type='range'].slider-thumb::-ms-fill-lower {
          background: #e5e7eb;
        }
        input[type='range'].slider-thumb::-ms-fill-upper {
          background: #e5e7eb;
        }
        input[type='range'].slider-thumb:focus::-webkit-slider-thumb {
          box-shadow: 0 0 0 4px #2563eb33;
        }
        /* Vertical slider */
        input[type='range'].vertical-slider {
          writing-mode: bt-lr; /* IE */
          -webkit-appearance: slider-vertical;
          width: 24px;
          height: 96px;
        }
      `}</style>
    </div>
  );
}; 