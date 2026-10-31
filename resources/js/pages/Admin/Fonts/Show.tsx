import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Pencil, Loader2, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import axios from 'axios';
import { FontFormat, ConversionStatus, ConversionStatusUtils } from '@/enums';
import { useTranslation } from '@/contexts/LanguageContext';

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
    sample_text_rtl?: string;
    sort_order: number;
    preview_text: string;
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
    last_converted_at?: string;
    conversion_status?: ConversionStatus;
    conversion_started_at?: string;
    conversion_completed_at?: string;
    conversion_error?: string;
}

interface Props {
    font: Font;
    auth: { user: AuthUser };
}

export default function FontsShow({ font, auth }: Props) {
    const { t } = useTranslation();
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('fonts', 'Fonts'), href: route('admin.fonts.index') },
        { title: font.display_name, href: route('admin.fonts.show', font.id) },
    ];

    const [conversionStatus, setConversionStatus] = useState<ConversionStatus>(font.conversion_status || ConversionStatus.IDLE);
    const [conversionProgress, setConversionProgress] = useState('');
    const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const [isPolling, setIsPolling] = useState(false);
    const [conversionData, setConversionData] = useState<{
        converted_files?: Record<string, string>;
        last_converted_at?: string;
    }>({
        converted_files: font.converted_files,
        last_converted_at: font.last_converted_at
    });
    const [customText, setCustomText] = useState('');

    // Helper function to check if conversion is in progress
    const isConversionInProgress = () => {
        return ConversionStatusUtils.isActive(conversionStatus);
    };

    // Start polling if font is already in conversion state
    useEffect(() => {
        if (font.conversion_status === ConversionStatus.QUEUED || font.conversion_status === ConversionStatus.PROCESSING) {
            setConversionStatus(font.conversion_status);
        }
    }, [font.conversion_status]);

    // Poll for conversion status updates
    useEffect(() => {
        // Clear any existing interval first
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }

        // If conversion is no longer active, stop polling
        if (!ConversionStatusUtils.isActive(conversionStatus)) {
            setIsPolling(false);
            return;
        }

        // Only start polling if status is active and we're not already polling
        if (ConversionStatusUtils.isActive(conversionStatus) && !isPolling) {
            setIsPolling(true);

            const interval = setInterval(async () => {
                try {
                    const response = await fetch(route('admin.fonts.conversion-status', font.id));

                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }

                    const data = await response.json();

                    if (data.status === ConversionStatus.COMPLETED) {
                        // Clear interval immediately and stop polling
                        clearInterval(interval);
                        pollIntervalRef.current = null;
                        setIsPolling(false);

                        toast.success('Font conversion completed successfully!');
                        setConversionStatus(ConversionStatus.COMPLETED);
                        setConversionProgress('');
                        setConversionData({
                            converted_files: data.converted_files || {},
                            last_converted_at: data.last_converted_at
                        });
                        return; // Exit early to prevent further updates
                    } else if (data.status === ConversionStatus.FAILED) {
                        // Clear interval immediately and stop polling
                        clearInterval(interval);
                        pollIntervalRef.current = null;
                        setIsPolling(false);

                        toast.error(data.message || 'Font conversion failed');
                        setConversionStatus(ConversionStatus.FAILED);
                        setConversionProgress(data.message || 'Conversion failed');
                        return; // Exit early to prevent further updates
                    }

                    // Only update status and progress if still in active state
                    setConversionStatus(data.status);
                    setConversionProgress(data.message || '');

                    if (data.converted_files) {
                        setConversionData({
                            converted_files: data.converted_files,
                            last_converted_at: data.last_converted_at
                        });
                    }
                } catch (error) {
                    console.error('Failed to poll conversion status:', error);
                    // Don't clear the interval on network errors, keep trying
                }
            }, 2000); // Poll every 2 seconds

            pollIntervalRef.current = interval;

            return () => {
                if (interval) {
                    clearInterval(interval);
                }
                setIsPolling(false);
            };
        }
    }, [conversionStatus, isPolling, font.id]);

    // Cleanup polling on unmount
    useEffect(() => {
        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
                pollIntervalRef.current = null;
            }
            setIsPolling(false);
        };
    }, []);

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'local': return 'bg-blue-100 text-blue-800';
            case 'uploaded': return 'bg-green-100 text-green-800';
            case 'web_font': return 'bg-purple-100 text-purple-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getConversionStatusIcon = (status: ConversionStatus) => {
        switch (status) {
            case ConversionStatus.COMPLETED: return <CheckCircle className="h-4 w-4 text-green-600" />;
            case ConversionStatus.FAILED: return <XCircle className="h-4 w-4 text-red-600" />;
            case ConversionStatus.PROCESSING: return <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />;
            case ConversionStatus.QUEUED: return <Clock className="h-4 w-4 text-yellow-600" />;
            default: return null;
        }
    };

    const getConversionStatusColor = (status: ConversionStatus) => {
        return ConversionStatusUtils.getColorClass(status);
    };

    const handleConversion = async (formats: string[] = [FontFormat.WOFF, FontFormat.WOFF2], useBackground = true) => {
        // Stop any existing polling first
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }
        setIsPolling(false);

        setConversionStatus(ConversionStatus.QUEUED);

        // Check if this is a re-conversion
        const isReconversion = conversionData.converted_files && Object.keys(conversionData.converted_files).length > 0;

        try {
            const response = await axios.post(route('admin.fonts.convert', font.id), {
                formats,
                background: useBackground
            });

            if (response.data.status === 'queued') {
                toast.success(isReconversion ?
                    'Font re-conversion started successfully (old files will be deleted)' :
                    'Font conversion started successfully');
                setConversionStatus(ConversionStatus.QUEUED);
                // The useEffect will handle polling automatically
            } else {
                toast.error(response.data.message || 'Failed to start font conversion');
                setConversionStatus(ConversionStatus.FAILED);
            }
        } catch (error: unknown) {
            console.error('Font conversion error:', error);
            let errorMessage = 'Failed to start font conversion';
            if (error instanceof Error) {
                errorMessage = error.message;
            } else if (typeof error === 'object' && error !== null && 'response' in error) {
                const responseError = error as { response?: { data?: { message?: string } } };
                errorMessage = responseError.response?.data?.message || errorMessage;
            }
            toast.error(errorMessage);
            setConversionStatus(ConversionStatus.FAILED);
        }
    };

    const previewTexts = [
        font.preview_text,
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        'abcdefghijklmnopqrstuvwxyz',
        '1234567890',
        '!@#$%^&*()_+-=[]{}|;:,.<>?',
        'The quick brown fox jumps over the lazy dog',
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'
    ];

    const rtlPreviewTexts = font.is_rtl ? [
        font.sample_text_rtl || 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي',
        'سندھی حروف تہجی: ا ب ٻ ت ٽ ث ج ڄ جه چ ح خ د ڊ ڌ ذ ر ڙ ز س ش ص ض ط ظ ع غ ف ڦ ق ڪ گ ڳ گھ ل م ن ڻ و ه ي ٻ',
        'سندھی ارقام: ۱۲۳۴۵۶۷۸۹۰',
        'جملہ کی مثال: یہ سندھی فانٹ کی جانچ کے لیے ایک عام جملہ ہے۔'
    ] : [];

    const fontSizes = [12, 14, 16, 18, 24, 32, 48, 64];

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('font_title', `Font: ${font.display_name}`)} />
            <div className="space-y-8 fade-in">
                <div className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2">
                    <div className="flex items-center gap-4">
                        <Link href={route('admin.fonts.index')}>
                            <Button variant="ghost" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                {t('back_to_fonts', 'Back to Fonts')}
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-lg md:text-2xl font-bold text-gray-900">{font.display_name}</h1>
                            <p className="text-gray-600">{t('font_details_preview', 'Font details and preview')}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Link href={route('admin.fonts.edit', font.id)}>
                            <Button className="rounded-full px-4 py-2 text-sm font-semibold shadow">
                                <Pencil className="h-4 w-4 mr-2" />
                                {t('edit_font', 'Edit Font')}
                            </Button>
                        </Link>
                    </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Font Information */}
                    <div className="lg:col-span-1 space-y-8">
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="text-lg">{t('font_information', 'Font Information')}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <div className="text-sm font-medium text-gray-500">{t('display_name', 'Display Name')}</div>
                                    <div className="text-base">{font.display_name}</div>
                                </div>

                                <div>
                                    <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('slug', 'Slug')}</div>
                                    <div className="text-base font-mono text-sm bg-gray-100 dark:bg-gray-800 dark:text-gray-100 px-2 py-1 rounded">
                                        {font.name}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('css_font_family', 'CSS Font Family')}</div>
                                    <div className="text-base font-mono text-sm bg-gray-100 dark:bg-gray-800 dark:text-gray-100 px-2 py-1 rounded">
                                        {font.family_name}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-sm font-medium text-gray-500">{t('type', 'Type')}</div>
                                    <Badge className={getTypeColor(font.type)}>
                                        {font.type.replace('_', ' ')}
                                    </Badge>
                                </div>

                                <div>
                                    <div className="text-sm font-medium text-gray-500">{t('status', 'Status')}</div>
                                    <Badge className={font.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                                        {font.is_active ? t('active', 'Active') : t('inactive', 'Inactive')}
                                    </Badge>
                                </div>

                                <div>
                                    <div className="text-sm font-medium text-gray-500">{t('sort_order', 'Sort Order')}</div>
                                    <div className="text-base">{font.sort_order}</div>
                                </div>

                                {font.is_rtl && (
                                    <>
                                        <div>
                                            <div className="text-sm font-medium text-gray-500">{t('rtl_support', 'RTL Support')}</div>
                                            <Badge className="bg-blue-100 text-blue-800">{t('enabled', 'Enabled')}</Badge>
                                        </div>

                                        {font.language && (
                                            <div>
                                                <div className="text-sm font-medium text-gray-500">{t('language', 'Language')}</div>
                                                <div className="text-base capitalize">{font.language}</div>
                                            </div>
                                        )}

                                        {font.text_direction && (
                                            <div>
                                                <div className="text-sm font-medium text-gray-500">{t('text_direction', 'Text Direction')}</div>
                                                <Badge variant="outline">
                                                    {font.text_direction.toUpperCase()}
                                                </Badge>
                                            </div>
                                        )}
                                    </>
                                )}

                                {font.type === 'local' && font.file_path && (
                                    <div>
                                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('file_path', 'File Path')}</div>
                                        <div className="text-sm font-mono bg-gray-100 dark:bg-gray-800 dark:text-gray-100 px-2 py-1 rounded break-all">
                                            /fonts/{font.file_path}
                                        </div>
                                    </div>
                                )}

                                {font.type === 'uploaded' && font.file_path && (
                                    <div>
                                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('file_path', 'File Path')}</div>
                                        <div className="text-sm font-mono bg-gray-100 dark:bg-gray-800 dark:text-gray-100 px-2 py-1 rounded break-all">
                                            /storage/{font.file_path}
                                        </div>
                                    </div>
                                )}

                                {font.type === 'web_font' && font.url && (
                                    <div>
                                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('url', 'URL')}</div>
                                        <div className="text-sm font-mono bg-gray-100 dark:bg-gray-800 dark:text-gray-100 px-2 py-1 rounded break-all">
                                            <a
                                                href={font.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                                            >
                                                {font.url}
                                            </a>
                                        </div>
                                    </div>
                                )}

                                {font.description && (
                                    <div>
                                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('description', 'Description')}</div>
                                        <div className="text-base">{font.description}</div>
                                    </div>
                                )}

                                {font.css_properties && Object.keys(font.css_properties).length > 0 && (
                                    <div>
                                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('css_properties', 'CSS Properties')}</div>
                                        <div
                                            className="text-sm font-mono bg-gray-100 dark:bg-gray-800 dark:text-gray-100 px-2 py-1 rounded"
                                            style={{
                                                maxHeight: '200px',
                                                overflowY: 'auto',
                                                whiteSpace: 'pre-wrap',
                                                wordBreak: 'break-all'
                                            }}
                                        >
                                            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                                {JSON.stringify(font.css_properties, null, 2)}
                                            </pre>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="text-lg">{t('metadata', 'Metadata')}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div>
                                    <div className="text-sm font-medium text-gray-500">{t('created', 'Created')}</div>
                                    <div className="text-sm">
                                        {new Date(font.created_at).toLocaleDateString()}
                                        {font.created_by && ` ${t('by', 'by')} ${font.created_by.name}`}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-sm font-medium text-gray-500">{t('last_updated', 'Last Updated')}</div>
                                    <div className="text-sm">
                                        {new Date(font.updated_at).toLocaleDateString()}
                                        {font.updated_by && ` ${t('by', 'by')} ${font.updated_by.name}`}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Font Conversion Information */}
                        {(font.type === 'local' || font.type === 'uploaded') && (
                            <Card className="bg-gradient-to-br from-white/90 to-primary/10 dark:from-neutral-900/90 dark:to-primary/10 rounded-2xl shadow-xl border-none">
                                <CardHeader>
                                    <CardTitle className="text-lg">{t('font_conversion', 'Font Conversion')}</CardTitle>
                                    <CardDescription>
                                        {t('web_font_generation_status', 'Web font generation status and management')}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {/* Conversion Status */}
                                    <div>
                                        <div className="text-sm font-medium text-gray-500 mb-2">{t('conversion_status', 'Conversion Status')}</div>
                                        <div className="flex items-center gap-2">
                                            {conversionStatus === ConversionStatus.PROCESSING && (
                                                <>
                                                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                                                    <Badge className="bg-blue-100 text-blue-800">{t('processing', 'Processing')}</Badge>
                                                </>
                                            )}
                                            {conversionStatus === ConversionStatus.COMPLETED && (
                                                <>
                                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                                    <Badge className="bg-green-100 text-green-800">{t('completed', 'Completed')}</Badge>
                                                </>
                                            )}
                                            {conversionStatus === ConversionStatus.FAILED && (
                                                <>
                                                    <XCircle className="h-4 w-4 text-red-600" />
                                                    <Badge className="bg-red-100 text-red-800">{t('failed', 'Failed')}</Badge>
                                                </>
                                            )}
                                            {conversionStatus === ConversionStatus.QUEUED && (
                                                <>
                                                    <Clock className="h-4 w-4 text-yellow-600" />
                                                    <Badge className="bg-yellow-100 text-yellow-800">{t('queued', 'Queued')}</Badge>
                                                </>
                                            )}
                                            {conversionStatus === ConversionStatus.IDLE && (
                                                <Badge variant="outline">{t('not_converted', 'Not Converted')}</Badge>
                                            )}
                                        </div>
                                        {conversionProgress && (
                                            <div className="text-sm text-gray-600 mt-1">{conversionProgress}</div>
                                        )}
                                    </div>

                                    {/* Available Converted Files */}
                                    {conversionData.converted_files && Object.keys(conversionData.converted_files).length > 0 && (
                                        <div>
                                            <div className="text-sm font-medium text-gray-500 mb-2">{t('available_formats', 'Available Formats')}</div>
                                            <div className="flex flex-wrap gap-2">
                                                {Object.keys(conversionData.converted_files).map((format) => (
                                                    <Badge key={format} variant="secondary" className="text-xs">
                                                        {format.toUpperCase()}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Last Conversion Date */}
                                    {conversionData.last_converted_at && (
                                        <div>
                                            <div className="text-sm font-medium text-gray-500">{t('last_converted', 'Last Converted')}</div>
                                            <div className="text-sm">{new Date(conversionData.last_converted_at).toLocaleString()}</div>
                                        </div>
                                    )}

                                    {/* Conversion Actions */}
                                    <div className="flex flex-wrap gap-2 pt-2">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={conversionStatus === ConversionStatus.PROCESSING || conversionStatus === ConversionStatus.QUEUED}
                                                >
                                                    {conversionStatus === ConversionStatus.PROCESSING ? (
                                                        <>
                                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                            {t('converting', 'Converting...')}
                                                        </>
                                                    ) : conversionStatus === ConversionStatus.QUEUED ? (
                                                        <>
                                                            <Clock className="h-4 w-4 mr-2" />
                                                            {t('queued', 'Queued')}
                                                        </>
                                                    ) : (
                                                        <>
                                                            <RefreshCw className="h-4 w-4 mr-2" />
                                                            {conversionData.converted_files && Object.keys(conversionData.converted_files).length > 0
                                                                ? t('reconvert', 'Re-convert')
                                                                : t('convert', 'Convert')}
                                                        </>
                                                    )}
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>{t('convert_to_formats', 'Convert to Formats')}</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => handleConversion([FontFormat.WOFF, FontFormat.WOFF2])}>
                                                    {t('woff_woff2_recommended', 'WOFF + WOFF2 (Recommended)')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleConversion([FontFormat.WOFF])}>
                                                    {t('woff_only', 'WOFF Only')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleConversion([FontFormat.WOFF2])}>
                                                    {t('woff2_only', 'WOFF2 Only')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleConversion([FontFormat.SVG])}>
                                                    {t('svg_only', 'SVG Only')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleConversion([FontFormat.EOT])}>
                                                    {t('eot_only', 'EOT Only')}
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => handleConversion([FontFormat.WOFF, FontFormat.WOFF2, FontFormat.SVG, FontFormat.EOT])}>
                                                    {t('all_formats', 'All Formats')}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Font Preview */}
                    <div className="lg:col-span-2">
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="text-lg">{t('font_preview', 'Font Preview')}</CardTitle>
                                <CardDescription>
                                    {t('preview_of_font_sizes', `Preview of ${font.display_name} in different sizes and texts`)}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                {/* Size Samples */}
                                <div>
                                    <h3 className="text-lg font-medium mb-4">{t('size_samples', 'Size Samples')}</h3>
                                    <div className="space-y-3">
                                        {fontSizes.map((size) => (
                                            <div key={size} className="space-y-2">
                                                {/* LTR Sample (only if not RTL) */}
                                                {!font.is_rtl && (
                                                    <div className="flex items-center gap-4">
                                                        <div className="text-sm text-gray-500 w-8">{size}px</div>
                                                        <div
                                                            style={{
                                                                fontFamily: font.family_name,
                                                                fontSize: `${size}px`,
                                                                lineHeight: 1.2
                                                            }}
                                                        >
                                                            {t('font_sample_text', 'The quick brown fox jumps over the lazy dog')}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* RTL Sample (if RTL enabled) */}
                                                {font.is_rtl && (
                                                    <div className="flex items-center gap-4">
                                                        <div className="text-sm text-blue-600 w-8 text-xs">{t('rtl', 'RTL')}</div>
                                                        <div
                                                            style={{
                                                                fontFamily: font.family_name,
                                                                fontSize: `${size}px`,
                                                                lineHeight: 1.2,
                                                                direction: 'rtl',
                                                                textAlign: 'right'
                                                            }}
                                                            className="flex-1"
                                                        >
                                                            {font.sample_text_rtl || t('sindhi_sample_text', 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي')}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* RTL Size Showcase - Dedicated RTL preview with larger sizes */}
                                {font.is_rtl && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">{t('rtl_showcase', 'RTL Showcase')}</h3>
                                        <div className="space-y-4">
                                            {rtlPreviewTexts.map((text, index) => (
                                                <div
                                                    key={index}
                                                    className="p-4 border rounded-lg bg-blue-50"
                                                    style={{
                                                        fontFamily: font.family_name,
                                                        direction: 'rtl',
                                                        textAlign: 'right',
                                                        fontSize: index === 0 ? '32px' : index === 1 ? '24px' : '18px',
                                                        lineHeight: 1.4
                                                    }}
                                                >
                                                    {text}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Custom Text Sample */}
                                <div>
                                    <h3 className="text-lg font-medium mb-4">{t('custom_text_sample', 'Custom Text Sample')}</h3>
                                    <div className="space-y-3">
                                        <textarea
                                            value={customText}
                                            onChange={(e) => setCustomText(e.target.value)}
                                            placeholder={t('enter_custom_text', 'Enter custom text to preview...')}
                                            className="w-full p-3 border rounded-lg resize-none"
                                            rows={3}
                                        />
                                        {customText && (
                                            <div
                                                className="p-4 border rounded-lg bg-gray-50"
                                                style={{
                                                    fontFamily: font.family_name,
                                                    fontSize: '20px',
                                                    lineHeight: 1.5,
                                                    direction: font.is_rtl ? 'rtl' : 'ltr',
                                                    textAlign: font.is_rtl ? 'right' : 'left'
                                                }}
                                            >
                                                {customText}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
