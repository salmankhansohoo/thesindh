import React, { useState, useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, Minus, Save, FileText, Code, Info, Trash2, Download } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

interface Props {
  language: Language;
  type: 'json' | 'php';
  filename?: string;
  content: Record<string, any>;
  auth: AuthUser;
}

interface KeyValuePair {
  key: string;
  value: string;
  originalKey?: string; // Track original key for updates
}

const breadcrumbs = (language: Language, filename?: string): BreadcrumbItem[] => [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Language Files', href: route('admin.language-files.index') },
  { title: `Edit ${language.name} - ${filename || `${language.code}.json`}`, href: '' },
];

export default function LanguageFilesEdit({ language, type, filename, content, auth }: Props) {
  const [keyValuePairs, setKeyValuePairs] = useState<KeyValuePair[]>([]);
  const [previewContent, setPreviewContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const { data, setData, put, processing, errors } = useForm({
    language: language.code,
    type: type,
    filename: filename || '',
    content: content,
  });

  const pageBreadcrumbs = breadcrumbs(language, filename);
  const displayFilename = filename ? `${filename}.php` : `${language.code}.json`;

  useEffect(() => {
    // Initialize key-value pairs from existing content
    const pairs = Object.entries(content).map(([key, value]) => ({
      key,
      value: String(value),
      originalKey: key,
    }));

    if (pairs.length === 0) {
      pairs.push({ key: '', value: '' });
    }

    setKeyValuePairs(pairs);
  }, [content]);

  useEffect(() => {
    // Update content whenever key-value pairs change
    const newContent: Record<string, any> = {};
    keyValuePairs.forEach(pair => {
      if (pair.key.trim() && pair.value.trim()) {
        newContent[pair.key.trim()] = pair.value.trim();
      }
    });
    setData('content', newContent);
    updatePreview(newContent);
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

    const routeParams = type === 'json'
      ? [language.code, type]
      : [language.code, type];

    put(route('admin.language-files.update', routeParams), {
      onSuccess: () => {
        toast.success('Language file updated successfully');
      },
      onError: () => {
        toast.error('Failed to update language file');
      },
    });
  };

  const handleDelete = () => {
    const routeParams = type === 'json'
      ? [language.code, type]
      : [language.code, type, filename];

    put(route('admin.language-files.destroy', routeParams), {
      onSuccess: () => {
        toast.success('Language file deleted successfully');
      },
      onError: () => {
        toast.error('Failed to delete language file');
      },
    });
  };

  const downloadFile = () => {
    const blob = new Blob([previewContent], {
      type: type === 'json' ? 'application/json' : 'text/plain'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = displayFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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

  const filteredPairs = keyValuePairs.filter(pair =>
    searchTerm === '' ||
    pair.key.toLowerCase().includes(searchTerm.toLowerCase()) ||
    pair.value.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AppLayout breadcrumbs={pageBreadcrumbs} auth={auth}>
      <Head title={`Edit ${language.name} Language File`} />

      <div className="space-y-8 fade-in">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between mb-6 sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md"
        >
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Link href={route('admin.language-files.index')}>
                <ArrowLeft className="h-4 w-4" />
                Back to Language Files
              </Link>
            </Button>
            <div>
              <h1 className="text-lg md:text-2xl font-bold tracking-tight">Edit Language File</h1>
              <p className="text-sm text-muted-foreground">
                Update the language file content and settings
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={language.is_active ? 'default' : 'secondary'} className="rounded-full px-3 py-1 text-xs shadow">
              {language.is_active ? 'Active' : 'Inactive'}
            </Badge>
            <Badge variant="outline" className="rounded-full px-3 py-1 text-xs shadow">
              {type.toUpperCase()}
            </Badge>
          </div>
        </motion.div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  File Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">File Name</Label>
                    <Input
                      id="name"
                      value={data.name}
                      onChange={(e) => setData('name', e.target.value)}
                      placeholder="Enter file name"
                    />
                    {errors.name && (
                      <p className="text-sm text-red-500">{errors.name}</p>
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
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={data.description || ''}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Enter file description"
                    rows={3}
                  />
                  {errors.description && (
                    <p className="text-sm text-red-500">{errors.description}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
          {/* Translation Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle>Translation Content</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Edit translation keys and their values
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(data.content).map(([key, value], index) => (
                  <motion.div
                    key={key}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 * index }}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                      <div className="space-y-2">
                        <Label htmlFor={`key-${index}`}>Key</Label>
                        <Input
                          id={`key-${index}`}
                          value={key}
                          onChange={(e) => updateKeyValuePair(index, 'key', e.target.value)}
                          placeholder="Enter translation key"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`value-${index}`}>Value</Label>
                        <Input
                          id={`value-${index}`}
                          value={value as string}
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
                          <Trash2 className="h-4 w-4" />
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
          {/* Submit */}
          <div className="flex items-center justify-end gap-4">
            <Button variant="outline" asChild className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Link href={route('admin.language-files.index')}>
                Cancel
              </Link>
            </Button>
            <Button type="submit" disabled={processing} className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Save className="h-4 w-4 mr-2" />
              {processing ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
