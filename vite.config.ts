import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Serves lucide icons in ~40 small lazy chunks (alphabetical runs of 48 names) instead of one chunk per icon:
 * - virtual:lucide-icon-loader  bucketOf(name) and loadIconBucket(bucket) -> { default: { 'icon-name': Icon } }
 * - virtual:lucide-icon-names   canonical icon names for the picker
 * Icons that pages import statically stay in their normal chunks.
 */
function lucideIconBuckets(): Plugin {
    const esmDir = resolve(import.meta.dirname, 'node_modules/lucide-react/dist/esm');
    const prefix = 'virtual:lucide-icon-';
    const bucketSize = 48;
    let icons: { name: string; file: string }[] | undefined;

    const getIcons = () => {
        icons ??= [...readFileSync(`${esmDir}/dynamicIconImports.js`, 'utf8').matchAll(/"([a-z0-9-]+)": \(\) => import\('\.\/icons\/([a-z0-9-]+)\.js'\)/g)]
            .map(([, name, file]) => ({ name, file }))
            .sort((a, b) => (a.name < b.name ? -1 : 1));
        return icons;
    };
    const bucketCount = () => Math.ceil(getIcons().length / bucketSize);
    const bucketStarts = () => Array.from({ length: bucketCount() }, (_, i) => getIcons()[i * bucketSize].name);

    return {
        name: 'lucide-icon-buckets',
        resolveId(id) {
            return id.startsWith(prefix) ? `\0${id}` : undefined;
        },
        load(id) {
            if (!id.startsWith(`\0${prefix}`)) {
                return undefined;
            }

            const key = id.slice(prefix.length + 1);
            const all = getIcons();

            if (key === 'names') {
                return `export default ${JSON.stringify(all.filter(({ name, file }) => name === file).map(({ name }) => name))};`;
            }

            if (key === 'loader') {
                const cases = Array.from({ length: bucketCount() }, (_, i) => `case ${i}: return import(${JSON.stringify(`${prefix}bucket-${i}`)});`);
                return [
                    `const starts = ${JSON.stringify(bucketStarts())};`,
                    // Last bucket whose first name sorts at or before the given name
                    'export function bucketOf(name) { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= name) lo = mid; else hi = mid - 1; } return lo; }',
                    `export function loadIconBucket(bucket) { switch (bucket) { ${cases.join(' ')} default: return Promise.resolve({ default: {} }); } }`,
                ].join('\n');
            }

            if (key.startsWith('bucket-')) {
                const start = Number(key.slice('bucket-'.length)) * bucketSize;
                const bucketIcons = all.slice(start, start + bucketSize);
                const files = [...new Set(bucketIcons.map(({ file }) => file))];
                const imports = files.map((file, i) => `import i${i} from ${JSON.stringify(`${esmDir}/icons/${file}.js`)};`);
                const entries = bucketIcons.map(({ name, file }) => `${JSON.stringify(name)}: i${files.indexOf(file)}`);
                return `${imports.join('\n')}\nexport default { ${entries.join(', ')} };`;
            }

            return undefined;
        },
    };
}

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
        lucideIconBuckets(),
    ],
    resolve: {
        alias: {
            '@': resolve(import.meta.dirname, 'resources/js'),
            'ziggy-js': resolve(import.meta.dirname, 'vendor/tightenco/ziggy'),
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
                    if (id.includes('framer-motion')) {
                        return 'framer-motion';
                    }
                    if (id.includes('@hello-pangea/dnd')) {
                        return 'dnd';
                    }
                    if (id.includes('@radix-ui')) {
                        return 'radix-ui';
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
