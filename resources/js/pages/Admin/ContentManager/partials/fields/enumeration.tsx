import React from 'react';

interface EnumerationFieldProps {
  value: string | string[];
  onChange: (value: string | string[]) => void;
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
  multiple?: boolean;
}

const EnumerationField: React.FC<EnumerationFieldProps> = ({ value, onChange, label, error, options, multiple }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium mb-1">{label}</label>}
    <select
      className={`w-full px-3 py-2 rounded border ${error ? 'border-red-500' : 'border-muted-foreground/20'} bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary`}
      value={value}
      onChange={e => {
        if (multiple) {
          const selected = Array.from(e.target.selectedOptions).map(opt => opt.value);
          onChange(selected);
        } else {
          onChange(e.target.value);
        }
      }}
      multiple={multiple}
    >
      {!multiple && <option value="">Select...</option>}
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    {multiple && Array.isArray(value) && value.length > 0 && (
      <div className="flex flex-wrap gap-1 mt-2">
        {value.map((v: string) => (
          <span key={v} className="px-2 py-1 bg-primary/10 text-primary rounded text-xs">{options.find(o => o.value === v)?.label || v}</span>
        ))}
      </div>
    )}
    {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
  </div>
);

export default EnumerationField;
