import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Globe,
  FileText,
  Tag,
  FolderOpen,
  Users,
  BarChart3,
  Languages as LanguagesIcon,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Clock,
  Type,
  Bot
} from 'lucide-react';
import AITranslationPanel from '@/components/translations/AITranslationPanel';
import AIActivityLog from '@/components/translations/AIActivityLog';
import { type Language, type TranslationProgress, type BreadcrumbItem, type User } from '@/types';
import FontSettingsModal from '@/components/FontSettingsModal';
import { motion } from 'framer-motion';
import { Table, TableHeader, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table';

interface Font {
  id: number;
  name: string;
  display_name: string;
  family_name: string;
  type: 'system' | 'local' | 'uploaded' | 'web_font';
  is_active: boolean;
}

interface ModelProgress {
  model_type: string;
  model_name: string;
  icon: React.ReactNode;
  total_items: number;
  translated_items: number;
  completion_percentage: number;
  languages: {
    [languageCode: string]: {
      completion_percentage: number;
      translated_items: number;
      total_items: number;
    };
  };
}

interface Props {
  languages: Language[];
  progress: {
    overall: TranslationProgress;
    by_model: ModelProgress[];
    by_language: {
      [languageCode: string]: TranslationProgress;
    };
  };
  auth: { user: User };
  availableFonts?: Font[];
}

const breadcrumbs: BreadcrumbItem[] = [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Translations', href: route('admin.translations.index') },
];

export default function TranslationsIndex({ languages, progress, auth, availableFonts = [] }: Props) {
  const [activeTab, setActiveTab] = useState('overview');

  // Defensive programming: ensure progress has the expected structure
  const safeProgress = {
    overall: progress?.overall || {
      total_items: 0,
      translated_items: 0,
      completion_percentage: 0,
      missing_translations: []
    },
    by_model: progress?.by_model || [],
    by_language: progress?.by_language || {}
  };

  const getProgressStatus = (percentage: number) => {
    if (percentage === 100) return { icon: CheckCircle, text: 'Complete', color: 'text-green-600' };
    if (percentage >= 70) return { icon: Clock, text: 'In Progress', color: 'text-yellow-600' };
    return { icon: AlertCircle, text: 'Needs Attention', color: 'text-red-600' };
  };

  const getModelIcon = (modelType: string) => {
    switch (modelType) {
      case 'posts':
        return <FileText className="h-5 w-5" />;
      case 'pages':
        return <FolderOpen className="h-5 w-5" />;
      case 'categories':
        return <Tag className="h-5 w-5" />;
      case 'tags':
        return <Tag className="h-5 w-5" />;
      case 'users':
        return <Users className="h-5 w-5" />;
      default:
        return <Globe className="h-5 w-5" />;
    }
  };

  const modelData = [
    {
      model_type: 'posts',
      model_name: 'Posts',
      route: 'admin.translations.model',
      description: 'Blog posts and articles',
    },
    {
      model_type: 'pages',
      model_name: 'Pages',
      route: 'admin.translations.model',
      description: 'Static pages and content',
    },
    {
      model_type: 'categories',
      model_name: 'Categories',
      route: 'admin.translations.model',
      description: 'Content categories',
    },
    {
      model_type: 'tags',
      model_name: 'Tags',
      route: 'admin.translations.model',
      description: 'Content tags and labels',
    },
  ];

  const activeLanguages = languages.filter(lang => lang.is_active);

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Translations" />

      <motion.div 
        className="w-full mx-auto space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div 
          className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-2">
            <Globe className="h-6 w-6" />
            <h1 className="text-2xl font-bold tracking-tight">Translation Management</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href={route('admin.languages.index')} className="cursor-pointer">
              <Button variant="outline" className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                <LanguagesIcon className="h-4 w-4 mr-2" />
                Manage Languages
              </Button>
            </Link>
            <Link href={route('admin.languages.font-settings')} className="cursor-pointer">
              <Button variant="outline" className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                <Type className="h-4 w-4 mr-2" />
                Language Fonts
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div 
          className="space-y-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="sticky top-16 z-10 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md rounded-full shadow-lg flex gap-2 px-2 py-2 w-full max-w-3xl mx-auto mb-4 overflow-x-auto">
              <TabsTrigger value="overview" className={
                `rounded-full px-6 py-2 text-sm font-semibold transition-all duration-200
                data-[state=active]:bg-primary/90 data-[state=active]:text-white data-[state=active]:shadow-lg
                data-[state=inactive]:bg-transparent data-[state=inactive]:text-primary hover:bg-primary/10`
              }>Overview</TabsTrigger>
              <TabsTrigger value="by-content" className={
                `rounded-full px-6 py-2 text-sm font-semibold transition-all duration-200
                data-[state=active]:bg-primary/90 data-[state=active]:text-white data-[state=active]:shadow-lg
                data-[state=inactive]:bg-transparent data-[state=inactive]:text-primary hover:bg-primary/10`
              }>By Content Type</TabsTrigger>
              <TabsTrigger value="by-language" className={
                `rounded-full px-6 py-2 text-sm font-semibold transition-all duration-200
                data-[state=active]:bg-primary/90 data-[state=active]:text-white data-[state=active]:shadow-lg
                data-[state=inactive]:bg-transparent data-[state=inactive]:text-primary hover:bg-primary/10`
              }>By Language</TabsTrigger>
              <TabsTrigger value="progress" className={
                `rounded-full px-6 py-2 text-sm font-semibold transition-all duration-200
                data-[state=active]:bg-primary/90 data-[state=active]:text-white data-[state=active]:shadow-lg
                data-[state=inactive]:bg-transparent data-[state=inactive]:text-primary hover:bg-primary/10`
              }>Progress Reports</TabsTrigger>
              <TabsTrigger value="ai-translation" className={
                `rounded-full px-6 py-2 text-sm font-semibold transition-all duration-200
                data-[state=active]:bg-primary/90 data-[state=active]:text-white data-[state=active]:shadow-lg
                data-[state=inactive]:bg-transparent data-[state=inactive]:text-primary hover:bg-primary/10`
              }>
                <Bot className="h-4 w-4 mr-1.5" />AI Translation
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              {/* Overall Progress */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <BarChart3 className="h-5 w-5" />
                      Overall Translation Progress
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Total Progress</span>
                        <span className="text-xs text-muted-foreground">
                          {safeProgress.overall.translated_items} / {safeProgress.overall.total_items}
                        </span>
                      </div>
                      <Progress
                        value={safeProgress.overall.completion_percentage}
                        className="h-2 bg-gradient-to-r from-primary/30 to-primary/60 rounded-full"
                      />
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {safeProgress.overall.completion_percentage.toFixed(1)}% Complete
                        </span>
                        <span className="text-muted-foreground">
                          {safeProgress.overall.total_items - safeProgress.overall.translated_items} remaining
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Content Types Quick Access */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                  <CardHeader>
                    <CardTitle className="text-lg">Content Types</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {modelData.map((model, index) => {
                        const progressData = safeProgress.by_model.find(p => p.model_type === model.model_type);
                        const status = getProgressStatus(progressData?.completion_percentage || 0);
                        const StatusIcon = status.icon;

                        return (
                          <motion.div
                            key={model.model_type}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.1 }}
                            whileHover={{ scale: 1.02, y: -2 }}
                          >
                            <Link
                              href={route(model.route, model.model_type)}
                              className="block cursor-pointer"
                            >
                              <Card className="hover:shadow-2xl transition-shadow cursor-pointer bg-gradient-to-br from-white/90 to-primary/10 dark:from-neutral-900/90 dark:to-primary/10 rounded-2xl border-none shadow-md">
                                <CardContent className="p-5">
                                  <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                      {getModelIcon(model.model_type)}
                                      <div>
                                        <h3 className="font-semibold text-sm">{model.model_name}</h3>
                                        <p className="text-xs text-muted-foreground">
                                          {model.description}
                                        </p>
                                      </div>
                                    </div>
                                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                  </div>

                                  {progressData && (
                                    <div className="mt-4 space-y-2">
                                      <div className="flex items-center justify-between text-xs">
                                        <div className="flex items-center gap-1">
                                          <StatusIcon className={`h-3 w-3 ${status.color}`} />
                                          <span className={status.color}>{status.text}</span>
                                        </div>
                                        <span className="text-muted-foreground">
                                          {progressData.completion_percentage.toFixed(0)}%
                                        </span>
                                      </div>
                                      <Progress
                                        value={progressData.completion_percentage}
                                        className="h-1 bg-gradient-to-r from-primary/30 to-primary/60 rounded-full"
                                      />
                                      <div className="text-xs text-muted-foreground">
                                        {progressData.translated_items} / {progressData.total_items} items
                                      </div>
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Active Languages */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
              >
                <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Frontend Active Languages</CardTitle>
                      <FontSettingsModal
                        languages={activeLanguages}
                        availableFonts={availableFonts}
                      />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {activeLanguages.map((language, index) => {
                        const langProgress = safeProgress.by_language[language.code];
                        const status = getProgressStatus(langProgress?.completion_percentage || 0);
                        const StatusIcon = status.icon;

                        return (
                          <motion.div
                            key={language.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.05 }}
                            whileHover={{ scale: 1.02, y: -2 }}
                          >
                            <Card className="border-none bg-gradient-to-br from-white/90 to-primary/10 dark:from-neutral-900/90 dark:to-primary/10 rounded-2xl shadow-md cursor-pointer">
                              <CardContent className="p-5">
                                <div className="flex items-center gap-3 mb-3">
                                  <span className="text-xl">{language.flag}</span>
                                  <div className="flex-1">
                                    <h3 className="font-semibold text-sm">{language.name}</h3>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                      <span>{language.code}</span>
                                      {language.is_default && (
                                        <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs shadow-sm">Default</Badge>
                                      )}
                                      {language.is_rtl && (
                                        <Badge variant="outline" className="rounded-full px-3 py-1 text-xs shadow-sm">RTL</Badge>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {langProgress && (
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                      <div className="flex items-center gap-1">
                                        <StatusIcon className={`h-3 w-3 ${status.color}`} />
                                        <span className={status.color}>{status.text}</span>
                                      </div>
                                      <span className="text-muted-foreground">
                                        {langProgress.completion_percentage.toFixed(0)}%
                                      </span>
                                    </div>
                                    <Progress
                                      value={langProgress.completion_percentage}
                                      className="h-1 bg-gradient-to-r from-primary/30 to-primary/60 rounded-full"
                                    />
                                    <div className="text-xs text-muted-foreground">
                                      {langProgress.translated_items} / {langProgress.total_items} items
                                    </div>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </motion.div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            <TabsContent value="by-content" className="space-y-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                  <CardHeader>
                    <CardTitle className="text-lg">Translation Progress by Content Type</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    {safeProgress.by_model.map((model, modelIndex) => (
                      <motion.div 
                        key={model.model_type} 
                        className="space-y-4"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: modelIndex * 0.1 }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {getModelIcon(model.model_type)}
                            <div>
                              <h3 className="font-semibold text-sm">{model.model_name}</h3>
                              <p className="text-xs text-muted-foreground">
                                {model.total_items} total items
                              </p>
                            </div>
                          </div>
                          <Link href={route('admin.translations.model', model.model_type)} className="cursor-pointer">
                            <Button variant="outline" size="sm" className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                              Manage Translations
                              <ArrowRight className="h-3 w-3 ml-1" />
                            </Button>
                          </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {Object.entries(model.languages).map(([langCode, langData], langIndex) => {
                            const language = languages.find(l => l.code === langCode);
                            if (!language) return null;

                            return (
                              <motion.div
                                key={langCode}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.3, delay: langIndex * 0.05 }}
                                whileHover={{ scale: 1.02, y: -2 }}
                                className="bg-white/90 dark:bg-neutral-900/90 border-none rounded-xl p-4 shadow-md cursor-pointer"
                              >
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="text-lg">{language.flag}</span>
                                  <span className="font-medium text-xs">{language.name}</span>
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>{langData.completion_percentage.toFixed(0)}%</span>
                                    <span>{langData.translated_items}/{langData.total_items}</span>
                                  </div>
                                  <Progress value={langData.completion_percentage} className="h-1 bg-gradient-to-r from-primary/30 to-primary/60 rounded-full" />
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </motion.div>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            <TabsContent value="by-language" className="space-y-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                  <CardHeader>
                    <CardTitle className="text-lg">Translation Progress by Language</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    {activeLanguages.map((language, langIndex) => {
                      const langProgress = safeProgress.by_language[language.code];

                      return (
                        <motion.div 
                          key={language.id} 
                          className="space-y-4"
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: langIndex * 0.1 }}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{language.flag}</span>
                            <div className="flex-1">
                              <h3 className="font-semibold text-sm">{language.name}</h3>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">{language.code}</span>
                                {language.is_default && (
                                  <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs shadow-sm">Default</Badge>
                                )}
                                {language.is_rtl && (
                                  <Badge variant="outline" className="rounded-full px-3 py-1 text-xs shadow-sm">RTL</Badge>
                                )}
                              </div>
                            </div>
                            {langProgress && (
                              <div className="text-right">
                                <div className="text-lg font-semibold">
                                  {langProgress.completion_percentage.toFixed(1)}%
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {langProgress.translated_items} / {langProgress.total_items}
                                </div>
                              </div>
                            )}
                          </div>

                          {langProgress && (
                            <>
                              <Progress value={langProgress.completion_percentage} className="h-2 bg-gradient-to-r from-primary/30 to-primary/60 rounded-full" />

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {safeProgress.by_model.map((model, modelIndex) => {
                                  const modelLangData = model.languages[language.code];
                                  if (!modelLangData) return null;

                                  return (
                                    <motion.div
                                      key={model.model_type}
                                      initial={{ opacity: 0, scale: 0.95 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      transition={{ duration: 0.3, delay: modelIndex * 0.05 }}
                                      whileHover={{ scale: 1.02, y: -2 }}
                                    >
                                      <Link
                                        href={route('admin.translations.model', model.model_type)}
                                        className="block cursor-pointer"
                                      >
                                        <Card className="hover:shadow-xl transition-shadow cursor-pointer bg-white/90 dark:bg-neutral-900/90 border-none rounded-xl shadow-md">
                                          <CardContent className="p-4">
                                            <div className="flex items-center gap-2 mb-2">
                                              {getModelIcon(model.model_type)}
                                              <span className="font-medium text-xs">{model.model_name}</span>
                                            </div>
                                            <div className="space-y-1">
                                              <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>{modelLangData.completion_percentage.toFixed(0)}%</span>
                                                <span>{modelLangData.translated_items}/{modelLangData.total_items}</span>
                                              </div>
                                              <Progress value={modelLangData.completion_percentage} className="h-1 bg-gradient-to-r from-primary/30 to-primary/60 rounded-full" />
                                            </div>
                                          </CardContent>
                                        </Card>
                                      </Link>
                                    </motion.div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </motion.div>
                      );
                    })}
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            <TabsContent value="progress" className="space-y-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                  <CardHeader>
                    <CardTitle className="text-lg">Detailed Progress Reports</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-8">
                      {/* Overall Statistics */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.3, delay: 0 }}
                        >
                          <Card className="border-none bg-gradient-to-br from-white/90 to-green-100/60 dark:from-neutral-900/90 dark:to-green-900/20 rounded-2xl shadow-md">
                            <CardContent className="p-4 text-center">
                              <div className="text-xl font-bold text-green-600">
                                {progress.overall.completion_percentage.toFixed(1)}%
                              </div>
                              <div className="text-xs text-muted-foreground">Overall Complete</div>
                            </CardContent>
                          </Card>
                        </motion.div>

                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.3, delay: 0.1 }}
                        >
                          <Card className="border-none bg-white/90 dark:bg-neutral-900/90 rounded-2xl shadow-md">
                            <CardContent className="p-4 text-center">
                              <div className="text-xl font-bold">
                                {progress.overall.translated_items}
                              </div>
                              <div className="text-xs text-muted-foreground">Items Translated</div>
                            </CardContent>
                          </Card>
                        </motion.div>

                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.3, delay: 0.2 }}
                        >
                          <Card className="border-none bg-gradient-to-br from-white/90 to-orange-100/60 dark:from-neutral-900/90 dark:to-orange-900/20 rounded-2xl shadow-md">
                            <CardContent className="p-4 text-center">
                              <div className="text-xl font-bold text-orange-600">
                                {progress.overall.total_items - progress.overall.translated_items}
                              </div>
                              <div className="text-xs text-muted-foreground">Items Pending</div>
                            </CardContent>
                          </Card>
                        </motion.div>

                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.3, delay: 0.3 }}
                        >
                          <Card className="border-none bg-white/90 dark:bg-neutral-900/90 rounded-2xl shadow-md">
                            <CardContent className="p-4 text-center">
                              <div className="text-xl font-bold">
                                {activeLanguages.length}
                              </div>
                              <div className="text-xs text-muted-foreground">Active Languages</div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      </div>

                      {/* Missing Translations */}
                      {progress.overall.missing_translations.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: 0.4 }}
                        >
                          <Card className="border-none bg-gradient-to-br from-white/90 to-red-100/60 dark:from-neutral-900/90 dark:to-red-900/20 rounded-2xl shadow-md">
                            <CardHeader>
                              <CardTitle className="flex items-center gap-2 text-red-600 text-lg">
                                <AlertCircle className="h-5 w-5" />
                                Missing Translations
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2">
                                {progress.overall.missing_translations.slice(0, 10).map((translation, index) => (
                                  <div key={index} className="text-xs text-muted-foreground">
                                    {translation}
                                  </div>
                                ))}
                                {progress.overall.missing_translations.length > 10 && (
                                  <div className="text-xs text-muted-foreground">
                                    ... and {progress.overall.missing_translations.length - 10} more
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>
            <TabsContent value="ai-translation" className="space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <AITranslationPanel languages={languages} />
                <AIActivityLog />
              </motion.div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </motion.div>
    </AppLayout>
  );
}
