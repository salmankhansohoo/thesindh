import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Trash2, Eye, Plus, ArrowUp, ArrowDown, MoreHorizontal, Settings, Columns, Type, CheckCircle2, Zap, Languages, Monitor, FolderOpen } from 'lucide-react';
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
import { useConfirmDialog } from '@/components/confirm-dialog';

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
    conversion_status?: string;
    conversion_error?: string;
    last_converted_at?: string;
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
    const { confirm: confirmDialog } = useConfirmDialog();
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
                background: false // Change to false for immediate processing
            });

            if (response.data.status === 'queued') {
                toast.success(isReconversion ?
                    'Font re-conversion started successfully (old files will be deleted)' :
                    'Font conversion started successfully');

                // Set initial status and start polling
                setFontConversionStatus(prev => ({ ...prev, [fontId]: 'queued' }));
                startPollingConversionStatus(fontId);
            } else if (response.data.status === 'completed') {
                toast.success(response.data.message || 'Font conversion completed successfully!');
                // Reload fonts data immediately
                router.reload({ only: ['fonts'] });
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
                const response = await fetch(route('admin.fonts.conversion-status', fontId));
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
                // Determine original file format for proper mime type
                const origExt = fontUrl.split('.').pop()?.toLowerCase();
                const origFormat = origExt === 'ttf' ? 'truetype' : origExt === 'otf' ? 'opentype' : null;

                // Check if font has converted web font variants
                if (font.converted_files && typeof font.converted_files === 'object' && Object.keys(font.converted_files).length > 0) {
                    const variants = font.converted_files as Record<string, any>;
                    const srcDeclarations: string[] = [];
                    
                    // Helper function to get URL from variant data
                    const getVariantUrl = (variantData: any): string => {
                        if (typeof variantData === 'string') {
                            return `/storage/${variantData}`;
                        } else if (variantData && typeof variantData === 'object') {
                            if (variantData.relative_path) {
                                return `/storage/${variantData.relative_path}`;
                            } else if (variantData.url) {
                                return variantData.url;
                            }
                        }
                        return fontUrl;
                    };
                    
                    // Add WOFF2 first (best modern format)
                    if (variants.woff2) {
                        srcDeclarations.push(`url('${getVariantUrl(variants.woff2)}') format('woff2')`);
                    }
                    
                    // Add WOFF
                    if (variants.woff) {
                        srcDeclarations.push(`url('${getVariantUrl(variants.woff)}') format('woff')`);
                    }
                    
                    // Always add the original TTF/OTF as fallback so font displays even
                    // when no valid web-font variants exist yet
                    if (font.type !== 'web_font' && origFormat) {
                        srcDeclarations.push(`url('${fontUrl}') format('${origFormat}')`);
                    }
                    
                    if (srcDeclarations.length > 0) {
                        css += `  src: ${srcDeclarations.join(',\n       ')};\n`;
                    } else {
                        css += `  src: url('${fontUrl}');\n`;
                    }
                } else {
                    // No converted files — use original TTF/OTF directly
                    if (origFormat) {
                        css += `  src: url('${fontUrl}') format('${origFormat}');\n`;
                    } else {
                        css += `  src: url('${fontUrl}');\n`;
                    }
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
                background: false // Default to immediate
            });

            if (response.data.queued > 0) {
                toast.success(`${response.data.queued} fonts queued for conversion`);
                
                // Start polling for all queued fonts
                fontIds.forEach(fontId => {
                    setFontConversionStatus(prev => ({ ...prev, [fontId]: 'queued' }));
                    startPollingConversionStatus(fontId);
                });
            } else if (response.data.completed > 0) {
                toast.success(`${response.data.completed} fonts converted successfully!`);
                router.reload({ only: ['fonts'] });
            }

            if (response.data.already_processing > 0) {
                toast.info(`${response.data.already_processing} fonts were already being processed`);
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

    const handleDelete = async (font: Font) => {
        if (await confirmDialog({ description: t('admin.dialogs.delete_font', 'Delete ":name"?', { name: font.display_name }), destructive: true })) {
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
                // The server's message says how many fonts were added (shown by FlashToasts).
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

                        <Button variant="outline" className="cursor-pointer hover:bg-primary/10 transition-colors" asChild>
                            <Link href={route('admin.fonts.duplicates')}>
                                {t('check_duplicates', 'Check Duplicates')}
                            </Link>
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
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-5"
                >
                    {[
                        { 
                            label: t('total_fonts', 'Total Fonts'), 
                            value: fonts.length, 
                            icon: Type, 
                            color: 'blue',
                            classes: {
                                border: 'from-blue-500 to-blue-300',
                                iconBg: 'bg-blue-500/10',
                                iconText: 'text-blue-600 dark:text-blue-400'
                            },
                            desc: t('registered_system', 'Registered in system')
                        },
                        { 
                            label: t('active_fonts', 'Active Fonts'), 
                            value: fonts.filter(f => f.is_active).length, 
                            icon: CheckCircle2, 
                            color: 'emerald',
                            classes: {
                                border: 'from-emerald-500 to-emerald-300',
                                iconBg: 'bg-emerald-500/10',
                                iconText: 'text-emerald-600 dark:text-emerald-400'
                            },
                            desc: `${Math.round((fonts.filter(f => f.is_active).length / (fonts.length || 1)) * 100)}% ${t('of_total', 'of total')}`
                        },
                        { 
                            label: t('converted_fonts', 'Converted Fonts'), 
                            value: fonts.filter(f => f.converted_files && Object.keys(f.converted_files).length > 0).length, 
                            icon: Zap, 
                            color: 'indigo',
                            classes: {
                                border: 'from-indigo-500 to-indigo-300',
                                iconBg: 'bg-indigo-500/10',
                                iconText: 'text-indigo-600 dark:text-indigo-400'
                            },
                            desc: `${Math.round((fonts.filter(f => f.converted_files && Object.keys(f.converted_files).length > 0).length / (fonts.length || 1)) * 100)}% ${t('web_ready', 'web-ready')}`
                        },
                        { 
                            label: t('rtl_fonts', 'RTL Fonts'), 
                            value: fonts.filter(f => f.is_rtl).length, 
                            icon: Languages, 
                            color: 'amber',
                            classes: {
                                border: 'from-amber-500 to-amber-300',
                                iconBg: 'bg-amber-500/10',
                                iconText: 'text-amber-600 dark:text-amber-400'
                            },
                            desc: t('sindhi_supported', 'Sindhi supported')
                        },
                        { 
                            label: t('local_font_files', 'Local Font Files'), 
                            value: localFontFiles.length, 
                            icon: FolderOpen, 
                            color: 'violet',
                            classes: {
                                border: 'from-violet-500 to-violet-300',
                                iconBg: 'bg-violet-500/10',
                                iconText: 'text-violet-600 dark:text-violet-400'
                            },
                            desc: t('stored_locally', 'Stored in storage')
                        },
                        { 
                            label: t('system_fonts', 'System Fonts'), 
                            value: systemFonts.length, 
                            icon: Monitor, 
                            color: 'slate',
                            classes: {
                                border: 'from-slate-500 to-slate-300',
                                iconBg: 'bg-slate-500/10',
                                iconText: 'text-slate-600 dark:text-slate-400'
                            },
                            desc: t('browser_defaults', 'Browser defaults')
                        },
                    ].map((card, idx) => (
                        <motion.div
                            key={card.label}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.3, delay: 0.1 * idx }}
                            whileHover={{ y: -5, transition: { duration: 0.2 } }}
                        >
                            <Card className="relative overflow-hidden group border-none shadow-lg dark:bg-neutral-900/40 backdrop-blur-sm bg-white/40 h-full">
                                <div className={`absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity`}>
                                   <card.icon className="h-16 w-16" />
                                </div>
                                <div className={`h-1 w-full bg-gradient-to-r ${card.classes.border} transition-all`} />
                                <CardContent className="pt-6">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className={`p-2 rounded-xl ${card.classes.iconBg} ${card.classes.iconText}`}>
                                            <card.icon className="h-5 w-5" />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <CardDescription className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">
                                            {card.label}
                                        </CardDescription>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-3xl font-black tracking-tighter font-mono">
                                                {card.value}
                                            </span>
                                        </div>
                                        <p className="text-[10px] font-medium text-muted-foreground opacity-70">
                                            {card.desc}
                                        </p>
                                    </div>
                                </CardContent>
                                {/* Glass Shimmer Effect */}
                                <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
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
                                                            <div className="flex flex-wrap items-center gap-1 mb-1">
                                                                {/* File Format Badges */}
                                                                {font.converted_files && Object.keys(font.converted_files).length > 0 && (
                                                                    Object.keys(font.converted_files).map((format: string) => (
                                                                        <Badge key={format} variant="secondary" className="text-[10px] h-4">
                                                                            {format.toUpperCase()}
                                                                        </Badge>
                                                                    ))
                                                                )}
                                                                
                                                                {/* Status Badge - prioritize polling status, then DB status */}
                                                                {(fontConversionStatus[font.id] || (font.conversion_status && font.conversion_status !== 'idle')) && (
                                                                    <Badge
                                                                        variant="outline"
                                                                        className={`text-[10px] h-4 ${
                                                                            (fontConversionStatus[font.id] || font.conversion_status) === 'processing' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                                            (fontConversionStatus[font.id] || font.conversion_status) === 'queued' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                                                            (fontConversionStatus[font.id] || font.conversion_status) === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                                                            (fontConversionStatus[font.id] || font.conversion_status) === 'failed' ? 'bg-red-50 text-red-700 border-red-200' :
                                                                            'bg-gray-50 text-gray-700 border-gray-200'
                                                                        }`}
                                                                    >
                                                                        {(fontConversionStatus[font.id] || font.conversion_status) === 'processing' ? '🔄 Converting' :
                                                                         (fontConversionStatus[font.id] || font.conversion_status) === 'queued' ? '⏳ Queued' :
                                                                         (fontConversionStatus[font.id] || font.conversion_status) === 'completed' ? '✅ Converted' :
                                                                         (fontConversionStatus[font.id] || font.conversion_status) === 'failed' ? '❌ Failed' :
                                                                         (fontConversionStatus[font.id] || font.conversion_status)}
                                                                    </Badge>
                                                                )}

                                                                {(!fontConversionStatus[font.id] || fontConversionStatus[font.id] === 'idle') && (!font.conversion_status || font.conversion_status === 'idle') && (
                                                                    <span className="text-[10px] text-gray-500 italic">No conversion</span>
                                                                )}
                                                            </div>

                                                            {/* Error Message */}
                                                            {font.conversion_error && (font.conversion_status === 'failed') && (
                                                                <p className="text-[10px] text-red-500 leading-tight max-w-[150px] truncate" title={font.conversion_error}>
                                                                    {font.conversion_error}
                                                                </p>
                                                            )}

                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button
                                                                        size="sm"
                                                                        variant={font.conversion_status === 'completed' ? "secondary" : "outline"}
                                                                        disabled={loadingOperations[`convert-${font.id}`] || fontConversionStatus[font.id] === 'processing' || fontConversionStatus[font.id] === 'queued'}
                                                                        className="text-xs py-0 px-2 h-7 mt-1 w-full flex justify-between group-hover:border-primary/50 transition-colors"
                                                                    >
                                                                        <span>
                                                                            {loadingOperations[`convert-${font.id}`] || fontConversionStatus[font.id] === 'processing' ? 'Converting...' :
                                                                             fontConversionStatus[font.id] === 'queued' ? 'Queued...' : 
                                                                             (font.conversion_status && font.conversion_status !== 'idle' ? 'Re-convert' : 'Convert')}
                                                                        </span>
                                                                        <Plus className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="w-48">
                                                                    <DropdownMenuLabel className="text-[10px] uppercase text-muted-foreground font-bold">Formats</DropdownMenuLabel>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem className="text-xs" onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2])}>
                                                                        WOFF + WOFF2
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem className="text-xs" onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF])}>
                                                                        WOFF Only
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem className="text-xs" onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF2])}>
                                                                        WOFF2 Only
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem className="text-xs font-medium" onClick={() => convertFont(font.id, [FONT_FORMATS.WOFF, FONT_FORMATS.WOFF2, FONT_FORMATS.SVG, FONT_FORMATS.EOT])}>
                                                                        All Formats
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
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
