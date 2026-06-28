import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

export default function FormFieldError({ message }: { message?: string }) {
  return (
    <AnimatePresence mode="wait">
      {message ? (
        <motion.p
          key="error"
          initial={{ opacity: 0, y: -6, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -6, height: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="mt-1.5 flex items-center gap-1.5 text-xs text-destructive text-start"
          role="alert"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{message}</span>
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}
