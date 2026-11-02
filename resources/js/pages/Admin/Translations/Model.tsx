import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { 
  Globe, 
  FileText, 
  Tag, 
  FolderOpen, 
  Edit, 
  Copy, 
  Save, 
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Trash2,
  Plus,
  Search
} from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type Language, type User as AuthUser } from '@/types';
import { motion } from 'framer-motion';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';

interface TranslatableItem {
  id: number;
  title?: string;
  name?: string;
  slug?: string;
  created_at: string;
  updated_at: string;
  translations: {
    [languageCode: string]: {
      [fieldName: string]: string | null;
    };
  };
  completion_percentage: number;
  translatable_fields: string[];
}

interface Props {
  model_type: string;
  model_name: string;
  items: {
    data: TranslatableItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  languages: Language[];
  translatable_fields: string[];
  progress: {
    overall: number;
    by_language: {
      [languageCode: string]: number;
    };
  };
  auth: { user: AuthUser };
}

const breadcrumbs = (modelType: string, modelName: string): BreadcrumbItem[] => [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Translations', href: route('admin.translations.index') },
  { title: modelName, href: route('admin.translations.model', modelType) },
];

export default function ModelTranslations({ 
  model_type, 
  model_name, 
  items, 
  languages, 
  translatable_fields, 
  progress, 
  auth 
}: Props) {
  const { t } = useTranslation();
  const { confirm: confirmDialog } = useConfirmDialog();
  const pageBreadcrumbs = breadcrumbs(model_type, model_name);
  
  const [selectedItem, setSelectedItem] = useState<TranslatableItem | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(languages[0]?.code || '');
  const [editDialog, setEditDialog] = useState(false);
  const [copyDialog, setCopyDialog] = useState(false);
  const [sourceLanguage, setSourceLanguage] = useState<string>('');
  const [targetLanguage, setTargetLanguage] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLanguage, setFilterLanguage] = useState<string>('all');

  const [formData, setFormData] = useState<{[key: string]: string}>({});

  const activeLanguages = languages.filter(lang => lang.is_active);
  const defaultLanguage = languages.find(lang => lang.is_default);

  const handleEdit = (item: TranslatableItem, language: string) => {
    setSelectedItem(item);
    setSelectedLanguage(language);
    
    // Initialize form data with current translations
    const translations = item.translations[language] || {};
    const initialData: {[key: string]: string} = {};
    translatable_fields.forEach(field => {
      initialData[field] = translations[field] || '';
    });
    setFormData(initialData);
    setEditDialog(true);
  };

  const handleSave = () => {
    if (!selectedItem) return;

    router.put(
      route('admin.translations.update', [model_type, selectedItem.id, selectedLanguage]), 
      { translations: formData },
      {
        onSuccess: () => {
          setEditDialog(false);
          toast.success('Translation updated successfully');
        },
        onError: (errors) => {
          Object.values(errors).forEach((error) => {
            toast.error(error as string);
          });
        },
      }
    );
  };

  const handleCopy = () => {
    if (!selectedItem || !sourceLanguage || !targetLanguage) {
      toast.error('Please select source and target languages');
      return;
    }

    router.post(
      route('admin.translations.copy', [model_type, selectedItem.id]), 
      { 
        source_language: sourceLanguage, 
        target_language: targetLanguage 
      },
      {
        onSuccess: () => {
          setCopyDialog(false);
          toast.success('Translation copied successfully');
        },
        onError: (errors) => {
          Object.values(errors).forEach((error) => {
            toast.error(error as string);
          });
        },
      }
    );
  };

  const handleDelete = async (item: TranslatableItem, language: string) => {
    if (await confirmDialog({ description: t('admin.dialogs.delete_translation', 'Delete this translation?'), destructive: true })) {
      router.delete(route('admin.translations.destroy', [model_type, item.id, language]), {
        onSuccess: () => {
          toast.success('Translation deleted successfully');
        },
        onError: (errors) => {
          Object.values(errors).forEach((error) => {
            toast.error(error as string);
          });
        },
      });
    }
  };

  const getModelIcon = () => {
    switch (model_type) {
      case 'posts':
        return <FileText className="h-5 w-5" />;
      case 'pages':
        return <FolderOpen className="h-5 w-5" />;
      case 'categories':
      case 'tags':
        return <Tag className="h-5 w-5" />;
      default:
        return <Globe className="h-5 w-5" />;
    }
  };

  const getItemTitle = (item: TranslatableItem) => {
    return item.title || item.name || `${model_name} #${item.id}`;
  };

  const getCompletionColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredItems = items.data.filter(item => {
    const matchesSearch = searchTerm === '' || 
      getItemTitle(item).toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterLanguage === 'all') return matchesSearch;
    
    const hasTranslation = item.translations[filterLanguage] && 
      Object.values(item.translations[filterLanguage]).some(value => value !== null && value !== '');
    
    return matchesSearch && (filterLanguage === 'missing' ? !hasTranslation : hasTranslation);
  });

  return (
    <AppLayout breadcrumbs={pageBreadcrumbs} auth={auth}>
      <Head title={`${model_name} Translations`} />

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between mb-6 sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.visit(route('admin.translations.index'))}
              className="cursor-pointer hover:bg-primary/10 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Translations
            </Button>
            {getModelIcon()}
            <h1 className="text-2xl font-bold">{model_name} Translations</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedItem(null);
                setCopyDialog(true);
              }}
            >
              <Copy className="h-4 w-4 mr-2" />
              Bulk Copy
            </Button>
          </div>
        </motion.div>

        {/* Progress Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Translation Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Overall Progress</span>
                <span className="text-sm text-muted-foreground">
                  {progress.overall.toFixed(1)}%
                </span>
              </div>
              <Progress value={progress.overall} className="h-2" />
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2">
                {activeLanguages.map(language => (
                  <div key={language.id} className="text-center p-2 border rounded">
                    <div className="text-lg mb-1">{language.flag}</div>
                    <div className="text-xs font-medium">{language.code}</div>
                    <div className={`text-xs ${getCompletionColor(progress.by_language[language.code] || 0)}`}>
                      {(progress.by_language[language.code] || 0).toFixed(0)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search items..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div className="w-48">
                <Select value={filterLanguage} onValueChange={setFilterLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Items</SelectItem>
                    <SelectItem value="missing">Missing Translations</SelectItem>
                    {activeLanguages.map(language => (
                      <SelectItem key={language.id} value={language.code}>
                        {language.flag} {language.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items List */}
        <Card>
          <CardHeader>
            <CardTitle>Items ({filteredItems.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No items found matching your criteria.
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div key={item.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="font-medium">{getItemTitle(item)}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-muted-foreground">ID: {item.id}</span>
                          <span className="text-sm text-muted-foreground">•</span>
                          <span className={`text-sm font-medium ${getCompletionColor(item.completion_percentage)}`}>
                            {item.completion_percentage.toFixed(0)}% Complete
                          </span>
                        </div>
                      </div>
                      <Progress value={item.completion_percentage} className="w-32 h-2" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {activeLanguages.map(language => {
                        const translations = item.translations[language.code] || {};
                        const hasTranslations = Object.values(translations).some(value => value !== null && value !== '');
                        const completedFields = Object.values(translations).filter(value => value !== null && value !== '').length;
                        const totalFields = translatable_fields.length;
                        const completion = totalFields > 0 ? (completedFields / totalFields) * 100 : 0;

                        return (
                          <div key={language.id} className="border rounded p-3">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-lg">{language.flag}</span>
                                <span className="font-medium text-sm">{language.code}</span>
                                {language.is_default && (
                                  <Badge variant="secondary" className="text-xs">Default</Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {hasTranslations ? (
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-red-500" />
                                )}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>{completion.toFixed(0)}%</span>
                                <span>{completedFields}/{totalFields}</span>
                              </div>
                              <Progress value={completion} className="h-1" />

                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(item, language.code)}
                                  className="flex-1"
                                >
                                  <Edit className="h-3 w-3 mr-1" />
                                  Edit
                                </Button>
                                
                                {hasTranslations && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedItem(item);
                                        setSourceLanguage(language.code);
                                        setCopyDialog(true);
                                      }}
                                    >
                                      <Copy className="h-3 w-3" />
                                    </Button>
                                    
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDelete(item, language.code)}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Edit Translation Dialog */}
        <Dialog open={editDialog} onOpenChange={setEditDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Edit Translation - {selectedItem && getItemTitle(selectedItem)}
              </DialogTitle>
              <DialogDescription>
                Editing {selectedLanguage.toUpperCase()} translation for {model_name.toLowerCase()}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {translatable_fields.map(field => (
                <div key={field} className="space-y-2">
                  <Label htmlFor={field} className="capitalize">
                    {field.replace('_', ' ')}
                  </Label>
                  {field.includes('content') || field.includes('description') ? (
                    <Textarea
                      id={field}
                      value={formData[field] || ''}
                      onChange={(e) => setFormData({ ...formData, [field]: e.target.value })}
                      rows={4}
                      placeholder={`Enter ${field.replace('_', ' ')} in ${selectedLanguage.toUpperCase()}`}
                    />
                  ) : (
                    <Input
                      id={field}
                      value={formData[field] || ''}
                      onChange={(e) => setFormData({ ...formData, [field]: e.target.value })}
                      placeholder={`Enter ${field.replace('_', ' ')} in ${selectedLanguage.toUpperCase()}`}
                    />
                  )}
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                <Save className="h-4 w-4 mr-2" />
                Save Translation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Copy Translation Dialog */}
        <Dialog open={copyDialog} onOpenChange={setCopyDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Copy Translation</DialogTitle>
              <DialogDescription>
                Copy translation from one language to another.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="source_language">Source Language</Label>
                <Select value={sourceLanguage} onValueChange={setSourceLanguage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source language" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeLanguages.map(language => (
                      <SelectItem key={language.id} value={language.code}>
                        {language.flag} {language.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="target_language">Target Language</Label>
                <Select value={targetLanguage} onValueChange={setTargetLanguage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select target language" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeLanguages
                      .filter(lang => lang.code !== sourceLanguage)
                      .map(language => (
                        <SelectItem key={language.id} value={language.code}>
                          {language.flag} {language.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCopyDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCopy}>
                <Copy className="h-4 w-4 mr-2" />
                Copy Translation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
