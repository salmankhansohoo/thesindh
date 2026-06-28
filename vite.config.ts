import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.tsx',
                'resources/js/coming-soon.tsx',
                'resources/js/coming-soon-chat.tsx',
            ],
            ssr: 'resources/js/ssr.tsx',
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    esbuild: {
        jsx: 'automatic',
    },
    resolve: {
        alias: {
            '@': resolve(__dirname, 'resources/js'),
            'ziggy-js': resolve(__dirname, 'vendor/tightenco/ziggy'),
        },
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (!id.includes('node_modules')) {
                        return undefined;
                    }

                    if (id.includes('@mdxeditor/editor')) {
                        return 'mdx-editor';
                    }
                    if (id.includes('filepond') || id.includes('react-filepond')) {
                        return 'filepond';
                    }
                    if (id.includes('recharts')) {
                        return 'recharts';
                    }
                    if (id.includes('pdfjs-dist')) {
                        return 'pdfjs';
                    }
                    if (id.includes('framer-motion')) {
                        return 'framer-motion';
                    }
                    if (id.includes('@hello-pangea/dnd')) {
                        return 'dnd';
                    }
                    if (id.includes('@radix-ui')) {
                        return 'radix-ui';
                    }
                    if (id.includes('lucide-react/dist/esm/dynamicIconImports') || id.includes('lucide-react/dist/esm/DynamicIcon')) {
                        return 'lucide-dynamic';
                    }
                    if (
                        id.includes('node_modules/react-dom/') ||
                        /node_modules\/react\//.test(id)
                    ) {
                        return 'react-vendor';
                    }

                    return undefined;
                },
            },
        },
    },
});
