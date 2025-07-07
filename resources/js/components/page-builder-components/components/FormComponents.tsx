import {
  FileText,
  Type,
  Mail,
  Phone,
  Calendar,
  Clock,
  CheckSquare,
  Circle,
  ToggleLeft,
  Upload,
  Star,
  Hash,
  Globe,
  CreditCard,
  MapPin,
  User,
  Lock
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const formComponents: ComponentElement[] = [
  {
    id: 'form',
    name: 'Form',
    icon: FileText,
    category: 'Form',
    description: 'Complete form builder',
    defaultContent: {
      formId: '',
      formName: 'Contact Form',
      submitText: 'Submit',
      resetText: 'Reset',
      showReset: false,
      successMessage: 'Thank you! Your message has been sent.',
      errorMessage: 'There was an error sending your message.',
      emailTo: '',
      emailSubject: 'New Form Submission',
      redirectUrl: '',
      fields: []
    },
    defaultSettings: {
      layout: 'stacked', // stacked, inline
      labelPosition: 'top', // top, left, inside
      fieldSpacing: '1rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      labelColor: '#374151',
      labelSize: '0.875rem',
      submitButtonStyle: 'primary',
      submitButtonWidth: 'auto', // auto, full
      alignment: 'left'
    }
  },
  {
    id: 'text-field',
    name: 'Text Field',
    icon: Type,
    category: 'Form',
    description: 'Single line text input',
    defaultContent: {
      label: 'Text Field',
      placeholder: 'Enter text...',
      required: false,
      name: 'text_field',
      value: '',
      maxLength: '',
      minLength: '',
      pattern: '',
      validation: 'none' // none, email, url, number
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'textarea',
    name: 'Textarea',
    icon: FileText,
    category: 'Form',
    description: 'Multi-line text input',
    defaultContent: {
      label: 'Message',
      placeholder: 'Enter your message...',
      required: false,
      name: 'message',
      value: '',
      rows: 4,
      maxLength: '',
      minLength: ''
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827',
      resize: 'vertical' // none, both, horizontal, vertical
    }
  },
  {
    id: 'email-field',
    name: 'Email',
    icon: Mail,
    category: 'Form',
    description: 'Email input with validation',
    defaultContent: {
      label: 'Email Address',
      placeholder: 'Enter your email...',
      required: true,
      name: 'email',
      value: ''
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'phone-field',
    name: 'Phone',
    icon: Phone,
    category: 'Form',
    description: 'Phone number input',
    defaultContent: {
      label: 'Phone Number',
      placeholder: 'Enter your phone...',
      required: false,
      name: 'phone',
      value: '',
      format: 'international', // international, national, custom
      country: 'US'
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'number-field',
    name: 'Number',
    icon: Hash,
    category: 'Form',
    description: 'Number input field',
    defaultContent: {
      label: 'Number',
      placeholder: 'Enter number...',
      required: false,
      name: 'number',
      value: '',
      min: '',
      max: '',
      step: '1'
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'url-field',
    name: 'URL',
    icon: Globe,
    category: 'Form',
    description: 'URL input with validation',
    defaultContent: {
      label: 'Website URL',
      placeholder: 'https://example.com',
      required: false,
      name: 'url',
      value: ''
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'password-field',
    name: 'Password',
    icon: Lock,
    category: 'Form',
    description: 'Password input field',
    defaultContent: {
      label: 'Password',
      placeholder: 'Enter password...',
      required: false,
      name: 'password',
      value: '',
      showToggle: true,
      minLength: '',
      strengthMeter: false
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'select',
    name: 'Select',
    icon: CheckSquare,
    category: 'Form',
    description: 'Dropdown select field',
    defaultContent: {
      label: 'Select Option',
      required: false,
      name: 'select',
      value: '',
      multiple: false,
      options: [
        { label: 'Option 1', value: 'option1' },
        { label: 'Option 2', value: 'option2' },
        { label: 'Option 3', value: 'option3' }
      ],
      placeholder: 'Choose an option...'
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'checkbox',
    name: 'Checkbox',
    icon: CheckSquare,
    category: 'Form',
    description: 'Checkbox input',
    defaultContent: {
      label: 'Checkbox Option',
      required: false,
      name: 'checkbox',
      value: false,
      text: 'I agree to the terms and conditions'
    },
    defaultSettings: {
      labelPosition: 'right',
      labelColor: '#374151',
      labelSize: '0.875rem',
      checkboxSize: '1rem',
      checkboxColor: '#3b82f6',
      spacing: '0.5rem'
    }
  },
  {
    id: 'checkbox-group',
    name: 'Checkbox Group',
    icon: CheckSquare,
    category: 'Form',
    description: 'Multiple checkbox options',
    defaultContent: {
      label: 'Select Options',
      required: false,
      name: 'checkbox_group',
      value: [],
      layout: 'vertical', // vertical, horizontal, grid
      options: [
        { label: 'Option 1', value: 'option1' },
        { label: 'Option 2', value: 'option2' },
        { label: 'Option 3', value: 'option3' }
      ]
    },
    defaultSettings: {
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      checkboxSize: '1rem',
      checkboxColor: '#3b82f6',
      spacing: '0.5rem',
      optionSpacing: '0.75rem'
    }
  },
  {
    id: 'radio',
    name: 'Radio',
    icon: Circle,
    category: 'Form',
    description: 'Radio button group',
    defaultContent: {
      label: 'Choose Option',
      required: false,
      name: 'radio',
      value: '',
      layout: 'vertical', // vertical, horizontal, grid
      options: [
        { label: 'Option 1', value: 'option1' },
        { label: 'Option 2', value: 'option2' },
        { label: 'Option 3', value: 'option3' }
      ]
    },
    defaultSettings: {
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      radioSize: '1rem',
      radioColor: '#3b82f6',
      spacing: '0.5rem',
      optionSpacing: '0.75rem'
    }
  },
  {
    id: 'toggle',
    name: 'Toggle',
    icon: ToggleLeft,
    category: 'Form',
    description: 'Toggle switch',
    defaultContent: {
      label: 'Toggle Option',
      required: false,
      name: 'toggle',
      value: false,
      text: 'Enable notifications'
    },
    defaultSettings: {
      labelPosition: 'left',
      labelColor: '#374151',
      labelSize: '0.875rem',
      toggleSize: 'medium', // small, medium, large
      toggleColor: '#3b82f6',
      spacing: '0.5rem'
    }
  },
  {
    id: 'file-upload',
    name: 'File Upload',
    icon: Upload,
    category: 'Form',
    description: 'File upload field',
    defaultContent: {
      label: 'Upload File',
      required: false,
      name: 'file',
      multiple: false,
      acceptedTypes: '',
      maxSize: '10MB',
      maxFiles: 1,
      dropzoneText: 'Drop files here or click to browse'
    },
    defaultSettings: {
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      dropzoneBackground: '#f9fafb',
      dropzoneBorder: '2px dashed #d1d5db',
      dropzoneBorderRadius: '8px',
      dropzonePadding: '2rem',
      dropzoneTextColor: '#6b7280',
      previewStyle: 'list' // list, grid, minimal
    }
  },
  {
    id: 'date-picker',
    name: 'Date Picker',
    icon: Calendar,
    category: 'Form',
    description: 'Date selection field',
    defaultContent: {
      label: 'Select Date',
      required: false,
      name: 'date',
      value: '',
      format: 'MM/DD/YYYY',
      minDate: '',
      maxDate: '',
      placeholder: 'Select date...'
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827',
      calendarTheme: 'light' // light, dark
    }
  },
  {
    id: 'time-picker',
    name: 'Time Picker',
    icon: Clock,
    category: 'Form',
    description: 'Time selection field',
    defaultContent: {
      label: 'Select Time',
      required: false,
      name: 'time',
      value: '',
      format: '12', // 12, 24
      step: 15,
      placeholder: 'Select time...'
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'datetime-picker',
    name: 'DateTime Picker',
    icon: Calendar,
    category: 'Form',
    description: 'Date and time selection',
    defaultContent: {
      label: 'Select Date & Time',
      required: false,
      name: 'datetime',
      value: '',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12',
      minDate: '',
      maxDate: '',
      placeholder: 'Select date and time...'
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827'
    }
  },
  {
    id: 'range-slider',
    name: 'Range Slider',
    icon: Hash,
    category: 'Form',
    description: 'Range slider input',
    defaultContent: {
      label: 'Select Range',
      required: false,
      name: 'range',
      value: 50,
      min: 0,
      max: 100,
      step: 1,
      showValue: true,
      prefix: '',
      suffix: ''
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      trackColor: '#e5e7eb',
      fillColor: '#3b82f6',
      thumbColor: '#3b82f6',
      height: '6px',
      thumbSize: '20px'
    }
  },
  {
    id: 'rating',
    name: 'Rating',
    icon: Star,
    category: 'Form',
    description: 'Star rating input',
    defaultContent: {
      label: 'Rate this',
      required: false,
      name: 'rating',
      value: 0,
      maxRating: 5,
      allowHalf: false,
      icon: 'star' // star, heart, thumb
    },
    defaultSettings: {
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      starSize: '1.5rem',
      starColor: '#fbbf24',
      emptyStarColor: '#e5e7eb',
      spacing: '0.25rem'
    }
  },
  {
    id: 'address',
    name: 'Address',
    icon: MapPin,
    category: 'Form',
    description: 'Address input with autocomplete',
    defaultContent: {
      label: 'Address',
      required: false,
      name: 'address',
      value: '',
      autocomplete: true,
      placeholder: 'Enter address...',
      fields: {
        street: true,
        city: true,
        state: true,
        zip: true,
        country: true
      }
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827',
      fieldSpacing: '0.5rem'
    }
  },
  {
    id: 'name',
    name: 'Name',
    icon: User,
    category: 'Form',
    description: 'Name field with first/last options',
    defaultContent: {
      label: 'Name',
      required: false,
      name: 'name',
      value: '',
      format: 'full', // full, first-last, first, last
      placeholder: {
        full: 'Enter your full name...',
        first: 'First name...',
        last: 'Last name...'
      }
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827',
      fieldSpacing: '0.5rem'
    }
  },
  {
    id: 'payment',
    name: 'Payment',
    icon: CreditCard,
    category: 'Form',
    description: 'Credit card payment form',
    isPro: true,
    defaultContent: {
      label: 'Payment Information',
      required: true,
      name: 'payment',
      acceptedCards: ['visa', 'mastercard', 'amex', 'discover'],
      showCardIcons: true,
      fields: {
        cardNumber: true,
        expiryDate: true,
        cvv: true,
        cardholderName: true
      }
    },
    defaultSettings: {
      width: '100%',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      fontSize: '1rem',
      textColor: '#111827',
      fieldSpacing: '0.5rem',
      securityIconColor: '#10b981'
    }
  },
  {
    id: 'signature',
    name: 'Signature',
    icon: Type,
    category: 'Form',
    description: 'Digital signature pad',
    isPro: true,
    defaultContent: {
      label: 'Signature',
      required: false,
      name: 'signature',
      value: '',
      clearText: 'Clear',
      placeholder: 'Sign here...'
    },
    defaultSettings: {
      width: '100%',
      height: '200px',
      labelPosition: 'top',
      labelColor: '#374151',
      labelSize: '0.875rem',
      canvasBackground: '#ffffff',
      canvasBorder: '1px solid #d1d5db',
      canvasBorderRadius: '4px',
      strokeColor: '#000000',
      strokeWidth: 2
    }
  },
  {
    id: 'recaptcha',
    name: 'reCAPTCHA',
    icon: CheckSquare,
    category: 'Form',
    description: 'Google reCAPTCHA verification',
    defaultContent: {
      siteKey: '',
      theme: 'light', // light, dark
      size: 'normal', // normal, compact
      type: 'image', // image, audio
      badge: 'bottomright' // bottomright, bottomleft, inline
    },
    defaultSettings: {
      alignment: 'left',
      margin: { top: 16, bottom: 16, left: 0, right: 0 }
    }
  },
  {
    id: 'honeypot',
    name: 'Honeypot',
    icon: Lock,
    category: 'Form',
    description: 'Spam protection honeypot field',
    defaultContent: {
      name: 'honeypot',
      label: 'Leave this field empty'
    },
    defaultSettings: {
      display: 'none' // This field should be hidden
    }
  },
  {
    id: 'submit-button',
    name: 'Submit Button',
    icon: CheckSquare,
    category: 'Form',
    description: 'Form submit button',
    defaultContent: {
      text: 'Submit',
      processing: 'Processing...',
      icon: '',
      iconPosition: 'left', // left, right
      type: 'submit' // submit, button
    },
    defaultSettings: {
      backgroundColor: '#3b82f6',
      color: '#ffffff',
      padding: { top: 12, bottom: 12, left: 24, right: 24 },
      borderRadius: 6,
      fontSize: '1rem',
      fontWeight: 'medium',
      border: 'none',
      width: 'auto', // auto, full
      alignment: 'left',
      cursor: 'pointer',
      hover: {
        backgroundColor: '#2563eb'
      },
      disabled: {
        backgroundColor: '#9ca3af',
        cursor: 'not-allowed'
      }
    }
  }
];
