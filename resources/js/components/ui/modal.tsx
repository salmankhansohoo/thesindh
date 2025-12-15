import React, { useEffect, useState } from 'react';

interface ModalProps {
    show: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full'; // Added 'full'
    closeable?: boolean;
}

const Modal: React.FC<ModalProps> = ({
    show,
    onClose,
    title,
    children,
    maxWidth = '2xl',
    closeable = true,
}) => {
    const [modalVisible, setModalVisible] = useState(false);

    useEffect(() => {
        if (show) {
            const timer = setTimeout(() => {
                setModalVisible(true);
            }, 10); // Small delay for CSS transition
            return () => clearTimeout(timer);
        } else {
            setModalVisible(false);
        }
    }, [show]);

    const handleClose = () => {
        if (closeable) {
            onClose();
        }
    };

    // Tailwind class mapping for max-width
    const maxWidthClass = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
        '4xl': 'max-w-4xl',
        '5xl': 'max-w-5xl',
        '6xl': 'max-w-6xl',
        '7xl': 'max-w-7xl',
        full: 'w-full h-full', // Use w-full and h-full for fullscreen
    }[maxWidth];

    if (!show) {
        return null;
    }

    return (
        <div
            className={`fixed inset-0 bg-black flex items-center justify-center p-4 z-50
                        transition-opacity duration-300 ease-out
                        ${modalVisible ? 'bg-opacity-50 opacity-100' : 'bg-opacity-0 opacity-0'}`}
            onClick={handleClose} // Close on backdrop click
        >
            <div
                className={`bg-white dark:bg-gray-800 rounded-lg shadow-xl
                            ${maxWidth === 'full' ? 'w-full h-full flex flex-col' : `w-full ${maxWidthClass}`}
                            transform transition-all duration-300 ease-out
                            ${modalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}
                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal content
            >
                {title && (
                    <div className="flex justify-between items-center p-4 sm:p-6 border-b dark:border-gray-700">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                            {title}
                        </h2>
                        {closeable && (
                            <button
                                onClick={handleClose}
                                className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition"
                                aria-label="Close modal"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        )}
                    </div>
                )}
                <div className={`p-4 sm:p-6 ${maxWidth === 'full' ? 'overflow-y-auto flex-grow' : ''}`}>
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Modal;
