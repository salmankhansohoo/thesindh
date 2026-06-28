import { Typography } from '@/components/Frontend/Typography';
import { cn } from '@/lib/utils';

type Props = {
  value: 3 | 4 | 5 | 6;
  onChange: (cols: 3 | 4 | 5 | 6) => void;
  label?: string;
};

export default function ListColumnsSelector({ value, onChange, label = 'Columns' }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Typography
        variant="h5"
        className="m-0 me-0.5 text-[11px] font-black uppercase tracking-[0.2em] text-slate-400"
      >
        {label}
      </Typography>
      {([3, 4, 5, 6] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            'h-8 w-8 rounded-full border text-[12px] font-bold transition-all duration-200',
            value === c
              ? 'border-transparent bg-[#880808] text-white shadow-sm'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
