import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import {
  Globe,
  Plus,
  Edit,
  Trash2,
  Star,
  StarOff,
  Eye,
  EyeOff,
  GripVertical,
  Languages as LanguagesIcon,
  Settings,
  Users,
  MoreVertical,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { type Language, type User as AuthUser, type BreadcrumbItem } from '@/types';
import FontSettingsModal from '@/components/FontSettingsModal';
import { useTranslation } from '@/contexts/LanguageContext';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { motion } from 'framer-motion';

interface Font {
  id: number;
  name: string;
  display_name: string;
  family_name: string;
  type: 'system' | 'local' | 'uploaded' | 'web_font';
  is_active: boolean;
}

interface Props {
  languages: Language[];
  auth: { user: AuthUser };
  availableFonts?: Font[];
}

export default function LanguagesIndex({ languages, auth, availableFonts = [] }: Props) {
  const { t } = useTranslation();

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('languages', 'Languages'), href: route('admin.languages.index') },
  ];
  const [createDialog, setCreateDialog] = useState(false);
  const [editDialog, setEditDialog] = useState<{ open: boolean; language: Language | null }>({
    open: false,
    language: null,
  });
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; language: Language | null }>({
    open: false,
    language: null,
  });
  const [filterContext, setFilterContext] = useState<'all' | 'admin' | 'frontend'>('all');

  const [formData, setFormData] = useState({
    name: '',
    native_name: '',
    code: '',
    locale: '',
    flag_emoji: '',
    flag_icon: '',
    is_rtl: false,
    is_active: true,
    is_default: false,
    is_admin_active: true,
    is_frontend_active: false,
    is_admin_default: false,
    is_frontend_default: false,
    sort_order: 0,
    meta: {} as Record<string, unknown>,
  });

  const handleCreate = () => {
    const payload = {
      ...formData,
      meta: JSON.stringify(formData.meta)
    };

    router.post(route('admin.languages.store'), payload, {
      onSuccess: () => {
        setCreateDialog(false);
        resetForm();
        toast.success(t('language_created_successfully', 'Language created successfully'));
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleEdit = (language: Language) => {
    setFormData({
      name: language.name,
      native_name: language.native_name,
      code: language.code,
      locale: language.locale,
      flag_emoji: language.flag_emoji || '',
      flag_icon: language.flag_icon || '',
      is_rtl: language.is_rtl,
      is_active: language.is_active,
      is_default: language.is_default,
      is_admin_active: language.is_admin_active,
      is_frontend_active: language.is_frontend_active,
      is_admin_default: language.is_admin_default,
      is_frontend_default: language.is_frontend_default,
      sort_order: language.sort_order,
      meta: language.meta || {},
    });
    setEditDialog({ open: true, language });
  };

  const handleUpdate = () => {
    if (!editDialog.language) return;

    const payload = {
      ...formData,
      meta: JSON.stringify(formData.meta)
    };

    router.put(route('admin.languages.update', editDialog.language.id), payload, {
      onSuccess: () => {
        setEditDialog({ open: false, language: null });
        resetForm();
        toast.success(t('language_updated_successfully', 'Language updated successfully'));
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleDelete = () => {
    if (!deleteDialog.language) return;

    router.delete(route('admin.languages.destroy', deleteDialog.language.id), {
      onSuccess: () => {
        setDeleteDialog({ open: false, language: null });
        toast.success(t('language_deleted_successfully', 'Language deleted successfully'));
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleToggleStatus = (language: Language) => {
    router.post(route('admin.languages.toggleStatus', language.id), {}, {
      onSuccess: () => {
        toast.success(language.is_active 
          ? t('language_deactivated_successfully', 'Language deactivated successfully')
          : t('language_activated_successfully', 'Language activated successfully')
        );
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleSetDefault = (language: Language) => {
    router.post(route('admin.languages.setDefault', language.id), {}, {
      onSuccess: () => {
        toast.success(t('default_language_updated_successfully', 'Default language updated successfully'));
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleSetAdminDefault = (language: Language) => {
    router.post(route('admin.languages.setAdminDefault', language.id), {}, {
      onSuccess: () => {
        toast.success(t('admin_default_language_updated_successfully', 'Admin default language updated successfully'));
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleSetFrontendDefault = (language: Language) => {
    router.post(route('admin.languages.setFrontendDefault', language.id), {}, {
      onSuccess: () => {
        toast.success(t('frontend_default_language_updated_successfully', 'Frontend default language updated successfully'));
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleToggleAdminStatus = (language: Language) => {
    router.post(route('admin.languages.toggleAdminStatus', language.id), {}, {
      onSuccess: () => {
        toast.success(language.is_admin_active 
          ? t('language_admin_deactivated_successfully', 'Language deactivated for admin successfully')
          : t('language_admin_activated_successfully', 'Language activated for admin successfully')
        );
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const handleToggleFrontendStatus = (language: Language) => {
    router.post(route('admin.languages.toggleFrontendStatus', language.id), {}, {
      onSuccess: () => {
        toast.success(language.is_frontend_active 
          ? t('language_frontend_deactivated_successfully', 'Language deactivated for frontend successfully')
          : t('language_frontend_activated_successfully', 'Language activated for frontend successfully')
        );
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      native_name: '',
      code: '',
      locale: '',
      flag_emoji: '',
      flag_icon: '',
      is_rtl: false,
      is_active: true,
      is_default: false,
      is_admin_active: true,
      is_frontend_active: false,
      is_admin_default: false,
      is_frontend_default: false,
      sort_order: 0,
      meta: {},
    });
  };

  // Filter languages based on context
  const getFilteredLanguages = () => {
    switch (filterContext) {
      case 'admin':
        return languages.filter(lang => lang.is_admin_active);
      case 'frontend':
        return languages.filter(lang => lang.is_frontend_active);
      default:
        return languages;
    }
  };

  const filteredLanguages = getFilteredLanguages();

  const renderLanguageDisplay = (language: Language) => {
    const flag = language.flag_emoji || language.flag_icon;
    return (
      <div className="flex items-center gap-3">
        {flag && <span className="text-lg">{flag}</span>}
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium">{language.name}</span>
            {language.native_name && language.native_name !== language.name && (
              <span className="text-sm text-muted-foreground">
                ({language.native_name})
              </span>
            )}
            {/* Frontend availability indicator */}
            {language.is_frontend_active && (
              <Badge variant="outline" className="text-xs border-orange-300 text-orange-700 bg-orange-50">
                <Users className="h-2 w-2 mr-1" />
                {t('public', 'Public')}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{language.code}</span>
            <span>•</span>
            <span>{language.locale}</span>
            {language.is_rtl && (
              <>
                <span>•</span>
                <Badge variant="secondary" className="text-xs">{t('rtl', 'RTL')}</Badge>
              </>
            )}
            {/* Frontend status indicator */}
            {language.is_frontend_active && (
              <>
                <span>•</span>
                <span className="text-orange-600 text-xs font-medium">
                  {t('frontend_available', 'Frontend Available')}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderLanguageStatus = (language: Language) => {
    const badges = [];

    // Priority badges first - defaults
    if (language.is_admin_default) {
      badges.push(
        <Badge key="admin-default" className="text-xs bg-blue-100 text-blue-800 border-blue-200 font-medium">
          <Settings className="h-3 w-3 mr-1" />
          {t('admin_default', 'Admin Default')}
        </Badge>
      );
    }

    if (language.is_frontend_default) {
      badges.push(
        <Badge key="frontend-default" className="text-xs bg-orange-100 text-orange-800 border-orange-200 font-medium">
          <Users className="h-3 w-3 mr-1" />
          {t('frontend_default', 'Frontend Default')}
        </Badge>
      );
    }

    // Active status badges
    if (language.is_admin_active && !language.is_admin_default) {
      badges.push(
        <Badge key="admin-active" variant="outline" className="text-xs border-blue-300 text-blue-700">
          <Settings className="h-3 w-3 mr-1" />
          {t('admin_active', 'Admin Active')}
        </Badge>
      );
    }

    if (language.is_frontend_active && !language.is_frontend_default) {
      badges.push(
        <Badge key="frontend-active" variant="outline" className="text-xs border-orange-300 text-orange-700">
          <Users className="h-3 w-3 mr-1" />
          {t('frontend_active', 'Frontend Active')}
        </Badge>
      );
    }

    // Special badge for languages available in both contexts
    if (language.is_admin_active && language.is_frontend_active) {
      badges.push(
        <Badge key="dual-context" className="text-xs bg-green-100 text-green-800 border-green-200">
          <Globe className="h-3 w-3 mr-1" />
          Both Contexts
        </Badge>
      );
    }

    // Inactive frontend warning
    if (!language.is_frontend_active && language.is_active) {
      badges.push(
        <Badge key="frontend-inactive" variant="outline" className="text-xs border-orange-200 text-orange-500 bg-orange-50">
          <Users className="h-3 w-3 mr-1" />
          {t('frontend_disabled', 'Frontend Disabled')}
        </Badge>
      );
    }

    // General status
    badges.push(
      <Badge key="general" variant={language.is_active ? 'default' : 'secondary'} className="text-xs">
        {language.is_active ? t('active', 'Active') : t('inactive', 'Inactive')}
      </Badge>
    );

    return <div className="flex items-center gap-1 flex-wrap">{badges}</div>;
  };

  return (
    <TooltipProvider>
      <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
        <Head title={t('languages', 'Languages')} />

        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <LanguagesIcon className="h-6 w-6" />
              <h1 className="text-2xl font-bold">{t('languages', 'Languages')}</h1>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button onClick={() => setCreateDialog(true)} className="cursor-pointer rounded-full shadow hover:shadow-lg transition-all">
                  <Plus className="h-4 w-4 mr-2" />
                  {t('add_language', 'Add Language')}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={5}>
                <p>{t('add_language_tooltip', 'Add New Language - Create a new language with separate admin and frontend configuration options')}</p>
              </TooltipContent>
            </Tooltip>
          </motion.div>

          {/* Frontend Languages Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="w-full grid grid-cols-1 md:grid-cols-4 gap-8 my-8"
          >
            {[
              {
                key: 'frontend',
                icon: <Users className="h-7 w-7 text-orange-600" />, 
                title: t('frontend_active', 'Frontend Active'),
                count: languages.filter(lang => lang.is_frontend_active).length,
                color: 'from-orange-100/80 to-orange-50/60',
                badge: 'bg-orange-100 text-orange-800 border-orange-200',
                desc: t('available_for_website_visitors', 'Available for website visitors'),
                langs: languages.filter(lang => lang.is_frontend_active),
                badgeColor: 'bg-orange-200 text-orange-800',
                defaultKey: 'is_frontend_default',
                iconBg: 'bg-orange-100',
              },
              {
                key: 'admin',
                icon: <Settings className="h-7 w-7 text-blue-600" />, 
                title: t('admin_active', 'Admin Active'),
                count: languages.filter(lang => lang.is_admin_active).length,
                color: 'from-blue-100/80 to-blue-50/60',
                badge: 'bg-blue-100 text-blue-800 border-blue-200',
                desc: t('available_for_admin_panel', 'Available for admin panel'),
                langs: languages.filter(lang => lang.is_admin_active),
                badgeColor: 'bg-blue-200 text-blue-800',
                defaultKey: 'is_admin_default',
                iconBg: 'bg-blue-100',
              },
              {
                key: 'both',
                icon: <Globe className="h-7 w-7 text-green-600" />, 
                title: t('both_contexts', 'Both Contexts'),
                count: languages.filter(lang => lang.is_admin_active && lang.is_frontend_active).length,
                color: 'from-green-100/80 to-green-50/60',
                badge: 'bg-green-100 text-green-800 border-green-200',
                desc: t('admin_frontend_ready', 'Admin & Frontend ready'),
                langs: languages.filter(lang => lang.is_admin_active && lang.is_frontend_active),
                badgeColor: 'bg-green-200 text-green-800',
                defaultKey: 'is_admin_default',
                iconBg: 'bg-green-100',
              },
              {
                key: 'total',
                icon: <LanguagesIcon className="h-7 w-7 text-gray-600" />, 
                title: t('total_languages', 'Total Languages'),
                count: languages.length,
                color: 'from-gray-100/80 to-gray-50/60',
                badge: 'bg-gray-100 text-gray-800 border-gray-200',
                desc: t('all_configured_languages', 'All configured languages'),
                langs: [],
                badgeColor: '',
                defaultKey: '',
                iconBg: 'bg-gray-100',
              },
            ].map(card => (
              <motion.div
                key={card.key}
                whileHover={{ scale: 1.04 }}
                className={`relative rounded-2xl shadow-xl bg-gradient-to-br ${card.color} p-7 flex flex-col gap-4 border border-neutral-200 dark:border-neutral-800 animate-fade-in-up transition-all duration-200 hover:scale-[1.03] hover:shadow-2xl`}
              >
                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-3`}>
                    <div className={`rounded-full p-2 ${card.iconBg} shadow-md`}>{card.icon}</div>
                    <span className="font-bold text-lg">{card.title}</span>
                  </div>
                  <span className={`rounded-full px-4 py-1 text-base font-bold shadow ${card.badge}`}>{card.count}</span>
                </div>
                <p className="text-sm text-muted-foreground mb-2">{card.desc}</p>
                <div className="space-y-1">
                  {card.langs.length > 0 && card.langs.map(lang => (
                    <div key={lang.id} className="flex items-center gap-2 text-xs">
                      <span>{lang.flag_emoji || '🌐'}</span>
                      <span className="font-medium">{lang.name}</span>
                      {(card.key === 'frontend' && lang.is_frontend_default) && (
                        <Badge variant="secondary" className={`rounded-full px-2 py-0.5 text-xs shadow ${card.badgeColor}`}>{t('default', 'Default')}</Badge>
                      )}
                      {(card.key === 'admin' && lang.is_admin_default) && (
                        <Badge variant="secondary" className={`rounded-full px-2 py-0.5 text-xs shadow ${card.badgeColor}`}>{t('default', 'Default')}</Badge>
                      )}
                      {(card.key === 'both' && (lang.is_admin_default || lang.is_frontend_default)) && (
                        <Badge variant="secondary" className={`rounded-full px-2 py-0.5 text-xs shadow ${card.badgeColor}`}>{t('default', 'Default')}</Badge>
                      )}
                    </div>
                  ))}
                  {card.key === 'total' && (
                    <>
                      <div className="text-xs text-gray-600">{t('active', 'Active')}: {languages.filter(lang => lang.is_active).length}</div>
                      <div className="text-xs text-gray-600">{t('inactive', 'Inactive')}: {languages.filter(lang => !lang.is_active).length}</div>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Context Filter Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="sticky top-[90px] z-20 w-full flex flex-wrap gap-3 items-center bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl py-4 px-8 rounded-2xl shadow-md mb-8 border border-neutral-200 dark:border-neutral-800"
          >
            <span className="text-base text-muted-foreground mr-2 font-semibold">{t('filter_by_context', 'Filter by context')}:</span>
            <Button
              variant={filterContext === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterContext('all')}
              className={`rounded-full px-5 py-2 text-base font-semibold shadow transition-all cursor-pointer ${filterContext === 'all' ? 'bg-primary/90 text-white' : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-primary'}`}
            >
              <LanguagesIcon className="h-4 w-4 mr-1" />
              {t('all', 'All')} ({languages.length})
            </Button>
            <Button
              variant={filterContext === 'frontend' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterContext('frontend')}
              className={`rounded-full px-5 py-2 text-base font-semibold shadow transition-all cursor-pointer ${filterContext === 'frontend' ? 'bg-orange-600 text-white' : 'bg-white dark:bg-neutral-900 border border-orange-200 text-orange-700'}`}
            >
              <Users className="h-4 w-4 mr-1" />
              {t('frontend', 'Frontend')} ({languages.filter(lang => lang.is_frontend_active).length})
            </Button>
            {filterContext === 'frontend' && (
              <div className="ml-2">
                <FontSettingsModal
                  languages={languages.filter(lang => lang.is_frontend_active)}
                  availableFonts={availableFonts}
                />
              </div>
            )}
            <Button
              variant={filterContext === 'admin' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterContext('admin')}
              className={`rounded-full px-5 py-2 text-base font-semibold shadow transition-all cursor-pointer ${filterContext === 'admin' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-neutral-900 border border-blue-200 text-blue-700'}`}
            >
              <Settings className="h-4 w-4 mr-1" />
              {t('admin', 'Admin')} ({languages.filter(lang => lang.is_admin_active).length})
            </Button>
          </motion.div>

          {/* Frontend Languages Quick Access */}
          {languages.filter(lang => lang.is_frontend_active).length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="w-full border-none bg-gradient-to-br from-orange-50/80 via-white/90 to-orange-100/60 dark:from-orange-900/30 dark:via-neutral-900/80 dark:to-orange-900/30 shadow-2xl rounded-3xl p-0 mb-10 overflow-visible animate-fade-in-up">
                <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-10 pt-10 pb-4 bg-white/80 dark:bg-neutral-900/80 rounded-t-3xl border-b border-orange-200/60 dark:border-orange-900/40 sticky top-[170px] z-10">
                  <CardTitle className="flex items-center gap-3 text-2xl font-bold text-orange-800">
                    <Users className="h-7 w-7" />
                    {t('frontend_active_languages', 'Frontend Active Languages')}
                    <Badge className="rounded-full px-3 py-1 bg-orange-200 text-orange-800 text-base font-bold shadow">
                      {languages.filter(lang => lang.is_frontend_active).length} {t('active', 'Active')}
                    </Badge>
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <FontSettingsModal
                      languages={languages.filter(lang => lang.is_frontend_active)}
                      availableFonts={availableFonts}
                    />
                  </div>
                  <p className="text-base text-orange-700 mt-2 font-light">
                    {t('languages_available_for_visitors', 'Languages currently available for website visitors in the language switcher')}
                  </p>
                </CardHeader>
                <CardContent className="px-10 py-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {languages.filter(lang => lang.is_frontend_active).map(language => (
                      <div
                        key={language.id}
                        className="flex items-center justify-between p-6 bg-white/80 dark:bg-neutral-900/80 rounded-2xl border border-orange-200/60 dark:border-orange-900/40 shadow-xl transition-all duration-200 hover:scale-[1.03] hover:shadow-2xl gap-4 animate-fade-in-up"
                      >
                        <div className="flex items-center gap-4">
                          {language.flag_emoji && (
                            <span className="text-2xl">{language.flag_emoji}</span>
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-lg text-gray-900 dark:text-white">{language.name}</span>
                              {language.is_frontend_default && (
                                <Badge className="rounded-full px-2 py-0.5 text-xs bg-orange-200 text-orange-800 shadow">
                                  {t('default', 'Default')}
                                </Badge>
                              )}
                            </div>
                            <div className="text-base text-gray-600 dark:text-gray-300">
                              {language.code} • {language.locale}
                              {language.is_rtl && <span className="ml-2 text-orange-600">{t('rtl', 'RTL')}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {language.is_admin_active && (
                            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shadow">
                              <Settings className="h-4 w-4 text-blue-600" />
                            </div>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleFrontendStatus(language)}
                            className="hover:bg-orange-100 rounded-full shadow"
                          >
                            <EyeOff className="h-5 w-5 text-orange-600" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <div className="w-full flex justify-center px-2 md:px-8 lg:px-16 xl:px-32 2xl:px-0">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="relative w-full"
            >
              <Card className="relative w-full border-none bg-gradient-to-br from-primary/10 via-white/80 to-neutral-100 dark:from-primary/20 dark:via-neutral-900/80 dark:to-neutral-900 shadow-2xl rounded-3xl p-0 overflow-visible">
                {/* Optional background pattern overlay */}
                <div className="absolute inset-0 pointer-events-none z-0" style={{background: 'radial-gradient(circle at 80% 20%, rgba(0,0,0,0.03) 0, transparent 70%)'}} />
                <CardHeader className="sticky top-0 z-10 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl rounded-t-3xl px-12 pt-10 pb-6 border-b border-neutral-200 dark:border-neutral-800 shadow-md w-full">
                  <CardTitle className="flex items-center gap-3 text-3xl font-black tracking-tight text-primary mb-2 w-full">
                    <LanguagesIcon className="h-8 w-8" />
                    {t('language_management', 'Language Management')}
                  </CardTitle>
                  <p className="text-lg text-muted-foreground font-light mb-4 w-full">
                    {t('manage_languages_description', 'Manage languages for admin and frontend contexts separately.')}
                    <span className="block mt-2">
                      <span className="inline-flex items-center gap-1 mr-6">
                        <Settings className="h-4 w-4 text-blue-600" />
                        <span className="text-blue-600 font-semibold">{t('blue', 'Blue')}</span> = {t('admin_panel', 'Admin Panel')}
                      </span>
                      <span className="inline-flex items-center gap-1 mr-6">
                        <Users className="h-4 w-4 text-orange-600" />
                        <span className="text-orange-600 font-semibold">{t('orange', 'Orange')}</span> = {t('public_website', 'Public Website')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-4 w-4 text-green-600" />
                        <span className="text-green-600 font-semibold">{t('green', 'Green')}</span> = {t('available_for_both', 'Available for Both')}
                      </span>
                    </span>
                  </p>
                </CardHeader>
                <div className="h-2" />
                <CardContent className="px-12 pb-14 pt-2 w-full">
                  <div className="space-y-10 w-full">
                    {filteredLanguages.length === 0 ? (
                      <div className="text-center py-16 text-muted-foreground text-xl w-full">
                        {filterContext === 'all'
                          ? t('no_languages_found', 'No languages found. Add your first language to get started.')
                          : t('no_languages_active_for_context', 'No languages active for {{context}} context.', { context: filterContext })
                        }
                      </div>
                    ) : (
                      filteredLanguages.map((language, idx) => (
                        <div
                          key={language.id}
                          className={`flex items-center justify-between p-10 border border-neutral-200 dark:border-neutral-800 rounded-3xl bg-white/70 dark:bg-neutral-900/70 shadow-2xl transition-all duration-300 hover:scale-[1.025] hover:shadow-3xl group relative backdrop-blur-2xl gap-10 overflow-visible animate-fade-in-up w-full ${
                            language.is_admin_default || language.is_frontend_default
                              ? 'border-primary/70 bg-primary/10'
                              : language.is_frontend_active && language.is_admin_active
                              ? 'border-green-200 bg-green-50/60'
                              : language.is_frontend_active
                              ? 'border-orange-200 bg-orange-50/60'
                              : 'border-gray-200'
                          }`}
                          style={{ marginBottom: 32, boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.10)' }}
                        >
                          <div className="flex items-center gap-10 w-full">
                            <GripVertical className="h-6 w-6 text-muted-foreground cursor-move opacity-60" />
                            {/* Enhanced language display with context indicators */}
                            <div className="flex items-center gap-6 w-full">
                              {renderLanguageDisplay(language)}
                              {/* Quick context indicators */}
                              <div className="flex items-center gap-3 ml-4">
                                {language.is_frontend_active && (
                                  <div className={`flex items-center justify-center w-9 h-9 rounded-full shadow-md ${
                                    language.is_frontend_default ? 'bg-orange-200' : 'bg-orange-100'
                                  }`}>
                                    <Users className={`h-5 w-5 ${
                                      language.is_frontend_default ? 'text-orange-800' : 'text-orange-600'
                                    }`} />
                                  </div>
                                )}
                                {language.is_admin_active && (
                                  <div className={`flex items-center justify-center w-9 h-9 rounded-full shadow-md ${
                                    language.is_admin_default ? 'bg-blue-200' : 'bg-blue-100'
                                  }`}>
                                    <Settings className={`h-5 w-5 ${
                                      language.is_admin_default ? 'text-blue-800' : 'text-blue-600'
                                    }`} />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-10 w-full">
                            <div className="flex items-center gap-3 flex-wrap w-full">
                              {/* Modernized badges */}
                              {renderLanguageStatus(language)}
                            </div>
                            {/* Dropdown for actions */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="rounded-full cursor-pointer transition-all duration-150 hover:bg-neutral-200/70 dark:hover:bg-neutral-800/70 border border-transparent hover:border-primary focus:border-primary focus:bg-primary/10 shadow-md">
                                  <MoreVertical className="h-6 w-6 text-neutral-500 group-hover:text-primary transition-colors" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-2xl shadow-2xl cursor-pointer min-w-[260px] border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl p-2">
                                <DropdownMenuItem onClick={() => handleEdit(language)} className="rounded-xl px-4 py-3 gap-3 hover:bg-primary/10 transition-all text-base">
                                  <Edit className="h-5 w-5" /> <span>{t('edit', 'Edit')}</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleToggleAdminStatus(language)} className="rounded-xl px-4 py-3 gap-3 hover:bg-blue-100/60 dark:hover:bg-blue-900/30 transition-all text-base">
                                  <Settings className={`h-5 w-5 ${language.is_admin_active ? 'text-blue-600' : 'text-gray-400'}`} />
                                  <span>{language.is_admin_active ? t('deactivate', 'Deactivate') : t('activate', 'Activate')} {t('for_admin_panel_toggle_tooltip', 'for Admin Panel')}</span>
                                </DropdownMenuItem>
                                {!language.is_admin_default && language.is_admin_active && (
                                  <DropdownMenuItem onClick={() => handleSetAdminDefault(language)} className="rounded-xl px-4 py-3 gap-3 hover:bg-blue-100/60 dark:hover:bg-blue-900/30 transition-all text-base">
                                    <Star className="h-5 w-5 text-blue-600 fill-blue-600" />
                                    <span>{t('set_admin_default_tooltip', 'Set as Admin Panel Default')}</span>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handleToggleFrontendStatus(language)} className="rounded-xl px-4 py-3 gap-3 hover:bg-orange-100/60 dark:hover:bg-orange-900/30 transition-all text-base">
                                  <Users className={`h-5 w-5 ${language.is_frontend_active ? 'text-orange-600' : 'text-gray-400'}`} />
                                  <span>{language.is_frontend_active ? t('deactivate', 'Deactivate') : t('activate', 'Activate')} {t('for_public_website', 'for Public Website')}</span>
                                </DropdownMenuItem>
                                {!language.is_frontend_default && language.is_frontend_active && (
                                  <DropdownMenuItem onClick={() => handleSetFrontendDefault(language)} className="rounded-xl px-4 py-3 gap-3 hover:bg-orange-100/60 dark:hover:bg-orange-900/30 transition-all text-base">
                                    <Star className="h-5 w-5 text-orange-600 fill-orange-600" />
                                    <span>{t('set_public_website_default', 'Set as Public Website Default')}</span>
                                  </DropdownMenuItem>
                                )}
                                {!language.is_admin_default && !language.is_frontend_default && (
                                  <DropdownMenuItem onClick={() => handleSetDefault(language)} className="rounded-xl px-4 py-3 gap-3 hover:bg-primary/10 transition-all text-base">
                                    <StarOff className="h-5 w-5" />
                                    <span>{t('set_default_language_tooltip', 'Set as default language')}</span>
                                  </DropdownMenuItem>
                                )}
                                <div className="my-2 border-t border-neutral-200 dark:border-neutral-800" />
                                <DropdownMenuItem onClick={() => setDeleteDialog({ open: true, language })} variant="destructive" className="rounded-xl px-4 py-3 gap-3 hover:bg-red-100/60 dark:hover:bg-red-900/30 transition-all text-base shadow-md">
                                  <Trash2 className="h-5 w-5 text-red-600" /> <span className="font-bold text-red-700">{t('delete', 'Delete')}</span>
                                </DropdownMenuItem>
                                <div className="my-2 border-t border-neutral-200 dark:border-neutral-800" />
                                <DropdownMenuItem asChild className="rounded-xl px-4 py-3 gap-3 hover:bg-primary/10 transition-all text-base">
                                  <Link href={route('admin.translations.model', 'languages')} className="flex items-center">
                                    <Globe className="h-5 w-5" /> <span>{t('manage_translations_tooltip', 'Manage Translations')}</span>
                                  </Link>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Create Language Dialog */}
          <Dialog open={createDialog} onOpenChange={setCreateDialog}>
            <DialogContent className="max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border p-0">
              <DialogHeader className="px-8 pt-8 pb-2">
                <DialogTitle className="text-2xl font-bold mb-1">{t('add_new_language', 'Add New Language')}</DialogTitle>
                <DialogDescription className="text-base text-muted-foreground mb-2">{t('add_language_description', 'Add a new language to your site. Configure availability for admin and frontend contexts.')}</DialogDescription>
              </DialogHeader>
              <div className="border-b border-neutral-200 dark:border-neutral-800 mx-8 mb-6" />
              <div className="space-y-6 px-8 pb-8">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('basic_information', 'Basic Information')}</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">{t('language_name', 'Language Name')}</Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="English"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={5}>
                          <p>Enter the language name in English (e.g., English, Spanish, French)</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="native_name">{t('native_name', 'Native Name')}</Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Input
                            id="native_name"
                            value={formData.native_name}
                            onChange={(e) => setFormData({ ...formData, native_name: e.target.value })}
                            placeholder="English"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={5}>
                          <p>Enter the language name in its native script (e.g., English, Español, Français)</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="code">{t('language_code', 'Language Code')}</Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Input
                            id="code"
                            value={formData.code}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                            placeholder="en"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={5}>
                          <p>ISO 639-1 two-letter language code (e.g., en, es, fr, de, ar)</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="locale">{t('locale', 'Locale')}</Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Input
                            id="locale"
                            value={formData.locale}
                            onChange={(e) => setFormData({ ...formData, locale: e.target.value })}
                            placeholder="en_US"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={5}>
                          <p>Locale identifier with country code (e.g., en_US, es_ES, fr_FR, de_DE, ar_SA)</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="flag_emoji">{t('flag_emoji', 'Flag Emoji')}</Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Input
                            id="flag_emoji"
                            value={formData.flag_emoji}
                            onChange={(e) => setFormData({ ...formData, flag_emoji: e.target.value })}
                            placeholder="🇺🇸"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={5}>
                          <p>Country flag emoji to represent this language visually (e.g., 🇺🇸, 🇪🇸, 🇫🇷)</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="sort_order">{t('sort_order', 'Sort Order')}</Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Input
                            id="sort_order"
                            type="number"
                            value={formData.sort_order}
                            onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                            placeholder="0"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={5}>
                          <p>Numeric order for sorting languages (lower numbers appear first)</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <ModernToggle
                          id="is_rtl"
                          checked={formData.is_rtl}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_rtl: checked })}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="right" sideOffset={5}>
                        <p>Enable for right-to-left languages like Arabic, Hebrew, Urdu, etc.</p>
                      </TooltipContent>
                    </Tooltip>
                    <Label htmlFor="is_rtl">{t('right_to_left_rtl', 'Right-to-Left (RTL)')}</Label>
                  </div>
                </div>

                {/* Context Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('context_settings', 'Context Settings')}</h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4 p-4 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        <h4 className="font-medium">{t('admin_context', 'Admin Context')}</h4>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <ModernToggle
                                id="is_admin_active"
                                checked={formData.is_admin_active}
                                onCheckedChange={(checked) => setFormData({ ...formData, is_admin_active: checked })}
                              />
                            </TooltipTrigger>
                            <TooltipContent side="right" sideOffset={5}>
                              <p>Make this language available in the admin panel and backend operations</p>
                            </TooltipContent>
                          </Tooltip>
                          <Label htmlFor="is_admin_active">Active in Admin</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <ModernToggle
                                id="is_admin_default"
                                checked={formData.is_admin_default}
                                onCheckedChange={(checked) => setFormData({ ...formData, is_admin_default: checked })}
                              />
                            </TooltipTrigger>
                            <TooltipContent side="right" sideOffset={5}>
                              <p>Set as the default language for admin users and backend operations</p>
                            </TooltipContent>
                          </Tooltip>
                          <Label htmlFor="is_admin_default">Admin Default</Label>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 p-4 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <h4 className="font-medium">{t('frontend_context', 'Frontend Context')}</h4>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <ModernToggle
                                id="is_frontend_active"
                                checked={formData.is_frontend_active}
                                onCheckedChange={(checked) => setFormData({ ...formData, is_frontend_active: checked })}
                              />
                            </TooltipTrigger>
                            <TooltipContent side="right" sideOffset={5}>
                              <p>Make this language available for website visitors and public pages</p>
                            </TooltipContent>
                          </Tooltip>
                          <Label htmlFor="is_frontend_active">{t('active_in_frontend', 'Active in Frontend')}</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <ModernToggle
                                id="is_frontend_default"
                                checked={formData.is_frontend_default}
                                onCheckedChange={(checked) => setFormData({ ...formData, is_frontend_default: checked })}
                              />
                            </TooltipTrigger>
                            <TooltipContent side="right" sideOffset={5}>
                              <p>Set as the default language for website visitors and public content</p>
                            </TooltipContent>
                          </Tooltip>
                          <Label htmlFor="is_frontend_default">{t('frontend_default', 'Frontend Default')}</Label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* General Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('general_settings', 'General Settings')}</h3>
                  <div className="flex items-center space-x-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <ModernToggle
                          id="is_active"
                          checked={formData.is_active}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="right" sideOffset={5}>
                        <p>Global activation toggle - Controls whether this language is available at all</p>
                      </TooltipContent>
                    </Tooltip>
                    <Label htmlFor="is_active">{t('generally_active', 'Generally Active')}</Label>
                  </div>
                </div>
              </div>

              <DialogFooter className="flex flex-row justify-end gap-4 px-8 pb-8 pt-2">
                <Button variant="outline" onClick={() => setCreateDialog(false)} className="rounded-full px-6 py-2 font-semibold shadow hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all">
                  {t('cancel', 'Cancel')}
                </Button>
                <Button onClick={handleCreate} className="rounded-full px-6 py-2 font-semibold shadow bg-primary text-primary-foreground hover:bg-primary/90 transition-all">
                  {t('create_language', 'Create Language')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Edit Language Dialog */}
          <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ open, language: null })}>
            <DialogContent className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-white/80 dark:bg-neutral-900/90 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 backdrop-blur-xl p-0">
              <div className="absolute inset-0 pointer-events-none z-0" style={{background: 'radial-gradient(circle at 80% 20%, rgba(0,0,0,0.04) 0, transparent 70%)'}} />
              <DialogHeader className="px-8 pt-8 pb-2">
                <DialogTitle className="text-2xl font-bold mb-1">{t('edit_language', 'Edit Language')}</DialogTitle>
                <DialogDescription className="text-base text-muted-foreground mb-2">{t('update_language_settings', 'Update language settings and context availability.')}</DialogDescription>
              </DialogHeader>
              <div className="border-b border-neutral-200 dark:border-neutral-800 mx-8 mb-6" />
              <div className="space-y-6 px-8 pb-8">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('basic_information', 'Basic Information')}</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit_name">{t('language_name', 'Language Name')}</Label>
                      <Input
                        id="edit_name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="English"
                        title="Enter the language name in English (e.g., English, Spanish, French)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit_native_name">{t('native_name', 'Native Name')}</Label>
                      <Input
                        id="edit_native_name"
                        value={formData.native_name}
                        onChange={(e) => setFormData({ ...formData, native_name: e.target.value })}
                        placeholder="English"
                        title="Enter the language name in its native script (e.g., English, Español, Français)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit_code">{t('language_code', 'Language Code')}</Label>
                      <Input
                        id="edit_code"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        placeholder="en"
                        title="ISO 639-1 two-letter language code (e.g., en, es, fr, de, ar)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit_locale">{t('locale', 'Locale')}</Label>
                      <Input
                        id="edit_locale"
                        value={formData.locale}
                        onChange={(e) => setFormData({ ...formData, locale: e.target.value })}
                        placeholder="en_US"
                        title="Locale identifier with country code (e.g., en_US, es_ES, fr_FR, de_DE, ar_SA)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit_flag_emoji">{t('flag_emoji', 'Flag Emoji')}</Label>
                      <Input
                        id="edit_flag_emoji"
                        value={formData.flag_emoji}
                        onChange={(e) => setFormData({ ...formData, flag_emoji: e.target.value })}
                        placeholder="🇺🇸"
                        title="Country flag emoji to represent this language visually (e.g., 🇺🇸, 🇪🇸, 🇫🇷)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit_sort_order">{t('sort_order', 'Sort Order')}</Label>
                      <Input
                        id="edit_sort_order"
                        type="number"
                        value={formData.sort_order}
                        onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                        placeholder="0"
                        title="Numeric order for sorting languages (lower numbers appear first)"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <ModernToggle
                      id="edit_is_rtl"
                      checked={formData.is_rtl}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_rtl: checked })}
                      title="Enable for right-to-left languages like Arabic, Hebrew, Urdu, etc."
                    />
                    <Label htmlFor="edit_is_rtl" title="Enable for right-to-left languages like Arabic, Hebrew, Urdu, etc.">{t('right_to_left_rtl', 'Right-to-Left (RTL)')}</Label>
                  </div>
                </div>

                {/* Context Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('context_settings', 'Context Settings')}</h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4 p-4 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        <h4 className="font-medium">{t('admin_context', 'Admin Context')}</h4>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <ModernToggle
                            id="edit_is_admin_active"
                            checked={formData.is_admin_active}
                            onCheckedChange={(checked) => setFormData({ ...formData, is_admin_active: checked })}
                            title="Make this language available in the admin panel and backend operations"
                          />
                          <Label htmlFor="edit_is_admin_active" title="Make this language available in the admin panel and backend operations">{t('active_in_admin', 'Active in Admin')}</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <ModernToggle
                            id="edit_is_admin_default"
                            checked={formData.is_admin_default}
                            onCheckedChange={(checked) => setFormData({ ...formData, is_admin_default: checked })}
                            title="Set as the default language for admin users and backend operations"
                          />
                          <Label htmlFor="edit_is_admin_default" title="Set as the default language for admin users and backend operations">{t('admin_default', 'Admin Default')}</Label>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 p-4 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <h4 className="font-medium">{t('frontend_context', 'Frontend Context')}</h4>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <ModernToggle
                            id="edit_is_frontend_active"
                            checked={formData.is_frontend_active}
                            onCheckedChange={(checked) => setFormData({ ...formData, is_frontend_active: checked })}
                            title="Make this language available for website visitors and public pages"
                          />
                          <Label htmlFor="edit_is_frontend_active" title="Make this language available for website visitors and public pages">{t('active_in_frontend', 'Active in Frontend')}</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <ModernToggle
                            id="edit_is_frontend_default"
                            checked={formData.is_frontend_default}
                            onCheckedChange={(checked) => setFormData({ ...formData, is_frontend_default: checked })}
                            title="Set as the default language for website visitors and public content"
                          />
                          <Label htmlFor="edit_is_frontend_default" title="Set as the default language for website visitors and public content">{t('frontend_default', 'Frontend Default')}</Label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* General Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('general_settings', 'General Settings')}</h3>
                  <div className="flex items-center space-x-2">
                    <ModernToggle
                      id="edit_is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                      title="Global activation toggle - Controls whether this language is available at all"
                    />
                    <Label htmlFor="edit_is_active" title="Global activation toggle - Controls whether this language is available at all">{t('generally_active', 'Generally Active')}</Label>
                  </div>
                </div>
              </div>

              <DialogFooter className="flex flex-row justify-end gap-4 px-8 pb-8 pt-2">
                <Button variant="outline" onClick={() => setEditDialog({ open: false, language: null })} className="rounded-full px-6 py-2 font-semibold shadow hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all">
                  {t('cancel', 'Cancel')}
                </Button>
                <Button onClick={handleUpdate} className="rounded-full px-6 py-2 font-semibold shadow bg-primary text-primary-foreground hover:bg-primary/90 transition-all">
                  {t('update_language', 'Update Language')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Language Dialog */}
          <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, language: null })}>
            <DialogContent className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-white/80 dark:bg-neutral-900/90 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 backdrop-blur-xl p-0">
              <div className="absolute inset-0 pointer-events-none z-0" style={{background: 'radial-gradient(circle at 80% 20%, rgba(0,0,0,0.04) 0, transparent 70%)'}} />
              <DialogHeader className="px-8 pt-8 pb-2">
                <DialogTitle className="text-2xl font-bold mb-1">{t('delete_language', 'Delete Language')}</DialogTitle>
                <DialogDescription className="text-base text-muted-foreground mb-2">{t('delete_language_confirmation', 'Are you sure you want to delete this language? This action cannot be undone.')}</DialogDescription>
              </DialogHeader>
              <div className="border-b border-neutral-200 dark:border-neutral-800 mx-8 mb-6" />
              {deleteDialog.language && (
                <div className="py-4">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    {(deleteDialog.language.flag_emoji || deleteDialog.language.flag_icon) && (
                      <span className="text-lg">{deleteDialog.language.flag_emoji || deleteDialog.language.flag_icon}</span>
                    )}
                    <span className="font-medium">{deleteDialog.language.name}</span>
                    <Badge variant="outline">{deleteDialog.language.code}</Badge>
                  </div>
                </div>
              )}
              <DialogFooter className="flex flex-row justify-end gap-4 px-8 pb-8 pt-2">
                <Button variant="outline" onClick={() => setDeleteDialog({ open: false, language: null })} className="rounded-full px-6 py-2 font-semibold shadow hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all">
                  {t('cancel', 'Cancel')}
                </Button>
                <Button variant="destructive" onClick={handleDelete} className="rounded-full px-6 py-2 font-semibold shadow bg-red-600 text-white hover:bg-red-700 transition-all">
                  {t('delete_language', 'Delete Language')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </AppLayout>
    </TooltipProvider>
  );
}
