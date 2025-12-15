import React from 'react';
import MarkdownIt from 'markdown-it';
import MdEditor from 'react-markdown-editor-lite';
import 'react-markdown-editor-lite/lib/index.css';

interface RichTextareaMarkdownFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
}

const mdParser = new MarkdownIt();

const RichTextareaMarkdownField: React.FC<RichTextareaMarkdownFieldProps> = ({ value, onChange, label, error }) => {
  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <MdEditor
        value={value}
        style={{ height: '300px' }}
        renderHTML={text => mdParser.render(text)}
        onChange={({ text }) => onChange(text)}
        view={{ menu: true, md: true, html: true }}
        config={{
          view: {
            menu: true,
            md: true,
            html: true,
          },
          canView: {
            menu: true,
            md: true,
            html: true,
            fullScreen: true,
            hideMenu: true,
          },
        }}
      />
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </div>
  );
};

export default RichTextareaMarkdownField;
