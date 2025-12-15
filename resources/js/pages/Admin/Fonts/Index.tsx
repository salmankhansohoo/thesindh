import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Trash2, Eye, Plus, ArrowUp, ArrowDown, MoreHorizontal, Settings, Columns } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import { FontFormat } from '@/enums';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';

// Font format constants - using centralized enum
const FONT_FORMATS = {
    TTF: FontFormat.TTF,
    OTF: FontFormat.OTF,
    WOFF: FontFormat.WOFF,
    WOFF2: FontFormat.WOFF2,
    SVG: FontFormat.SVG,
    EOT: FontFormat.EOT
} as const;

interface Font {
    id: number;
    name: string;
    display_name: string;
    family_name: string;
    type: 'local' | 'uploaded' | 'web_font';
    file_path?: string;
    url?: string;
    css_properties?: Record<string, string>;
    description?: string;
    is_active: boolean;
    is_rtl?: boolean;
    language?: string;
    text_direction?: 'ltr' | 'rtl' | 'auto';
    sort_order: number;
    preview_text: string;
    sample_text_rtl?: string;
    created_by?: {
        id: number;
        name: string;
    };
    updated_by?: {
        id: number;
        name: string;
    };
    created_at: string;
    updated_at: string;
    // Font conversion fields
    converted_files?: Record<string, string>;
    auto_convert_to_webfont?: boolean;
    conversion_options?: string[];
}

interface Props {
    fonts: Font[];
    localFontFiles: string[];
    systemFonts: string[];
    auth: { user: AuthUser };
}

interface ColumnVisibility {
    order: boolean;
    preview: boolean;
    name: boolean;
    type: boolean;
    conversion: boolean;
    status: boolean;
    rtl: boolean;
    language: boolean;
    actions: boolean;
}

export default function FontsIndex({ fonts, localFontFiles, systemFonts, auth }: Props) {
    const { t } = useTranslation();
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('fonts', 'Fonts'), href: route('admin.fonts.index') },
    ];

    // Column visibility state with localStorage persistence
    const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>(() => {
        try {
            const stored = localStorage.getItem('fontTableColumns');
            return stored ? JSON.parse(stored) : {
                order: true,
                preview: true,
                name: true,
                type: true,
                conversion: true,
                status: true,
                rtl: true,
                language: true,
                actions: true
            };
        } catch (error) {
            console.warn('Failed to load column visibility settings:', error);
            return {
                order: true,
                preview: true,
                name: true,
                type: true,
                conversion: true,
                status: true,
                rtl: true,
                language: true,
                actions: true
            };
        }
    });

    // Loading states for various operations
    const [loadingOperations, setLoadingOperations] = useState<{[key: string]: boolean}>({});

    // Polling states for conversion status tracking
    const conversionPollingRef = useRef<{[key: number]: NodeJS.Timeout}>({});
    const [fontConversionStatus, setFontConversionStatus] = useState<{[key: number]: string}>({});

    // Font conversion function using axios for proper JSON handling
    const convertFont = async (fontId: number, formats: string[] = [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2]) => {
        const loadingKey = `convert-${fontId}`;
        setLoadingOperations(prev => ({ ...prev, [loadingKey]: true }));

        // Find the font to check if it's a re-conversion
        const font = fonts.find(f => f.id === fontId);
        const isReconversion = font?.converted_files && Object.keys(font.converted_files).length > 0;

        try {
            const response = await axios.post(route('admin.fonts.convert', fontId), {
                formats,
                background: true
            });

            if (response.data.status === 'queued') {
                toast.success(isReconversion ?
                    'Font re-conversion started successfully (old files will be deleted)' :
                    'Font conversion started successfully');

                // Set initial status and start polling
                setFontConversionStatus(prev => ({ ...prev, [fontId]: 'queued' }));
                startPollingConversionStatus(fontId);
            } else {
                toast.error(response.data.message || 'Failed to start font conversion');
            }
        } catch (error: unknown) {
            console.error('Font conversion error:', error);
            const errorMessage = error instanceof Error && 'response' in error
                ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to start font conversion'
                : 'Failed to start font conversion';
            toast.error(errorMessage);
        } finally {
            setLoadingOperations(prev => ({ ...prev, [loadingKey]: false }));
        }
    };    // Start polling for conversion status
    const startPollingConversionStatus = (fontId: number) => {
        // Clear existing polling for this font
        if (conversionPollingRef.current[fontId]) {
            clearInterval(conversionPollingRef.current[fontId]);
            delete conversionPollingRef.current[fontId];
        }

        const interval = setInterval(async () => {
            try {
                const response = await fetch(route('admin.fonts.conversionStatus', fontId));
                const data = await response.json();

                setFontConversionStatus(prev => ({ ...prev, [fontId]: data.status }));

                if (data.status === 'completed') {
                    // Clear interval immediately and stop polling
                    clearInterval(interval);
                    delete conversionPollingRef.current[fontId];

                    toast.success('Font conversion completed successfully!');
                    // Reload fonts data to get updated converted_files
                    router.reload({ only: ['fonts'] });
                    return; // Exit early to prevent further updates
                } else if (data.status === 'failed') {
                    // Clear interval immediately and stop polling
                    clearInterval(interval);
                    delete conversionPollingRef.current[fontId];

                    toast.error(data.message || 'Font conversion failed');
                    return; // Exit early to prevent further updates
                }
            } catch (error) {
                console.error('Failed to poll conversion status for font', fontId, ':', error);
            }
        }, 2000); // Poll every 2 seconds

        conversionPollingRef.current[fontId] = interval;
    };



    // Cleanup polling on unmount
    useEffect(() => {
        return () => {
            Object.values(conversionPollingRef.current).forEach(clearInterval);
            conversionPollingRef.current = {};
        };
    }, []);

    // Load all fonts for preview by injecting @font-face CSS rules
    useEffect(() => {
        // Create or get style element for font CSS
        let fontStyleElement = document.getElementById('admin-fonts-preview-styles');
        if (!fontStyleElement) {
            fontStyleElement = document.createElement('style');
            fontStyleElement.id = 'admin-fonts-preview-styles';
            document.head.appendChild(fontStyleElement);
        }

        // Generate CSS for all fonts
        let css = '';
        
        fonts.forEach((font) => {
            // Skip system fonts (they don't need @font-face)
            if (font.type === 'system') {
                return;
            }

            // Generate @font-face rule for each font
            css += `@font-face {\n`;
            css += `  font-family: '${font.family_name}';\n`;
            
            // Get font URL
            let fontUrl = '';
            if (font.type === 'web_font' && font.url) {
                fontUrl = font.url;
            } else if (font.type === 'local' && font.file_path) {
                fontUrl = `/fonts/${font.file_path.split('/').pop()}`;
            } else if (font.type === 'uploaded' && font.file_path) {
                fontUrl = `/storage/${font.file_path}`;
            }

            if (fontUrl) {
                // Check if font has converted web font variants
                if (font.converted_files && typeof font.converted_files === 'object' && Object.keys(font.converted_files).length > 0) {
                    const variants = font.converted_files as Record<string, any>;
                    const srcDeclarations: string[] = [];
                    
                    // Helper function to get URL from variant data
                    const getVariantUrl = (variantData: any, format: string): string => {
                        if (typeof variantData === 'string') {
                            return `/storage/${variantData}`;
                        } else if (variantData && typeof variantData === 'object') {
                            if (variantData.relative_path) {
                                return `/storage/${variantData.relative_path}`;
                            } else if (variantData.path) {
                                return `/storage/${variantData.path}`;
                            } else if (variantData.url) {
                                return variantData.url;
                            }
                        }
                        return fontUrl; // Fallback to original
                    };
                    
                    // Add EOT first (for IE, must be before other formats)
                    if (variants.eot) {
                        const eotUrl = getVariantUrl(variants.eot, 'eot');
                        css += `  src: url('${eotUrl}');\n`;
                    }
                    
                    // Add WOFF2 first (best format)
                    if (variants.woff2) {
                        const woff2Url = getVariantUrl(variants.woff2, 'woff2');
                        srcDeclarations.push(`url('${woff2Url}') format('woff2')`);
                    }
                    
                    // Add WOFF
                    if (variants.woff) {
                        const woffUrl = getVariantUrl(variants.woff, 'woff');
                        srcDeclarations.push(`url('${woffUrl}') format('woff')`);
                    }
                    
                    // Add SVG
                    if (variants.svg) {
                        const svgUrl = getVariantUrl(variants.svg, 'svg');
                        srcDeclarations.push(`url('${svgUrl}') format('svg')`);
                    }
                    
                    // Add TTF as fallback
                    if (variants.ttf) {
                        const ttfUrl = getVariantUrl(variants.ttf, 'ttf');
                        srcDeclarations.push(`url('${ttfUrl}') format('truetype')`);
                    }
                    
                    // Add OTF as fallback
                    if (variants.otf) {
                        const otfUrl = getVariantUrl(variants.otf, 'otf');
                        srcDeclarations.push(`url('${otfUrl}') format('opentype')`);
                    }
                    
                    if (srcDeclarations.length > 0) {
                        css += `  src: ${srcDeclarations.join(',\n       ')};\n`;
                    } else if (!variants.eot) {
                        // Fallback to original if no web variants found
                        css += `  src: url('${fontUrl}');\n`;
                    }
                } else {
                    // Use original font file
                    css += `  src: url('${fontUrl}');\n`;
                }
            }

            // Add CSS properties if available
            if (font.css_properties && typeof font.css_properties === 'object') {
                Object.entries(font.css_properties).forEach(([property, value]) => {
                    if (property !== 'font-family') {
                        css += `  ${property}: ${value};\n`;
                    }
                });
            }

            css += `}\n\n`;
        });

        // Inject CSS into the style element
        fontStyleElement.textContent = css;

        // Cleanup on unmount
        return () => {
            const styleElement = document.getElementById('admin-fonts-preview-styles');
            if (styleElement) {
                styleElement.remove();
            }
        };
    }, [fonts]);

    // Bulk conversion function
    const bulkConvertFonts = async (fontIds: number[], formats: string[] = [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2]) => {
        setLoadingOperations(prev => ({ ...prev, 'bulk-convert': true }));

        try {
            const response = await axios.post(route('admin.fonts.bulk-convert'), {
                font_ids: fontIds,
                formats,
                background: true
            });

            if (response.data.queued > 0) {
                toast.success(`${response.data.queued} fonts queued for conversion`);
                if (response.data.already_processing > 0) {
                    toast.info(`${response.data.already_processing} fonts were already being processed`);
                }

                // Start polling for all queued fonts
                fontIds.forEach(fontId => {
                    setFontConversionStatus(prev => ({ ...prev, [fontId]: 'queued' }));
                    startPollingConversionStatus(fontId);
                });
            } else {
                toast.info('No fonts were queued for conversion');
            }
        } catch (error: unknown) {
            console.error('Bulk conversion error:', error);
            const errorMessage = error instanceof Error && 'response' in error
                ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to start bulk conversion'
                : 'Failed to start bulk conversion';
            toast.error(errorMessage);
        } finally {
            setLoadingOperations(prev => ({ ...prev, 'bulk-convert': false }));
        }
    };

    // Save column visibility to localStorage
    useEffect(() => {
        try {
            localStorage.setItem('fontTableColumns', JSON.stringify(columnVisibility));
        } catch (error) {
            console.warn('Failed to save column visibility settings:', error);
        }
    }, [columnVisibility]);

    const toggleColumn = (column: keyof ColumnVisibility) => {
        setColumnVisibility((prev: ColumnVisibility) => ({
            ...prev,
            [column]: !prev[column]
        }));
    };

    const handleDelete = (font: Font) => {
        if (window.confirm(`Are you sure you want to delete "${font.display_name}"?`)) {
            setLoadingOperations(prev => ({ ...prev, [`delete-${font.id}`]: true }));
            router.delete(route('admin.fonts.destroy', font.id), {
                onSuccess: () => {
                    toast.success('Font deleted successfully');
                    setLoadingOperations(prev => ({ ...prev, [`delete-${font.id}`]: false }));
                },
                onError: () => {
                    toast.error('Failed to delete font');
                    setLoadingOperations(prev => ({ ...prev, [`delete-${font.id}`]: false }));
                }
            });
        }
    };

    const handleToggleActive = (font: Font) => {
        setLoadingOperations(prev => ({ ...prev, [`toggle-${font.id}`]: true }));
        router.patch(route('admin.fonts.update', font.id), {
            ...font,
            is_active: !font.is_active
        }, {
            onSuccess: () => {
                toast.success(`Font ${font.is_active ? 'deactivated' : 'activated'} successfully`);
                setLoadingOperations(prev => ({ ...prev, [`toggle-${font.id}`]: false }));
            },
            onError: () => {
                toast.error('Failed to update font status');
                setLoadingOperations(prev => ({ ...prev, [`toggle-${font.id}`]: false }));
            }
        });
    };

    const handleScanLocal = () => {
        setLoadingOperations(prev => ({ ...prev, 'scan-local': true }));
        router.post(route('admin.fonts.scan-local'), {}, {
            onSuccess: () => {
                toast.success('Local fonts scanned successfully');
                setLoadingOperations(prev => ({ ...prev, 'scan-local': false }));
            },
            onError: () => {
                toast.error('Failed to scan local fonts');
                setLoadingOperations(prev => ({ ...prev, 'scan-local': false }));
            }
        });
    };

    const moveFont = (fontId: number, direction: 'up' | 'down') => {
        const currentIndex = fonts.findIndex(f => f.id === fontId);
        const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

        if (targetIndex < 0 || targetIndex >= fonts.length) return;

        const updatedFonts = [...fonts];
        [updatedFonts[currentIndex], updatedFonts[targetIndex]] = [updatedFonts[targetIndex], updatedFonts[currentIndex]];

        const fontUpdates = updatedFonts.map((font, index) => ({
            id: font.id,
            sort_order: index
        }));

        router.patch(route('admin.fonts.update-order'), { fonts: fontUpdates }, {
            onSuccess: () => {
                toast.success('Font order updated successfully');
            },
            onError: () => {
                toast.error('Failed to update font order');
            }
        });
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'local': return 'bg-blue-100 text-blue-800';
            case 'uploaded': return 'bg-green-100 text-green-800';
            case 'web_font': return 'bg-purple-100 text-purple-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('font_management', 'Font Management')} />

            <div className="space-y-6 fade-in">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex items-center justify-between sticky top-0 z-20 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 mb-2"
                >
                    <div>
                        <h1 className="text-lg md:text-2xl font-bold text-gray-900">{t('font_management', 'Font Management')}</h1>
                        <p className="text-sm text-gray-600">{t('font_management_description', 'Manage system fonts, upload custom fonts, and configure web fonts.')}</p>
                    </div>
                    <div className="flex gap-2">
                        {/* Column Visibility Control */}
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" size="sm" className="cursor-pointer hover:bg-primary/10 transition-colors">
                                    <Columns className="h-4 w-4 mr-2" />
                                    {t('columns', 'Columns')}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-48" align="end">
                                <div className="space-y-2">
                                    <h4 className="font-medium text-sm">{t('show_hide_columns', 'Show/Hide Columns')}</h4>
                                    <div className="space-y-2">
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-order"
                                                checked={columnVisibility.order}
                                                onCheckedChange={() => toggleColumn('order')}
                                            />
                                            <Label htmlFor="col-order" className="text-sm">{t('order', 'Order')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-preview"
                                                checked={columnVisibility.preview}
                                                onCheckedChange={() => toggleColumn('preview')}
                                            />
                                            <Label htmlFor="col-preview" className="text-sm">{t('preview', 'Preview')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-name"
                                                checked={columnVisibility.name}
                                                onCheckedChange={() => toggleColumn('name')}
                                            />
                                            <Label htmlFor="col-name" className="text-sm">{t('name', 'Name')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-type"
                                                checked={columnVisibility.type}
                                                onCheckedChange={() => toggleColumn('type')}
                                            />
                                            <Label htmlFor="col-type" className="text-sm">{t('type', 'Type')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-conversion"
                                                checked={columnVisibility.conversion}
                                                onCheckedChange={() => toggleColumn('conversion')}
                                            />
                                            <Label htmlFor="col-conversion" className="text-sm">{t('conversion', 'Conversion')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-status"
                                                checked={columnVisibility.status}
                                                onCheckedChange={() => toggleColumn('status')}
                                            />
                                            <Label htmlFor="col-status" className="text-sm">{t('status', 'Status')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-rtl"
                                                checked={columnVisibility.rtl}
                                                onCheckedChange={() => toggleColumn('rtl')}
                                            />
                                            <Label htmlFor="col-rtl" className="text-sm">{t('rtl', 'RTL')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-language"
                                                checked={columnVisibility.language}
                                                onCheckedChange={() => toggleColumn('language')}
                                            />
                                            <Label htmlFor="col-language" className="text-sm">{t('language', 'Language')}</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="col-actions"
                                                checked={columnVisibility.actions}
                                                onCheckedChange={() => toggleColumn('actions')}
                                            />
                                            <Label htmlFor="col-actions" className="text-sm">{t('actions', 'Actions')}</Label>
                                        </div>
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>

                        <Button onClick={handleScanLocal} variant="outline" className="cursor-pointer hover:bg-primary/10 transition-colors">
                            {t('scan_local_fonts', 'Scan Local Fonts')}
                        </Button>
                        <Button
                            onClick={() => {
                                const convertibleFonts = fonts.filter(f =>
                                    (f.type === 'local' || f.type === 'uploaded') &&
                                    (!f.converted_files || Object.keys(f.converted_files).length === 0)
                                );
                                if (convertibleFonts.length > 0) {
                                    bulkConvertFonts(convertibleFonts.map(f => f.id));
                                } else {
                                    toast.info(t('no_fonts_available_for_conversion', 'No fonts available for conversion'));
                                }
                            }}
                            variant="outline"
                            disabled={loadingOperations['bulk-convert']}
                            className="cursor-pointer hover:bg-primary/10 transition-colors"
                        >
                            {loadingOperations['bulk-convert'] ? t('converting', 'Converting...') : t('bulk_convert', 'Bulk Convert')}
                        </Button>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" disabled={loadingOperations['bulk-convert']} className="cursor-pointer hover:bg-primary/10 transition-colors">
                                    {loadingOperations['bulk-convert'] ? t('converting', 'Converting...') : t('bulk_convert', 'Bulk Convert')}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>{t('convert_reconvert_fonts', 'Convert/Re-convert Fonts')}</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => {
                                        const unconvertedFonts = fonts.filter(f =>
                                            (f.type === 'local' || f.type === 'uploaded') &&
                                            (!f.converted_files || Object.keys(f.converted_files).length === 0)
                                        );
                                        if (unconvertedFonts.length > 0) {
                                            bulkConvertFonts(unconvertedFonts.map(f => f.id));
                                        } else {
                                            toast.info(t('no_fonts_need_conversion', 'No fonts need conversion'));
                                        }
                                    }}
                                >
                                    {t('convert_unconverted_woff_woff2', 'Convert Unconverted - WOFF + WOFF2')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => {
                                        const allConvertibleFonts = fonts.filter(f =>
                                            f.type === 'local' || f.type === 'uploaded'
                                        );
                                        if (allConvertibleFonts.length > 0) {
                                            bulkConvertFonts(allConvertibleFonts.map(f => f.id));
                                        } else {
                                            toast.info(t('no_convertible_fonts_found', 'No convertible fonts found'));
                                        }
                                    }}
                                >
                                    {t('reconvert_all_woff_woff2', 'Re-convert All - WOFF + WOFF2')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => {
                                        const allConvertibleFonts = fonts.filter(f =>
                                            f.type === 'local' || f.type === 'uploaded'
                                        );
                                        if (allConvertibleFonts.length > 0) {
                                            bulkConvertFonts(allConvertibleFonts.map(f => f.id), [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2, FONT_FORMATS.SVG, FONT_FORMATS.EOT]);
                                        } else {
                                            toast.info(t('no_convertible_fonts_found', 'No convertible fonts found'));
                                        }
                                    }}
                                >
                                    {t('reconvert_all_all_formats', 'Re-convert All - All Formats')}
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <Link href={route('admin.fonts.create')} className="cursor-pointer">
                            <Button className="rounded-full px-4 py-2 text-sm font-semibold shadow cursor-pointer hover:bg-primary/10 transition-colors">
                                <Plus className="h-4 w-4 mr-2" />
                                {t('add_font', 'Add Font')}
                            </Button>
                        </Link>
                    </div>
                </motion.div>

                {/* Summary Cards */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="grid grid-cols-1 md:grid-cols-5 gap-6"
                >
                    {[
                        { label: t('total_fonts', 'Total Fonts'), value: fonts.length },
                        { label: t('active_fonts', 'Active Fonts'), value: fonts.filter(f => f.is_active).length },
                        { label: t('rtl_fonts', 'RTL Fonts'), value: fonts.filter(f => f.is_rtl).length },
                        { label: t('local_font_files', 'Local Font Files'), value: localFontFiles.length },
                        { label: t('system_fonts', 'System Fonts'), value: systemFonts.length },
                    ].map((card, idx) => (
                        <motion.div
                            key={card.label}
                            whileHover={{ scale: 1.04 }}
                            className="transition-transform"
                        >
                            <Card className="bg-gradient-to-br from-white/80 to-primary/10 dark:from-neutral-900/80 dark:to-primary/10 rounded-2xl shadow-xl border-none cursor-pointer hover:shadow-2xl transition-shadow">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium">{card.label}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-xl font-bold">{card.value}</div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </motion.div>

                {/* Fonts Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                        <CardHeader>
                            <CardTitle className="text-lg">Fonts</CardTitle>
                            <CardDescription className="text-base text-muted-foreground">
                                Manage your fonts and their display properties
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        {columnVisibility.order && <TableHead>Order</TableHead>}
                                        {columnVisibility.preview && <TableHead>Font Preview</TableHead>}
                                        {columnVisibility.name && <TableHead>Name</TableHead>}
                                        {columnVisibility.type && <TableHead>Type</TableHead>}
                                        {columnVisibility.conversion && <TableHead>Conversion</TableHead>}
                                        {columnVisibility.status && <TableHead>Status</TableHead>}
                                        {columnVisibility.rtl && <TableHead>RTL</TableHead>}
                                        {columnVisibility.language && <TableHead>Language</TableHead>}
                                        {columnVisibility.actions && <TableHead>Actions</TableHead>}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {fonts.map((font, index) => (
                                        <motion.tr
                                            key={font.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.3, delay: 0.05 * index }}
                                            className="hover:shadow-xl hover:bg-primary/10 hover:scale-[1.01] even:bg-muted/10 cursor-pointer transition-all group"
                                        >
                                            {columnVisibility.order && (
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-sm text-gray-500">{index + 1}</span>
                                                        <div className="flex flex-col gap-1 ml-2">
                                                            <button
                                                                onClick={() => moveFont(font.id, 'up')}
                                                                disabled={index === 0}
                                                                className="p-1 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                <ArrowUp className="h-3 w-3" />
                                                            </button>
                                                            <button
                                                                onClick={() => moveFont(font.id, 'down')}
                                                                disabled={index === fonts.length - 1}
                                                                className="p-1 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                <ArrowDown className="h-3 w-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                            )}
                                            {columnVisibility.preview && (
                                                <TableCell>
                                                    <div className="flex flex-col gap-1">
                                                        {font.is_rtl && (
                                                            <Badge variant="secondary" className="text-xs w-fit mb-1">
                                                                RTL {font.language && `(${font.language})`}
                                                            </Badge>
                                                        )}
                                                        <div
                                                            className="text-lg w-full truncate break-words sm:whitespace-nowrap"
                                                            style={{
                                                                fontFamily: font.family_name,
                                                                fontWeight: font.css_properties?.['font-weight'] || 'normal',
                                                                direction: font.is_rtl ? 'rtl' : 'ltr',
                                                                textAlign: font.is_rtl ? 'right' : 'left',
                                                                width: '100%',
                                                            }}
                                                            title={
                                                                font.is_rtl && font.sample_text_rtl
                                                                    ? font.sample_text_rtl
                                                                    : font.preview_text
                                                            }
                                                        >
                                                            {font.is_rtl && font.sample_text_rtl
                                                                ? font.sample_text_rtl
                                                                : font.preview_text}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                            )}
                                            {columnVisibility.name && (
                                                <TableCell>
                                                    <div>
                                                        <div className="font-medium">{font.display_name}</div>
                                                        <div className="text-sm text-gray-500">{font.family_name}</div>
                                                    </div>
                                                </TableCell>
                                            )}
                                            {columnVisibility.type && (
                                                <TableCell>
                                                    <Badge className={getTypeColor(font.type)}>
                                                        {font.type.replace('_', ' ')}
                                                    </Badge>
                                                </TableCell>
                                            )}
                                            {columnVisibility.conversion && (
                                                <TableCell>
                                                    {(font.type === 'local' || font.type === 'uploaded') && (
                                                        <div className="space-y-1">
                                                            {font.converted_files && Object.keys(font.converted_files).length > 0 ? (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {Object.keys(font.converted_files).map((format: string) => (
                                                                        <Badge key={format} variant="secondary" className="text-xs">
                                                                            {format.toUpperCase()}
                                                                        </Badge>
                                                                    ))}
                                                                    {/* Show real-time conversion status */}
                                                                    {fontConversionStatus[font.id] && (
                                                                        <Badge
                                                                            variant="outline"
                                                                            className={`text-xs ml-1 ${
                                                                                fontConversionStatus[font.id] === 'processing' ? 'bg-blue-100 text-blue-800' :
                                                                                fontConversionStatus[font.id] === 'queued' ? 'bg-yellow-100 text-yellow-800' :
                                                                                'bg-gray-100 text-gray-800'
                                                                            }`}
                                                                        >
                                                                            {fontConversionStatus[font.id] === 'processing' ? '🔄 Converting' :
                                                                             fontConversionStatus[font.id] === 'queued' ? '⏳ Queued' :
                                                                             fontConversionStatus[font.id]}
                                                                        </Badge>
                                                                    )}
                                                                    <DropdownMenu>
                                                                        <DropdownMenuTrigger asChild>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                disabled={loadingOperations[`convert-${font.id}`] || fontConversionStatus[font.id] === 'processing' || fontConversionStatus[font.id] === 'queued'}
                                                                                className="text-xs py-1 px-2 h-6 ml-2"
                                                                            >
                                                                                {loadingOperations[`convert-${font.id}`] || fontConversionStatus[font.id] === 'processing' ? 'Converting...' :
                                                                                 fontConversionStatus[font.id] === 'queued' ? 'Queued...' : 'Re-convert'}
                                                                            </Button>
                                                                        </DropdownMenuTrigger>
                                                                        <DropdownMenuContent align="end">
                                                                            <DropdownMenuLabel>Re-convert to Formats</DropdownMenuLabel>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2])}
                                                                            >
                                                                                WOFF + WOFF2 (Recommended)
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF])}
                                                                            >
                                                                                WOFF Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF2])}
                                                                            >
                                                                                WOFF2 Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.SVG])}
                                                                            >
                                                                                SVG Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.EOT])}
                                                                            >
                                                                                EOT Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2, FONT_FORMATS.SVG, FONT_FORMATS.EOT])}
                                                                            >
                                                                                All Formats
                                                                            </DropdownMenuItem>
                                                                        </DropdownMenuContent>
                                                                    </DropdownMenu>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-2">
                                                                    {/* Show real-time conversion status for unconverted fonts */}
                                                                    {fontConversionStatus[font.id] ? (
                                                                        <Badge
                                                                            variant="outline"
                                                                            className={`text-xs ${
                                                                                fontConversionStatus[font.id] === 'processing' ? 'bg-blue-100 text-blue-800' :
                                                                                fontConversionStatus[font.id] === 'queued' ? 'bg-yellow-100 text-yellow-800' :
                                                                                'bg-gray-100 text-gray-800'
                                                                            }`}
                                                                        >
                                                                            {fontConversionStatus[font.id] === 'processing' ? '🔄 Converting' :
                                                                             fontConversionStatus[font.id] === 'queued' ? '⏳ Queued' :
                                                                             fontConversionStatus[font.id]}
                                                                        </Badge>
                                                                    ) : (
                                                                        <span className="text-xs text-gray-500">No conversion</span>
                                                                    )}
                                                                    <DropdownMenu>
                                                                        <DropdownMenuTrigger asChild>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                disabled={loadingOperations[`convert-${font.id}`] || fontConversionStatus[font.id] === 'processing' || fontConversionStatus[font.id] === 'queued'}
                                                                                className="text-xs py-1 px-2 h-6"
                                                                            >
                                                                                {loadingOperations[`convert-${font.id}`] || fontConversionStatus[font.id] === 'processing' ? 'Converting...' :
                                                                                 fontConversionStatus[font.id] === 'queued' ? 'Queued...' : 'Convert'}
                                                                            </Button>
                                                                        </DropdownMenuTrigger>
                                                                        <DropdownMenuContent align="end">
                                                                            <DropdownMenuLabel>Select Formats</DropdownMenuLabel>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2])}
                                                                            >
                                                                                WOFF + WOFF2 (Recommended)
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF])}
                                                                            >
                                                                                WOFF Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF2])}
                                                                            >
                                                                                WOFF2 Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.SVG])}
                                                                            >
                                                                                SVG Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.EOT])}
                                                                            >
                                                                                EOT Only
                                                                            </DropdownMenuItem>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2, FONT_FORMATS.SVG, FONT_FORMATS.EOT])}
                                                                            >
                                                                                All Formats
                                                                            </DropdownMenuItem>
                                                                        </DropdownMenuContent>
                                                                    </DropdownMenu>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </TableCell>
                                            )}
                                            {columnVisibility.status && (
                                                <TableCell>
                                                    <button
                                                        onClick={() => handleToggleActive(font)}
                                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                            font.is_active
                                                                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                                                : 'bg-red-100 text-red-800 hover:bg-red-200'
                                                        }`}
                                                    >
                                                        {font.is_active ? 'Active' : 'Inactive'}
                                                    </button>
                                                </TableCell>
                                            )}
                                            {columnVisibility.rtl && (
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {font.is_rtl ? (
                                                            <Badge variant="default" className="bg-blue-100 text-blue-800">
                                                                RTL
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="text-gray-500">
                                                                LTR
                                                            </Badge>
                                                        )}
                                                        {font.text_direction && (
                                                            <span className="text-xs text-gray-500">
                                                                ({font.text_direction})
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            )}
                                            {columnVisibility.language && (
                                                <TableCell>
                                                    {font.language ? (
                                                        <Badge variant="secondary" className="capitalize">
                                                            {font.language}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-gray-400 text-sm">-</span>
                                                    )}
                                                </TableCell>
                                            )}
                                            {columnVisibility.actions && (
                                                <TableCell>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="sm">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem asChild>
                                                                <Link href={route('admin.fonts.show', font.id)} className="flex items-center">
                                                                    <Eye className="h-4 w-4 mr-2" />
                                                                    View Details
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={route('admin.fonts.edit', font.id)} className="flex items-center">
                                                                    <Pencil className="h-4 w-4 mr-2" />
                                                                    Edit Font
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleToggleActive(font)}
                                                                className="flex items-center"
                                                            >
                                                                <Settings className="h-4 w-4 mr-2" />
                                                                {font.is_active ? 'Deactivate' : 'Activate'}
                                                            </DropdownMenuItem>
                                                            {(font.type === 'local' || font.type === 'uploaded') && (
                                                                <DropdownMenuItem
                                                                    onClick={() => convertFont(font.id)}
                                                                    className="flex items-center"
                                                                    disabled={loadingOperations[`convert-${font.id}`]}
                                                                >
                                                                    <Settings className="h-4 w-4 mr-2" />
                                                                    {loadingOperations[`convert-${font.id}`] ? 'Converting...' :
                                                                     (font.converted_files && Object.keys(font.converted_files).length > 0 ?
                                                                      'Re-convert to Web Font' : 'Convert to Web Font')}
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleDelete(font)}
                                                                className="flex items-center text-red-600"
                                                            >
                                                                <Trash2 className="h-4 w-4 mr-2" />
                                                                Delete Font
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            )}
                                        </motion.tr>
                                    ))}
                                </TableBody>
                            </Table>
                            {fonts.length === 0 && (
                                <div className="text-center py-8">
                                    <p className="text-gray-500">No fonts found. Add your first font to get started.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </AppLayout>
    );
}
