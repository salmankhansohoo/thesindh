import React from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

interface DatepickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  min?: string;
  max?: string;
  showTimeSelect?: boolean;
  isRange?: boolean;
}

const DatepickerField: React.FC<DatepickerFieldProps> = ({ value, onChange, label, error, min, max, showTimeSelect, isRange }) => {
  const parsedValue = value ? new Date(value) : null;
  const minDate = min ? new Date(min) : undefined;
  const maxDate = max ? new Date(max) : undefined;

  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <DatePicker
        selected={parsedValue}
        onChange={date => onChange(date ? (date as Date).toISOString() : '')}
        minDate={minDate}
        maxDate={maxDate}
        showTimeSelect={showTimeSelect}
        dateFormat={showTimeSelect ? 'Pp' : 'P'}
        className={`w-full px-3 py-2 rounded border ${error ? 'border-red-500' : 'border-muted-foreground/20'} bg-muted/10 focus:outline-none focus:ring-2 focus:ring-primary`}
        placeholderText="Select date..."
        isClearable
        aria-label={label}
      />
      {value && <div className="text-xs text-muted-foreground mt-1">Selected: {parsedValue?.toLocaleString()}</div>}
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </div>
  );
};

export default DatepickerField;
