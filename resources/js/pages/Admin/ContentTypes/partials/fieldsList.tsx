import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Text, ToggleLeft, Blocks, Code, Hash, AtSign, Calendar, CalendarClock, Clock, Lock, Image, Images, List, Link, Link2, DollarSign, Fingerprint, FileText } from 'lucide-react';

export interface FieldType {
  type: string;
  label: string;
  description: string;
  icon: React.ReactNode;
}

interface FieldsListProps {
  fields: FieldType[];
  onSelect: (type: string) => void;
  selectedType?: string;
  className?: string;
}

// Default field types with improved icon assignments
export const defaultFieldTypes: FieldType[] = [
  {
    type: 'text',
    label: 'Text',
    description: 'Small or long text like title or description',
    icon: <Text className="h-5 w-5" />,
  },
  {
    type: 'textarea',
    label: 'Textarea',
    description: 'Long text like excerpt or summary',
    icon: <FileText className="h-5 w-5" />,
  },
  {
    type: 'excerpt',
    label: 'Excerpt',
    description: 'A short summary used in lists and cards',
    icon: <FileText className="h-5 w-5" />,
  },
  {
    type: 'url',
    label: 'URL',
    description: 'A link (https://...)',
    icon: <Link2 className="h-5 w-5" />,
  },
  {
    type: 'boolean',
    label: 'Boolean',
    description: 'Yes or no, 1 or 0, true or false',
    icon: <ToggleLeft className="h-5 w-5" />,
  },
  {
    type: 'richtext_blocks',
    label: 'Rich text (Blocks)',
    description: 'The new JSON-based rich text editor',
    icon: <Blocks className="h-5 w-5" />,
  },
  {
    type: 'json',
    label: 'JSON',
    description: 'Data in JSON format',
    icon: <Code className="h-5 w-5" />,
  },
  {
    type: 'number',
    label: 'Number',
    description: 'Numbers (integer, float, decimal)',
    icon: <Hash className="h-5 w-5" />,
  },
  {
    type: 'decimal',
    label: 'Decimal',
    description: 'Numbers with decimals (price, rating, etc.)',
    icon: <DollarSign className="h-5 w-5" />,
  },
  {
    type: 'email',
    label: 'Email',
    description: 'Email field with validations format',
    icon: <AtSign className="h-5 w-5" />,
  },
  {
    type: 'date',
    label: 'Date',
    description: 'A calendar date picker',
    icon: <Calendar className="h-5 w-5" />,
  },
  {
    type: 'datetime',
    label: 'Date & time',
    description: 'A date-time picker (with time)',
    icon: <CalendarClock className="h-5 w-5" />,
  },
  {
    type: 'time',
    label: 'Time',
    description: 'A time picker (HH:mm)',
    icon: <Clock className="h-5 w-5" />,
  },
  {
    type: 'password',
    label: 'Password',
    description: 'Password field with encryption',
    icon: <Lock className="h-5 w-5" />,
  },
  {
    type: 'image',
    label: 'Image',
    description: 'Single image upload',
    icon: <Image className="h-5 w-5" />,
  },
  {
    type: 'gallery',
    label: 'Gallery',
    description: 'Multiple images/media',
    icon: <Images className="h-5 w-5" />,
  },
  {
    type: 'media',
    label: 'Media',
    description: 'Files like images, videos, etc',
    icon: <Image className="h-5 w-5" />,
  },
  {
    type: 'enumeration',
    label: 'Enumeration',
    description: 'List of values, then pick one',
    icon: <List className="h-5 w-5" />,
  },
  {
    type: 'relation',
    label: 'Relation',
    description: 'Refers to a Collection Type',
    icon: <Link className="h-5 w-5" />,
  },
  {
    type: 'uid',
    label: 'UID',
    description: 'Unique identifier',
    icon: <Fingerprint className="h-5 w-5" />,
  },
  {
    type: 'richtext_markdown',
    label: 'Rich text (Markdown)',
    description: 'The classic rich text editor',
    icon: <FileText className="h-5 w-5" />,
  },
];

const FieldsList: React.FC<FieldsListProps> = ({ fields, onSelect, selectedType, className }) => {
  return (
    <div className={cn('grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3', className)}>
      {fields.map((field) => (
        <button
          key={field.type}
          type="button"
          onClick={() => onSelect(field.type)}
          className={cn(
            'flex gap-3 p-2 rounded-xl bg-white dark:bg-neutral-900 shadow-md hover:shadow-xl transition-all text-left items-center',
            selectedType === field.type ? 'ring-2 ring-primary' : ''
          )}
        >
          <span className="flex items-center justify-center h-8 w-8 rounded bg-muted/40 text-primary text-lg">
            {field.icon}
          </span>
          <span className="flex flex-col flex-1 justify-center">
            <span className="font-semibold text-sm mb-0.5">{field.label}</span>
            <span className="text-xs text-muted-foreground leading-snug">{field.description}</span>
          </span>
        </button>
      ))}
    </div>
  );
};

export default FieldsList;
