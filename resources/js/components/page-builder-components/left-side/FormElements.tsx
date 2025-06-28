import React from 'react';
import { 
  FormInput, 
  FileText, 
  ChevronDown, 
  CheckSquare, 
  Radio, 
  ToggleLeft, 
  Sliders
} from 'lucide-react';

interface FormElement {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  isPro?: boolean;
  defaultContent?: any;
  defaultSettings?: any;
}

const formElements: FormElement[] = [
  { 
    id: 'form', 
    name: 'Form', 
    icon: <FormInput className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Contact form container',
    defaultContent: { 
      action: '',
      method: 'POST',
      children: []
    },
    defaultSettings: { 
      width: '100%',
      maxWidth: '600px',
      margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
      padding: { top: 20, bottom: 20, left: 20, right: 20 },
      backgroundColor: '#ffffff',
      borderRadius: 8,
      border: { width: 1, style: 'solid', color: '#e5e7eb' }
    }
  },
  { 
    id: 'input', 
    name: 'Input', 
    icon: <FormInput className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Text input field',
    defaultContent: { 
      type: 'text',
      placeholder: 'Enter text...',
      name: 'input_field',
      required: false
    },
    defaultSettings: { 
      width: '100%',
      padding: { top: 12, bottom: 12, left: 16, right: 16 },
      fontSize: '1rem',
      border: { width: 1, style: 'solid', color: '#d1d5db' },
      borderRadius: 6,
      backgroundColor: '#ffffff',
      color: '#374151'
    }
  },
  { 
    id: 'textarea', 
    name: 'Textarea', 
    icon: <FileText className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Multi-line text input',
    defaultContent: { 
      placeholder: 'Enter your message...',
      name: 'textarea_field',
      rows: 4,
      required: false
    },
    defaultSettings: { 
      width: '100%',
      padding: { top: 12, bottom: 12, left: 16, right: 16 },
      fontSize: '1rem',
      border: { width: 1, style: 'solid', color: '#d1d5db' },
      borderRadius: 6,
      backgroundColor: '#ffffff',
      color: '#374151',
      resize: 'vertical'
    }
  },
  { 
    id: 'select', 
    name: 'Select', 
    icon: <ChevronDown className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Dropdown selection',
    defaultContent: { 
      name: 'select_field',
      options: [
        { value: '', label: 'Select an option...' },
        { value: 'option1', label: 'Option 1' },
        { value: 'option2', label: 'Option 2' }
      ],
      required: false
    },
    defaultSettings: { 
      width: '100%',
      padding: { top: 12, bottom: 12, left: 16, right: 16 },
      fontSize: '1rem',
      border: { width: 1, style: 'solid', color: '#d1d5db' },
      borderRadius: 6,
      backgroundColor: '#ffffff',
      color: '#374151'
    }
  },
  { 
    id: 'checkbox', 
    name: 'Checkbox', 
    icon: <CheckSquare className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Checkbox input',
    defaultContent: { 
      name: 'checkbox_field',
      label: 'I agree to the terms',
      checked: false,
      required: false
    },
    defaultSettings: { 
      fontSize: '1rem',
      color: '#374151',
      accentColor: '#3b82f6'
    }
  },
  { 
    id: 'radio', 
    name: 'Radio', 
    icon: <Radio className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Radio button input',
    defaultContent: { 
      name: 'radio_field',
      options: [
        { value: 'option1', label: 'Option 1' },
        { value: 'option2', label: 'Option 2' }
      ],
      selectedValue: '',
      required: false
    },
    defaultSettings: { 
      fontSize: '1rem',
      color: '#374151',
      accentColor: '#3b82f6'
    }
  },
  { 
    id: 'toggle', 
    name: 'Toggle', 
    icon: <ToggleLeft className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Toggle switch',
    defaultContent: { 
      name: 'toggle_field',
      label: 'Enable notifications',
      checked: false
    },
    defaultSettings: { 
      width: '44px',
      height: '24px',
      backgroundColor: '#d1d5db',
      activeColor: '#3b82f6',
      borderRadius: 12
    }
  },
  { 
    id: 'slider', 
    name: 'Slider', 
    icon: <Sliders className="h-4 w-4" />, 
    category: 'Forms', 
    description: 'Range slider input',
    defaultContent: { 
      name: 'slider_field',
      min: 0,
      max: 100,
      value: 50,
      step: 1
    },
    defaultSettings: { 
      width: '100%',
      height: '6px',
      backgroundColor: '#e5e7eb',
      activeColor: '#3b82f6',
      borderRadius: 3
    }
  }
];

interface FormElementsProps {
  onElementSelect?: (element: FormElement) => void;
}

export default function FormElements({ onElementSelect }: FormElementsProps) {
  const handleElementClick = (element: FormElement) => {
    onElementSelect?.(element);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {formElements.map((element) => (
        <div
          key={element.id}
          onClick={() => handleElementClick(element)}
          className="group relative p-3 border border-gray-200 dark:border-neutral-600 rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-700 cursor-pointer transition-colors"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('application/json', JSON.stringify({
              type: 'element',
              elementType: element.id,
              defaultContent: element.defaultContent,
              defaultSettings: element.defaultSettings
            }));
          }}
        >
          <div className="flex items-center space-x-2 mb-1">
            <div className="text-gray-500 group-hover:text-gray-700">
              {element.icon}
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {element.name}
            </span>
            {element.isPro && (
              <span className="text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white px-1.5 py-0.5 rounded">
                PRO
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
            {element.description}
          </p>
          
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        </div>
      ))}
    </div>
  );
} 