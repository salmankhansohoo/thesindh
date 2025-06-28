import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Link, 
  Quote,
  Code,
  Heading1,
  Heading2,
  Heading3
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
}

export default function RichTextEditor({ 
  value, 
  onChange, 
  label, 
  required = false, 
  error,
  placeholder = "Enter your content..."
}: RichTextEditorProps) {
  // For now, this is a simple textarea with toolbar buttons
  // In a production app, you'd integrate with a proper rich text editor like TinyMCE, Quill, etc.
  
  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = document.getElementById('richtext-editor') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    
    const beforeText = value.substring(0, start);
    const afterText = value.substring(end);
    
    let newText;
    if (selectedText) {
      newText = beforeText + prefix + selectedText + suffix + afterText;
    } else {
      newText = beforeText + prefix + suffix + afterText;
    }
    
    onChange(newText);
    
    // Set cursor position
    setTimeout(() => {
      const newPosition = start + prefix.length + (selectedText ? selectedText.length : 0);
      textarea.setSelectionRange(newPosition, newPosition);
      textarea.focus();
    }, 0);
  };

  const toolbarButtons = [
    { icon: Bold, action: () => insertMarkdown('**', '**'), title: 'Bold' },
    { icon: Italic, action: () => insertMarkdown('_', '_'), title: 'Italic' },
    { icon: Underline, action: () => insertMarkdown('<u>', '</u>'), title: 'Underline' },
    { divider: true },
    { icon: Heading1, action: () => insertMarkdown('# '), title: 'Heading 1' },
    { icon: Heading2, action: () => insertMarkdown('## '), title: 'Heading 2' },
    { icon: Heading3, action: () => insertMarkdown('### '), title: 'Heading 3' },
    { divider: true },
    { icon: List, action: () => insertMarkdown('- '), title: 'Bullet List' },
    { icon: ListOrdered, action: () => insertMarkdown('1. '), title: 'Numbered List' },
    { divider: true },
    { icon: Link, action: () => insertMarkdown('[', '](url)'), title: 'Link' },
    { icon: Quote, action: () => insertMarkdown('> '), title: 'Quote' },
    { icon: Code, action: () => insertMarkdown('`', '`'), title: 'Code' },
  ];

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {label}
        {required && <Badge variant="destructive" className="text-xs">Required</Badge>}
      </Label>

      {/* Toolbar */}
      <div className="border rounded-t-md bg-muted/30 p-2">
        <div className="flex items-center gap-1 flex-wrap">
          {toolbarButtons.map((button, index) => {
            if (button.divider) {
              return <div key={index} className="w-px h-6 bg-border mx-1" />;
            }
            
            const Icon = button.icon!;
            return (
              <Button
                key={index}
                type="button"
                variant="ghost"
                size="sm"
                onClick={button.action}
                title={button.title}
                className="h-8 w-8 p-0"
              >
                <Icon className="h-4 w-4" />
              </Button>
            );
          })}
        </div>
      </div>

      {/* Editor */}
      <Textarea
        id="richtext-editor"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`rounded-t-none min-h-[200px] ${error ? 'border-red-500' : ''}`}
        rows={8}
      />

      {/* Help Text */}
      <div className="text-xs text-muted-foreground">
        Supports Markdown formatting. Use the toolbar buttons or type Markdown directly.
      </div>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
