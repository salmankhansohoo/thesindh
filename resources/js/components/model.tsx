import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  header?: React.ReactNode;
  content?: React.ReactNode;
  footer?: React.ReactNode;
  // Optional: custom methods or actions
  actions?: Record<string, (...args: any[]) => void>;
  // Optional: className for DialogContent
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';
}

const sizeClassMap: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-3xl',
  xl: 'max-w-6xl',
  fullscreen: 'w-screen h-screen min-w-0 min-h-0 p-0',
};

const Modal: React.FC<ModalProps> = ({ open, onOpenChange, header, content, footer, actions, className, size = 'lg' }) => {
  const sizeClass = sizeClassMap[size] || sizeClassMap.lg;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={[sizeClass, className].filter(Boolean).join(' ')}>
        <DialogHeader>
          {header ? (
            typeof header === 'string' ? (
              <DialogTitle>{header}</DialogTitle>
            ) : (
              <>
                {header}
                {/* Visually hidden title for accessibility if not present in header */}
                <VisuallyHidden><DialogTitle>Dialog</DialogTitle></VisuallyHidden>
              </>
            )
          ) : (
            <VisuallyHidden><DialogTitle>Dialog</DialogTitle></VisuallyHidden>
          )}
        </DialogHeader>
        {content}
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
};

export default Modal;
