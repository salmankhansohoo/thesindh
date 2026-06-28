import React from 'react';
import { cn } from '@/lib/utils';
import { formatLocalDate, formatLocalDateTime, parseStoredDate } from '@/lib/datetimeLocal';
import CmsDateTimePicker from '@/components/CmsDateTimePicker';

interface DatepickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  min?: string;
  max?: string;
  showTimeSelect?: boolean;
  /** When true, outer spacing is minimal (parent supplies label/layout). */
  inline?: boolean;
  /** Match shadcn Input height/padding in admin forms */
  inputClassName?: string;
  id?: string;
  disabled?: boolean;
}

const DatepickerField: React.FC<DatepickerFieldProps> = ({
  value,
  onChange,
  label,
  error,
  min,
  max,
  showTimeSelect,
  inline,
  inputClassName,
  id,
  disabled,
}) => {
  const parsedValue = parseStoredDate(value);
  const minDate = min ? parseStoredDate(min) ?? undefined : undefined;
  const maxDate = max ? parseStoredDate(max) ?? undefined : undefined;

  const handleChange = (date: Date | null) => {
    if (!date) {
      onChange('');
      return;
    }
    onChange(showTimeSelect ? formatLocalDateTime(date) : formatLocalDate(date));
  };

  return (
    <div className={inline ? 'w-full' : 'mb-4'}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium mb-1">
          {label}
        </label>
      )}
      <CmsDateTimePicker
        id={id}
        value={parsedValue}
        onChange={handleChange}
        minDate={minDate}
        maxDate={maxDate}
        showTimeSelect={!!showTimeSelect}
        placeholder={showTimeSelect ? 'Select date and time…' : 'Select date…'}
        disabled={!!disabled}
        error={!!error}
        className={cn(error && 'border-red-500', inputClassName)}
      />
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </div>
  );
};

export default DatepickerField;
