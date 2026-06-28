import React from 'react';

interface BetterCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean, e?: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  'aria-label'?: string;
}

export const BetterCheckbox: React.FC<BetterCheckboxProps> = ({ checked, onChange, className = '', ...props }) => {
  // Handler to stop propagation on label click
  const handleLabelClick = (e: React.MouseEvent<HTMLLabelElement>) => {
    e.stopPropagation();
  };
  // Handler to stop propagation on input click
  const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    e.stopPropagation();
  };
  return (
    <label
      className={`inline-block relative w-8 h-8 cursor-pointer ${className}`}
      style={{ minWidth: 32, minHeight: 32 }}
      onClick={handleLabelClick}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked, e)}
        onClick={handleInputClick}
        className="absolute w-full h-full left-0 top-0 m-0 opacity-0 cursor-pointer z-10"
        {...props}
      />
      <svg viewBox="0 0 35.6 35.6" className="block w-8 h-8">
        <circle
          className="better-checkbox-bg"
          cx="17.8"
          cy="17.8"
          r="17.8"
          fill={checked ? '#6cbe45' : '#ccc'}
          style={{ transition: 'fill 0.6s cubic-bezier(.4,2,.6,1)' }}
        />
        <circle
          className="better-checkbox-stroke"
          cx="17.8"
          cy="17.8"
          r="14.37"
          fill="none"
          stroke="#fff"
          strokeWidth={2}
          strokeDasharray={100}
          strokeDashoffset={checked ? 0 : 100}
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(.4,2,.6,1)' }}
        />
        <polyline
          className="better-checkbox-check"
          points="11.78 18.12 15.55 22.23 25.17 12.87"
          fill="none"
          stroke="#fff"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={22}
          strokeDashoffset={checked ? 0 : 22}
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(.4,2,.6,1)' }}
        />
      </svg>
    </label>
  );
};

interface SquareCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean, e?: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  'aria-label'?: string;
  id?: string;
}

export const SquareCheckbox: React.FC<SquareCheckboxProps> = ({ checked, onChange, className = '', id, ...props }) => {
  // Handler to stop propagation on label click
  const handleLabelClick = (e: React.MouseEvent<HTMLLabelElement>) => {
    e.stopPropagation();
  };
  // Handler to stop propagation on input click
  const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    e.stopPropagation();
  };

  // Bigger size
  const size = 28;
  const rectSize = 24;
  const rectX = 2;
  const rectY = 2;
  const rx = 5;
  // Animation values (match BetterCheckbox)
  const checkmarkLength = 24; // Approximate length for '9 11 12 14 22 4'
  const dashArray = checkmarkLength;
  const dashOffset = checked ? 0 : checkmarkLength;
  // For the animated border, calculate perimeter of the inner rect
  const borderRectLength = 2 * (rectSize + rectSize); // width + height
  const borderDashArray = borderRectLength;
  const borderDashOffset = checked ? 0 : borderDashArray;

  // Colors
  const borderStroke = checked ? '#000' : '#444'; // pure black or dark gray
  const hoverBorder = checked ? '#000' : '#222'; // pure black on hover when checked
  const checkStroke = checked ? '#000' : '#111'; // pure black checkmark when checked, dark gray otherwise
  const borderRing = checked ? '#222' : 'none'; // dark gray for animated border only when checked
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);

  // Focus ring style
  const focusRing = isFocused
    ? '0 0 0 2px rgba(0,0,0,0.18)'
    : 'none';

  return (
    <label
      className={`inline-block relative` + (className ? ` ${className}` : '')}
      style={{ width: size, height: size, minWidth: size, minHeight: size, cursor: 'pointer', outline: 'none', display: 'inline-block', position: 'relative' }}
      onClick={handleLabelClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={e => onChange(e.target.checked, e)}
        onClick={handleInputClick}
        className="absolute w-full h-full left-0 top-0 m-0 opacity-0 cursor-pointer z-10"
        {...props}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        style={{
          display: 'block',
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {/* Checkbox border */}
        <path
          d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"
          stroke={checked ? '#000' : '#222'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          style={{ transition: 'stroke 0.2s' }}
        />
        {/* Checkmark, only visible when checked */}
        <polyline
          points="9 11 12 14 22 4"
          fill="none"
          stroke="#000"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashArray}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 0.4s cubic-bezier(.4,2,.6,1)',
          }}
        />
      </svg>
    </label>
  );
};

export default BetterCheckbox; 