import React, { useState, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, Minus, Save, FileText, Code, Info } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Language, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';

interface Props {
  language: Language;
  type: 'json' | 'php';
  auth: AuthUser;
}

interface KeyValuePair {
  key: string;
  value: string;
}

const breadcrumbs = (language: Language): BreadcrumbItem[] => [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Language Files', href: route('admin.language-files.index') },
  { title: `Create ${language.name} File`, href: '' },
];

export default function LanguageFilesCreate({ language, type, auth }: Props) {
  const [keyValuePairs, setKeyValuePairs] = useState<KeyValuePair[]>([
    { key: '', value: '' }
  ]);
  const [filename, setFilename] = useState('');
  const [previewContent, setPreviewContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const { data, setData, post, processing, errors } = useForm({
    language_id: language.id,
    type: type,
    name: '',
    content: {} as Record<string, any>,
  });

  const pageBreadcrumbs = breadcrumbs(language);

  useEffect(() => {
    if (type === 'json') {
      setFilename(`${language.code}.json`);
      setData('name', `${language.code}.json`);
    } else {
      setFilename('messages.php');
      setData('name', 'messages.php');
    }
  }, [type, language.code]);

  useEffect(() => {
    // Update content whenever key-value pairs change
    const content: Record<string, any> = {};
    keyValuePairs.forEach(pair => {
      if (pair.key.trim() && pair.value.trim()) {
        content[pair.key.trim()] = pair.value.trim();
      }
    });
    setData('content', content);
    updatePreview(content);
  }, [keyValuePairs]);

  const updatePreview = (content: Record<string, any>) => {
    if (type === 'json') {
      setPreviewContent(JSON.stringify(content, null, 2));
    } else {
      const phpArray = Object.entries(content)
        .map(([key, value]) => `    '${key}' => '${value}',`)
        .join('\n');
      setPreviewContent(`<?php\n\nreturn [\n${phpArray}\n];\n`);
    }
  };

  const addKeyValuePair = () => {
    setKeyValuePairs([...keyValuePairs, { key: '', value: '' }]);
  };

  const removeKeyValuePair = (index: number) => {
    if (keyValuePairs.length > 1) {
      setKeyValuePairs(keyValuePairs.filter((_, i) => i !== index));
    }
  };

  const updateKeyValuePair = (index: number, field: 'key' | 'value', value: string) => {
    const updated = [...keyValuePairs];
    updated[index][field] = value;
    setKeyValuePairs(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (type === 'php' && filename) {
      setData('name', filename);
    }

    post(route('admin.language-files.store'), {
      onSuccess: () => {
        // Redirect handled by controller
      },
    });
  };

  const addCommonKeys = (keys: string[]) => {
    const newPairs = keys.map(key => ({ key, value: '' }));
    setKeyValuePairs([...keyValuePairs, ...newPairs]);
  };

  const commonKeys = {
    navigation: ['home', 'about', 'contact', 'blog', 'services'],
    auth: ['login', 'register', 'logout', 'forgot_password', 'reset_password'],
    dashboard: ['dashboard', 'profile', 'settings', 'notifications', 'logout'],
    forms: ['save', 'cancel', 'submit', 'delete', 'edit', 'create', 'update'],
    messages: ['success', 'error', 'warning', 'info', 'loading', 'no_data'],
  };

  return (
    <AppLayout breadcrumbs={pageBreadcrumbs} auth={auth}>
      <Head title={`Create ${language.name} Language File`} />

      <div className="space-y-8 fade-in">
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
              onClick={() => router.visit(route('admin.language-files.index'))}
              className="cursor-pointer hover:bg-primary/10 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Language Files
            </Button>
          </div>
        </motion.div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Create Language File
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="language_id">Language</Label>
                    <Select value={data.language_id?.toString() || ''} onValueChange={(value) => setData('language_id', value ? parseInt(value) : null)}>
                      <SelectTrigger className="cursor-pointer">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent className="cursor-pointer">
                        {/* The file is created for the language chosen on the previous screen. */}
                        {[language].map((language) => (
                          <SelectItem key={language.id} value={language.id.toString()} className="cursor-pointer">
                            <span className="flex items-center gap-2">
                              <span>{language.flag_emoji || '🌐'}</span>
                              {language.name} ({language.code.toUpperCase()})
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.language_id && (
                      <p className="text-sm text-red-500">{errors.language_id}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="type">File Type</Label>
                    <Select value={data.type} onValueChange={(value: 'json' | 'php') => setData('type', value)}>
                      <SelectTrigger className="cursor-pointer">
                        <SelectValue placeholder="Select file type" />
                      </SelectTrigger>
                      <SelectContent className="cursor-pointer">
                        <SelectItem value="json" className="cursor-pointer">JSON</SelectItem>
                        <SelectItem value="php" className="cursor-pointer">PHP</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.type && (
                      <p className="text-sm text-red-500">{errors.type}</p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">File Name</Label>
                  <Input
                    id="name"
                    type="text"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder={data.type === 'json' ? 'messages.json' : 'messages.php'}
                    className={errors.name ? 'border-red-500' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500">{errors.name}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Enter file description"
                    rows={3}
                    className={errors.description ? 'border-red-500' : ''}
                  />
                  {errors.description && (
                    <p className="text-sm text-red-500">{errors.description}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
          {/* Initial Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle>Initial Content</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Add initial translation keys and values
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {keyValuePairs.map((pair, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 * index }}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                      <div className="space-y-2">
                        <Label htmlFor={`key-${index}`}>Key</Label>
                        <Input
                          id={`key-${index}`}
                          value={pair.key}
                          onChange={(e) => updateKeyValuePair(index, 'key', e.target.value)}
                          placeholder="Enter translation key"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`value-${index}`}>Value</Label>
                        <Input
                          id={`value-${index}`}
                          value={pair.value}
                          onChange={(e) => updateKeyValuePair(index, 'value', e.target.value)}
                          placeholder="Enter translation value"
                        />
                      </div>
                      <div className="md:col-span-2 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeKeyValuePair(index)}
                          className="text-red-600 hover:text-red-700 cursor-pointer hover:bg-red-50 transition-colors"
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={addKeyValuePair}
                  className="w-full cursor-pointer hover:bg-primary/10 transition-colors"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Translation
                </Button>
              </CardContent>
            </Card>
          </motion.div>
          {/* Submit Button */}
          <div className="flex justify-end">
            <Button type="submit" disabled={processing} className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Save className="h-4 w-4 mr-2" />
              {processing ? 'Creating...' : 'Create Language File'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
