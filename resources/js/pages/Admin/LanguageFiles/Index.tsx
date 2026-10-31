import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
  Plus,
  FileText,
  Globe,
  Code,
  Edit,
  Trash2,
  Download,
  Upload,
  RefreshCw,
  Search,
  Filter,
  AlertCircle,
  CheckCircle,
  FileIcon,
  Folder
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Language, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

interface LanguageFile {
  type: 'json' | 'php';
  name: string;
  path: string;
  keys_count: number;
  content: Record<string, any>;
}

interface LanguageFileGroup {
  language: Language;
  files: LanguageFile[];
}

interface Props {
  languageFiles: LanguageFileGroup[];
  languages: Language[];
  auth: AuthUser;
}

const breadcrumbs: BreadcrumbItem[] = [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Language Files', href: route('admin.language-files.index') },
];

export default function LanguageFilesIndex({ languageFiles, languages, auth }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLanguage, setFilterLanguage] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [syncDialog, setSyncDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; file: LanguageFile | null; language: Language | null }>({
    open: false,
    file: null,
    language: null,
  });

  const [syncFormData, setSyncFormData] = useState({
    source_language: '',
    target_languages: [] as string[],
    type: 'json',
    filename: '',
  });

  const activeLanguages = languages.filter(lang => lang.is_active);

  const filteredLanguageFiles = languageFiles.filter(group => {
    const languageMatch = filterLanguage === 'all' || group.language.code === filterLanguage;
    const hasMatchingFiles = group.files.some(file => {
      const typeMatch = filterType === 'all' || file.type === filterType;
      const searchMatch = searchTerm === '' ||
        file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.language.name.toLowerCase().includes(searchTerm.toLowerCase());
      return typeMatch && searchMatch;
    });
    return languageMatch && (searchTerm === '' || hasMatchingFiles);
  });

  const getTotalFilesCount = () => {
    return languageFiles.reduce((total, group) => total + group.files.length, 0);
  };

  const getTotalKeysCount = () => {
    return languageFiles.reduce((total, group) =>
      total + group.files.reduce((fileTotal, file) => fileTotal + file.keys_count, 0), 0
    );
  };

  const handleCreateFile = (languageCode: string, type: 'json' | 'php') => {
    const language = languages.find(lang => lang.code === languageCode);
    if (!language) return;

    router.get(route('admin.language-files.create'), {
      language_id: language.id,
      type: type,
    });
  };

  const handleEditFile = (language: Language, file: LanguageFile) => {
    if (file.type === 'json') {
      router.get(route('admin.language-files.edit', [language.code, file.type]));
    } else {
      const filename = file.name.replace('.php', '');
      router.get(route('admin.language-files.edit', [language.code, file.type, filename]));
    }
  };

  const handleDeleteFile = () => {
    if (!deleteDialog.file || !deleteDialog.language) return;

    const file = deleteDialog.file;
    const language = deleteDialog.language;

    if (file.type === 'json') {
      router.delete(route('admin.language-files.destroy', [language.code, file.type]), {
        onSuccess: () => {
          setDeleteDialog({ open: false, file: null, language: null });
          toast.success('Language file deleted successfully');
        },
        onError: (errors) => {
          Object.values(errors).forEach((error) => {
            toast.error(error as string);
          });
        },
      });
    } else {
      const filename = file.name.replace('.php', '');
      router.delete(route('admin.language-files.destroy', [language.code, file.type, filename]), {
        onSuccess: () => {
          setDeleteDialog({ open: false, file: null, language: null });
          toast.success('Language file deleted successfully');
        },
        onError: (errors) => {
          Object.values(errors).forEach((error) => {
            toast.error(error as string);
          });
        },
      });
    }
  };

  const handleSyncKeys = () => {
    router.post(route('admin.language-files.sync-keys'), syncFormData, {
      onSuccess: () => {
        setSyncDialog(false);
        toast.success('Translation keys synced successfully');
      },
      onError: (errors) => {
        Object.values(errors).forEach((error) => {
          toast.error(error as string);
        });
      },
    });
  };

  const getFileIcon = (file: LanguageFile) => {
    return file.type === 'json' ? <Code className="h-4 w-4" /> : <FileIcon className="h-4 w-4" />;
  };

  const getFileTypeColor = (type: string) => {
    switch (type) {
      case 'json':
        return 'bg-blue-100 text-blue-800';
      case 'php':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Language Files" />

      <motion.div 
        className="w-full mx-auto space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <motion.div 
          className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-2">
            <Globe className="h-6 w-6" />
            <h1 className="text-2xl font-bold tracking-tight">Language Files</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setSyncDialog(true)} className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync Keys
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="rounded-full px-4 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                  <Plus className="h-4 w-4 mr-2" />
                  Add File
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="rounded-xl shadow-lg cursor-pointer">
                <div className="p-2">
                  <div className="font-medium text-sm mb-2">Create Language File</div>
                  {activeLanguages.map(language => (
                    <div key={language.id} className="mb-2">
                      <div className="text-sm text-muted-foreground mb-1">
                        {language.flag} {language.name}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCreateFile(language.code, 'json')}
                          className="text-xs rounded-full cursor-pointer"
                        >
                          JSON
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCreateFile(language.code, 'php')}
                          className="text-xs rounded-full cursor-pointer"
                        >
                          PHP
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          className="w-full grid grid-cols-1 md:grid-cols-4 gap-8 my-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {[
            {
              icon: <Globe className="h-7 w-7 text-blue-600" />,
              value: activeLanguages.length,
              label: 'Languages',
              color: 'from-blue-100/80 to-blue-50/60',
            },
            {
              icon: <FileText className="h-7 w-7 text-purple-600" />,
              value: getTotalFilesCount(),
              label: 'Total Files',
              color: 'from-purple-100/80 to-purple-50/60',
            },
            {
              icon: <Code className="h-7 w-7 text-green-600" />,
              value: getTotalKeysCount(),
              label: 'Translation Keys',
              color: 'from-green-100/80 to-green-50/60',
            },
            {
              icon: <CheckCircle className="h-7 w-7 text-emerald-600" />,
              value: languageFiles.filter(group => group.files.length > 0).length,
              label: 'Configured',
              color: 'from-emerald-100/80 to-emerald-50/60',
            },
          ].map((card, i) => (
            <motion.div 
              key={i} 
              className={`relative rounded-2xl shadow-xl bg-gradient-to-br ${card.color} p-7 flex flex-col gap-4 border border-neutral-200 dark:border-neutral-800 transition-all duration-200 hover:scale-[1.03] hover:shadow-2xl cursor-pointer`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.1 }}
              whileHover={{ scale: 1.03, y: -2 }}
            > 
              <div className="flex items-center gap-3">
                <div className="rounded-full p-2 bg-white/80 dark:bg-neutral-900/80 shadow-md">{card.icon}</div>
                <span className="font-bold text-2xl">{card.value}</span>
              </div>
              <span className="text-base text-muted-foreground font-semibold">{card.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="w-full border-none bg-gradient-to-br from-gray-50/80 via-white/90 to-gray-100/60 dark:from-neutral-900/30 dark:via-neutral-900/80 dark:to-neutral-900/30 shadow-2xl rounded-3xl p-0 mb-10 overflow-visible">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search files..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 rounded-full shadow cursor-text"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Select value={filterLanguage} onValueChange={setFilterLanguage}>
                    <SelectTrigger className="w-48 rounded-full shadow cursor-pointer">
                      <SelectValue placeholder="Filter by language" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl cursor-pointer">
                      <SelectItem value="all">All Languages</SelectItem>
                      {activeLanguages.map(language => (
                        <SelectItem key={language.id} value={language.code}>
                          {language.flag} {language.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-32 rounded-full shadow cursor-pointer">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl cursor-pointer">
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="json">JSON</SelectItem>
                      <SelectItem value="php">PHP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Language Files */}
        <motion.div 
          className="space-y-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          {filteredLanguageFiles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="rounded-2xl shadow-xl p-0">
                <CardContent className="p-12 text-center">
                  <Folder className="h-14 w-14 text-muted-foreground mx-auto mb-6" />
                  <h3 className="text-2xl font-bold mb-2">No language files found</h3>
                  <p className="text-muted-foreground mb-6 text-lg">
                    Get started by creating your first language file.
                  </p>
                  <Button onClick={() => handleCreateFile(activeLanguages[0]?.code || 'en', 'json')} className="rounded-full px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                    <Plus className="h-5 w-5 mr-2" />
                    Create Language File
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            filteredLanguageFiles.map((group, groupIndex) => (
              <motion.div
                key={group.language.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: groupIndex * 0.1 }}
              >
                <Card className="rounded-2xl shadow-xl p-0">
                  <CardHeader className="px-8 pt-8 pb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <span className="text-3xl">{group.language.flag}</span>
                        <div>
                          <CardTitle className="text-2xl font-bold">{group.language.name}</CardTitle>
                          <CardDescription className="text-lg text-muted-foreground">
                            {group.language.code} • {group.files.length} files
                          </CardDescription>
                        </div>
                        {group.language.is_default && (
                          <Badge variant="secondary" className="rounded-full px-3 py-1 text-base shadow-sm">Default</Badge>
                        )}
                        {group.language.is_rtl && (
                          <Badge variant="outline" className="rounded-full px-3 py-1 text-base shadow-sm">RTL</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCreateFile(group.language.code, 'json')}
                          className="rounded-full px-4 py-2 font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          JSON
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCreateFile(group.language.code, 'php')}
                          className="rounded-full px-4 py-2 font-semibold shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          PHP
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="px-8 pb-8">
                    {group.files.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <FileText className="h-10 w-10 mx-auto mb-4" />
                        <p className="text-lg">No language files for {group.language.name}</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {group.files.map((file, index) => (
                          <motion.div
                            key={index}
                            className="flex items-center justify-between p-5 border rounded-xl bg-white/80 dark:bg-neutral-900/80 shadow transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl gap-6 cursor-pointer"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.05 }}
                            whileHover={{ scale: 1.01, y: -2 }}
                          >
                            <div className="flex items-center gap-4">
                              {getFileIcon(file)}
                              <div>
                                <div className="font-semibold text-lg">{file.name}</div>
                                <div className="text-base text-muted-foreground">
                                  {file.keys_count} keys
                                </div>
                              </div>
                              <Badge className={getFileTypeColor(file.type) + " rounded-full px-3 py-1 text-base shadow-sm"}>
                                {file.type.toUpperCase()}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditFile(group.language, file)}
                                className="rounded-full p-2 hover:bg-primary/10 cursor-pointer"
                              >
                                <Edit className="h-5 w-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteDialog({
                                  open: true,
                                  file: file,
                                  language: group.language
                                })}
                                className="rounded-full p-2 hover:bg-red-100 cursor-pointer"
                              >
                                <Trash2 className="h-5 w-5 text-red-600" />
                              </Button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </motion.div>

        {/* Sync Keys Dialog */}
        <Dialog open={syncDialog} onOpenChange={setSyncDialog}>
          <DialogContent className="max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle>Sync Translation Keys</DialogTitle>
              <DialogDescription>
                Synchronize translation keys from one language to others.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="source_language">Source Language</Label>
                <Select
                  value={syncFormData.source_language}
                  onValueChange={(value) => setSyncFormData({ ...syncFormData, source_language: value })}
                >
                  <SelectTrigger className="rounded-full cursor-pointer">
                    <SelectValue placeholder="Select source language" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl cursor-pointer">
                    {activeLanguages.map(language => (
                      <SelectItem key={language.id} value={language.code}>
                        {language.flag} {language.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Target Languages</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {activeLanguages
                    .filter(lang => lang.code !== syncFormData.source_language)
                    .map(language => (
                    <div key={language.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={language.code}
                        checked={syncFormData.target_languages.includes(language.code)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSyncFormData({
                              ...syncFormData,
                              target_languages: [...syncFormData.target_languages, language.code]
                            });
                          } else {
                            setSyncFormData({
                              ...syncFormData,
                              target_languages: syncFormData.target_languages.filter(code => code !== language.code)
                            });
                          }
                        }}
                        className="cursor-pointer"
                      />
                      <Label htmlFor={language.code} className="flex items-center gap-2 cursor-pointer">
                        {language.flag} {language.name}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">File Type</Label>
                <Select
                  value={syncFormData.type}
                  onValueChange={(value: 'json' | 'php') => setSyncFormData({ ...syncFormData, type: value })}
                >
                  <SelectTrigger className="rounded-full cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl cursor-pointer">
                    <SelectItem value="json">JSON Files</SelectItem>
                    <SelectItem value="php">PHP Files</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {syncFormData.type === 'php' && (
                <div className="space-y-2">
                  <Label htmlFor="filename">PHP Filename</Label>
                  <Input
                    id="filename"
                    placeholder="messages.php"
                    value={syncFormData.filename}
                    onChange={(e) => setSyncFormData({ ...syncFormData, filename: e.target.value })}
                    className="rounded-full cursor-text"
                  />
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSyncDialog(false)} className="rounded-full cursor-pointer">
                Cancel
              </Button>
              <Button onClick={handleSyncKeys} className="rounded-full cursor-pointer">
                <RefreshCw className="h-4 w-4 mr-2" />
                Sync Keys
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, file: null, language: null })}>
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle>Delete Language File</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{deleteDialog.file?.name}" for {deleteDialog.language?.name}?
                This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialog({ open: false, file: null, language: null })} className="rounded-full cursor-pointer">
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteFile} className="rounded-full cursor-pointer">
                Delete File
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </AppLayout>
  );
}
