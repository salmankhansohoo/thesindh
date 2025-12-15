import React from 'react';

interface BooleanFieldProps {
  value: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  error?: string;
}

const BooleanField: React.FC<BooleanFieldProps> = ({ value, onChange, label, error }) => (
  <div className="mb-4 flex items-center gap-2">
    <input
      type="checkbox"
      checked={value}
      onChange={e => onChange(e.target.checked)}
      className="form-checkbox h-4 w-4 text-primary border-muted-foreground/20 rounded"
      id={label}
    />
    {label && <label htmlFor={label} className="text-sm font-medium">{label}</label>}
    {error && <div className="text-xs text-red-600 ml-2">{error}</div>}
  </div>
);

export default BooleanField;
