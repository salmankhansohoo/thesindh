import React from 'react';

interface NumberFieldProps {
  value: number | '';
  onChange: (value: number) => void;
  label?: string;
  placeholder?: string;
  error?: string;
}

const NumberField: React.FC<NumberFieldProps> = ({ value, onChange, label, placeholder, error }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium mb-1">{label}</label>}
    <input
      type="number"
      className={`w-full px-3 py-2 rounded border ${error ? 'border-red-500' : 'border-muted-foreground/20'} bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary`}
      value={value}
      onChange={e => onChange(Number(e.target.value))}
      placeholder={placeholder}
    />
    {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
  </div>
);

export default NumberField;
