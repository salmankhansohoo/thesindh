import React, { useState, useEffect } from 'react';

interface JSONFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
}

const JSONField: React.FC<JSONFieldProps> = ({ value, onChange, label, error }) => {
  const [localValue, setLocalValue] = useState(value);
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleBlur = () => {
    try {
      if (localValue.trim() !== '') {
        JSON.parse(localValue);
        setJsonError(null);
        onChange(localValue);
      }
    } catch (e: any) {
      setJsonError('Invalid JSON');
    }
  };

  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <textarea
        className={`w-full px-3 py-2 rounded border ${error || jsonError ? 'border-red-500' : 'border-muted-foreground/20'} bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary font-mono text-xs`}
        value={localValue}
        onChange={e => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        rows={6}
        placeholder={`{
  "key": "value"
}`}
      />
      {jsonError && <div className="text-xs text-red-600 mt-1">{jsonError}</div>}
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </div>
  );
};

export default JSONField;
