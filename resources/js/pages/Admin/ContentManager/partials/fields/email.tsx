import React from 'react';

interface EmailFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
}

const EmailField: React.FC<EmailFieldProps> = ({ value, onChange, label, placeholder, error }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium mb-1">{label}</label>}
    <input
      type="email"
      className={`w-full px-3 py-2 rounded border ${error ? 'border-red-500' : 'border-muted-foreground/20'} bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary`}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
    />
    {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
  </div>
);

export default EmailField;
