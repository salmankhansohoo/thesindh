import React, { useState } from 'react';

interface RichTextareaBlocksFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
}

const RichTextareaBlocksField: React.FC<RichTextareaBlocksFieldProps> = ({ value, onChange, label, error }) => {
  const [preview, setPreview] = useState(value);
  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <textarea
        className={`w-full px-3 py-2 rounded border ${error ? 'border-red-500' : 'border-muted-foreground/20'} bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary font-mono text-xs`}
        value={value}
        onChange={e => { onChange(e.target.value); setPreview(e.target.value); }}
        rows={6}
        placeholder="Enter rich text..."
      />
      <div className="mt-2 p-2 bg-muted/20 rounded text-xs">
        <div className="font-semibold mb-1">Preview:</div>
        <div>{preview}</div>
      </div>
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </div>
  );
};

export default RichTextareaBlocksField;
