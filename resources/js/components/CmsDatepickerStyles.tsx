import React from 'react';

/**
 * Shared styling + open animation for react-datepicker.
 * Apply by setting `popperClassName` to include `cms-datepicker-popper`,
 * or wrapping the inline calendar with `cms-datepicker-root`.
 */
export default function CmsDatepickerStyles() {
  return (
    <style>{`
      /* Modern animated skin for react-datepicker (scoped via cms-datepicker-*) */
      @keyframes cmsDatepickerIn {
        from { transform: translateY(8px) scale(0.98); }
        to { transform: translateY(0) scale(1); }
      }

      @media (prefers-reduced-motion: reduce) {
        .cms-datepicker-popper .react-datepicker {
          animation: none !important;
        }
      }

      /* Inline calendar sits inside an opaque card; no extra shadow/opacity animation (Framer handles popover). */
      .cms-datepicker-root .react-datepicker {
        animation: none;
        transform-origin: top left;
        border: none !important;
        background: transparent !important;
        color: hsl(var(--card-foreground));
        border-radius: 0;
        box-shadow: none !important;
        overflow: hidden;
        font-family: inherit;
      }

      .cms-datepicker-popper .react-datepicker {
        animation: cmsDatepickerIn 180ms cubic-bezier(.16, 1, .3, 1);
        transform-origin: top left;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--background));
        color: hsl(var(--foreground));
        border-radius: 14px;
        box-shadow:
          0 20px 55px rgba(0, 0, 0, 0.18),
          0 12px 30px rgba(0, 0, 0, 0.12),
          0 0 0 1px rgba(255, 255, 255, 0.035) inset;
        overflow: hidden;
        font-family: inherit;
      }

      .cms-datepicker-popper .react-datepicker__triangle,
      .cms-datepicker-root .react-datepicker__triangle { display: none; }

      .cms-datepicker-popper .react-datepicker__header {
        background: linear-gradient(
          180deg,
          hsl(var(--muted) / 0.35),
          hsl(var(--background) / 0)
        );
        border-bottom: 1px solid hsl(var(--border));
        padding-top: 10px;
      }

      /* Opaque headers so underlying page text never shows through */
      .cms-datepicker-root .react-datepicker__header {
        background: hsl(var(--muted)) !important;
        border-bottom: 1px solid hsl(var(--border));
        padding-top: 10px;
        border-radius: 0.75rem 0.75rem 0 0;
      }

      .cms-datepicker-popper .react-datepicker__current-month,
      .cms-datepicker-popper .react-datepicker-time__header,
      .cms-datepicker-popper .react-datepicker__day-name {
        color: hsl(var(--foreground));
      }

      .cms-datepicker-root .react-datepicker__current-month,
      .cms-datepicker-root .react-datepicker-time__header,
      .cms-datepicker-root .react-datepicker__day-name {
        color: hsl(var(--card-foreground));
      }

      .cms-datepicker-popper .react-datepicker__current-month,
      .cms-datepicker-root .react-datepicker__current-month {
        font-weight: 700;
        letter-spacing: -0.01em;
      }

      .cms-datepicker-popper .react-datepicker__day-name,
      .cms-datepicker-root .react-datepicker__day-name {
        font-weight: 600;
        opacity: 0.8;
        width: 2.1rem;
        line-height: 2rem;
      }

      .cms-datepicker-popper .react-datepicker__month,
      .cms-datepicker-root .react-datepicker__month {
        margin: 0.5rem;
      }

      .cms-datepicker-popper .react-datepicker__day,
      .cms-datepicker-popper .react-datepicker__time-list-item,
      .cms-datepicker-root .react-datepicker__day,
      .cms-datepicker-root .react-datepicker__time-list-item {
        border-radius: 10px;
        transition: background-color 120ms ease, color 120ms ease, box-shadow 120ms ease, transform 120ms ease;
      }

      .cms-datepicker-popper .react-datepicker__day {
        width: 2.1rem;
        line-height: 2rem;
        margin: 0.16rem;
        color: hsl(var(--foreground));
      }

      .cms-datepicker-root .react-datepicker__day {
        width: 2.1rem;
        line-height: 2rem;
        margin: 0.16rem;
        color: hsl(var(--card-foreground));
      }

      .cms-datepicker-popper .react-datepicker__day:hover,
      .cms-datepicker-popper .react-datepicker__time-list-item:hover,
      .cms-datepicker-root .react-datepicker__day:hover,
      .cms-datepicker-root .react-datepicker__time-list-item:hover {
        background: hsl(var(--muted));
      }

      .cms-datepicker-popper .react-datepicker__day:hover,
      .cms-datepicker-root .react-datepicker__day:hover {
        transform: translateY(-1px);
      }

      .cms-datepicker-popper .react-datepicker__day--outside-month,
      .cms-datepicker-root .react-datepicker__day--outside-month { opacity: 0.35; }

      .cms-datepicker-popper .react-datepicker__day--disabled,
      .cms-datepicker-root .react-datepicker__day--disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      .cms-datepicker-popper .react-datepicker__day--keyboard-selected,
      .cms-datepicker-root .react-datepicker__day--keyboard-selected {
        background: hsl(var(--muted));
        outline: none;
        box-shadow: 0 0 0 2px hsl(var(--ring) / 0.25);
      }

      .cms-datepicker-popper .react-datepicker__day--selected,
      .cms-datepicker-popper .react-datepicker__day--in-selecting-range,
      .cms-datepicker-popper .react-datepicker__day--in-range,
      .cms-datepicker-root .react-datepicker__day--selected,
      .cms-datepicker-root .react-datepicker__day--in-selecting-range,
      .cms-datepicker-root .react-datepicker__day--in-range {
        background: hsl(var(--primary)) !important;
        color: hsl(var(--primary-foreground)) !important;
      }

      .cms-datepicker-popper .react-datepicker__day--today,
      .cms-datepicker-root .react-datepicker__day--today {
        box-shadow: 0 0 0 2px hsl(var(--ring) / 0.35) inset !important;
      }

      .cms-datepicker-popper .react-datepicker__navigation,
      .cms-datepicker-root .react-datepicker__navigation { top: 12px; }

      .cms-datepicker-popper .react-datepicker__navigation-icon::before {
        border-color: hsl(var(--foreground));
        opacity: 0.75;
      }

      .cms-datepicker-root .react-datepicker__navigation-icon::before {
        border-color: hsl(var(--card-foreground));
        opacity: 0.75;
      }

      .cms-datepicker-popper .react-datepicker__navigation:hover .react-datepicker__navigation-icon::before,
      .cms-datepicker-root .react-datepicker__navigation:hover .react-datepicker__navigation-icon::before {
        opacity: 1;
      }

      .cms-datepicker-popper .react-datepicker__time-container,
      .cms-datepicker-root .react-datepicker__time-container {
        border-left: 1px solid hsl(var(--border));
        width: 124px;
        background: hsl(var(--card)) !important;
      }

      .cms-datepicker-popper .react-datepicker__time-list,
      .cms-datepicker-root .react-datepicker__time-list {
        scrollbar-width: thin;
      }

      .cms-datepicker-popper .react-datepicker__time-list-item {
        color: hsl(var(--foreground));
        margin: 0.12rem 0.35rem;
        padding: 0.35rem 0.5rem;
      }

      .cms-datepicker-root .react-datepicker__time-list-item {
        color: hsl(var(--card-foreground));
        margin: 0.12rem 0.35rem;
        padding: 0.35rem 0.5rem;
      }

      .cms-datepicker-popper .react-datepicker__time-list-item--selected,
      .cms-datepicker-root .react-datepicker__time-list-item--selected {
        background: hsl(var(--primary)) !important;
        color: hsl(var(--primary-foreground)) !important;
      }

      /* Hard override: ensure selected/today always visible (even if react-datepicker classes change). */
      .cms-datepicker-root .react-datepicker__day.cms-day-selected {
        background: hsl(var(--primary)) !important;
        color: hsl(var(--primary-foreground)) !important;
        box-shadow: 0 8px 18px hsl(var(--primary) / 0.18);
      }

      .cms-datepicker-root .react-datepicker__day.cms-day-selected:hover {
        transform: translateY(-1px);
      }

      .cms-datepicker-root .react-datepicker__day.cms-day-today:not(.cms-day-selected) {
        box-shadow: 0 0 0 2px hsl(var(--ring) / 0.45) inset !important;
      }
    `}</style>
  );
}

