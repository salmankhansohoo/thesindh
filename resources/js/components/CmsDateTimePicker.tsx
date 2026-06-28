import React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, X } from 'lucide-react';
import { format, isSameDay } from 'date-fns';

import { cn } from '@/lib/utils';
import CmsDatepickerStyles from '@/components/CmsDatepickerStyles';

type Value = Date | null;

interface CmsDateTimePickerProps {
  value: Value;
  onChange: (value: Value) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  showTimeSelect?: boolean;
  minDate?: Date;
  maxDate?: Date;
  id?: string;
  className?: string;
}

export default function CmsDateTimePicker({
  value,
  onChange,
  placeholder = 'Select date…',
  disabled,
  error,
  showTimeSelect,
  minDate,
  maxDate,
  id,
  className,
}: CmsDateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<'day' | 'month' | 'year'>('day');
  const today = React.useMemo(() => new Date(), []);

  React.useEffect(() => {
    if (!open) {
      setMode('day');
    }
  }, [open]);

  const displayValue = React.useMemo(() => {
    if (!value) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = value.getFullYear();
    const mm = pad(value.getMonth() + 1);
    const dd = pad(value.getDate());
    if (!showTimeSelect) return `${yyyy}-${mm}-${dd}`;
    const hh = pad(value.getHours());
    const mi = pad(value.getMinutes());
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
  }, [value, showTimeSelect]);

  return (
    <>
      <CmsDatepickerStyles />
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            className={cn(
              'group relative flex w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-left text-sm shadow-sm transition-[box-shadow,border-color] duration-150',
              'ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error ? 'border-red-500' : 'hover:border-foreground/20',
              'focus-visible:shadow-[0_0_0_4px_hsl(var(--ring)/0.12)]',
              className,
            )}
            aria-invalid={error || undefined}
            aria-haspopup="dialog"
            aria-expanded={open}
          >
            <Calendar className="h-4 w-4 shrink-0 opacity-70 transition-opacity group-hover:opacity-90" />
            <span className={cn('min-w-0 flex-1 truncate', !displayValue && 'text-muted-foreground')}>
              {displayValue || placeholder}
            </span>
            {value ? (
              <span className="ml-auto flex items-center gap-1">
                <span className="h-5 w-px bg-border/70" />
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange(null);
                  }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Clear date"
                >
                  <X className="h-4 w-4" />
                </span>
              </span>
            ) : null}
          </button>
        </PopoverPrimitive.Trigger>

        <PopoverPrimitive.Portal>
          {/* Do not use `asChild` with AnimatePresence — Radix needs a real DOM node for refs/focus.
              Opaque panel lives inside motion so we never animate opacity on the surface (avoids “see-through”). */}
          <PopoverPrimitive.Content
            forceMount
            side="bottom"
            align="start"
            sideOffset={8}
            collisionPadding={12}
            className="z-[280] border-0 bg-transparent p-0 shadow-none outline-none data-[state=closed]:pointer-events-none"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {open ? (
                <motion.div
                  key="cms-dtp"
                  initial={{ y: 10, scale: 0.98 }}
                  animate={{ y: 0, scale: 1 }}
                  exit={{ y: 6, scale: 0.99 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: 'top left' }}
                >
                  <div
                    className={cn(
                      'cms-datepicker-root rounded-2xl border border-border/80 p-3 text-card-foreground shadow-2xl',
                      // Solid surface — no alpha / popover tint issues; matches admin card
                      'bg-card',
                    )}
                  >
                    <DatePicker
                      inline
                      selected={value}
                      onChange={(d: Date | null) => {
                        onChange(d);
                        setMode('day');
                      }}
                      dayClassName={(d: Date) => {
                        const cls: string[] = [];
                        if (value && isSameDay(d, value)) cls.push('cms-day-selected');
                        if (isSameDay(d, today)) cls.push('cms-day-today');
                        return cls.join(' ');
                      }}
                      minDate={minDate}
                      maxDate={maxDate}
                      showTimeSelect={!!showTimeSelect}
                      timeIntervals={15}
                      dateFormat={showTimeSelect ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd'}
                      showMonthYearPicker={mode === 'month'}
                      showYearPicker={mode === 'year'}
                      yearItemNumber={16}
                      renderCustomHeader={({
                        date,
                        decreaseMonth,
                        increaseMonth,
                        prevMonthButtonDisabled,
                        nextMonthButtonDisabled,
                      }) => {
                        const label = format(date, 'MMMM yyyy');
                        return (
                          <div className="flex items-center justify-between px-1 pb-2">
                            <button
                              type="button"
                              onClick={decreaseMonth}
                              disabled={mode !== 'day' ? false : prevMonthButtonDisabled}
                              className={cn(
                                'inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors',
                                'hover:bg-muted hover:text-foreground disabled:opacity-40',
                              )}
                              aria-label="Previous"
                            >
                              ‹
                            </button>

                            <button
                              type="button"
                              onClick={() => setMode((m) => (m === 'day' ? 'month' : m === 'month' ? 'year' : 'day'))}
                              className={cn(
                                'rounded-full px-3 py-1.5 text-sm font-semibold tracking-tight transition-colors',
                                'hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background',
                              )}
                              aria-label="Choose month and year"
                            >
                              {label}
                              <span className="ml-2 align-middle text-xs font-medium text-muted-foreground">
                                {mode === 'day' ? 'Month' : mode === 'month' ? 'Year' : 'Day'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={increaseMonth}
                              disabled={mode !== 'day' ? false : nextMonthButtonDisabled}
                              className={cn(
                                'inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors',
                                'hover:bg-muted hover:text-foreground disabled:opacity-40',
                              )}
                              aria-label="Next"
                            >
                              ›
                            </button>
                          </div>
                        );
                      }}
                    />
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </>
  );
}

