import CmsDateTimePicker from '@/components/CmsDateTimePicker';

type Props = {
  fromDate: Date | null;
  toDate: Date | null;
  onFromChange: (d: Date | null) => void;
  onToChange: (d: Date | null) => void;
  fromLabel?: string;
  toLabel?: string;
};

export default function ListDateRangeFilter({
  fromDate,
  toDate,
  onFromChange,
  onToChange,
  fromLabel = 'From',
  toLabel = 'To',
}: Props) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-2">
      <div className="min-w-[175px]">
        <CmsDateTimePicker
          value={fromDate}
          onChange={onFromChange}
          showTimeSelect={false}
          placeholder={fromLabel}
        />
      </div>
      <div className="min-w-[175px]">
        <CmsDateTimePicker
          value={toDate}
          onChange={onToChange}
          showTimeSelect={false}
          placeholder={toLabel}
        />
      </div>
    </div>
  );
}
