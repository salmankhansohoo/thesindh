import React from 'react';
import { CheckSquare, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface BlueCheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void;
  className?: string;
  'aria-label'?: string;
}

const BlueCheckbox: React.FC<BlueCheckboxProps> = ({ checked, indeterminate, onClick, className = '', ...props }) => (
  <button
    type="button"
    aria-label={props['aria-label']}
    onClick={onClick}
    className={`relative flex items-center justify-center h-6 w-6 focus:outline-none ${className}`}
  >
    <AnimatePresence initial={false}>
      {checked ? (
        <motion.span
          key="checkmark"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.7, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="flex items-center justify-center"
        >
          <CheckSquare className="h-5 w-5 text-blue-600" />
        </motion.span>
      ) : indeterminate ? (
        <div className="h-5 w-5 border-2 border-blue-600 rounded bg-blue-600 relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-1 bg-white rounded" />
          </div>
        </div>
      ) : (
        <Square className="h-5 w-5 text-gray-400" />
      )}
    </AnimatePresence>
  </button>
);

export default BlueCheckbox; 