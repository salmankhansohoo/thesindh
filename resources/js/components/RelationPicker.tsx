import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Search, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface RelatedContent {
  id: number;
  [key: string]: string | number | boolean; // Dynamic fields
}

interface RelationPickerProps {
  value: RelatedContent | RelatedContent[] | null;
  onChange: (value: RelatedContent | RelatedContent[] | null) => void;
  targetContentType: string;
  displayField: string;
  multiple?: boolean;
  label: string;
  required?: boolean;
  error?: string;
}

export default function RelationPicker({
  value,
  onChange,
  targetContentType,
  displayField,
  multiple = false,
  label,
  required = false,
  error
}: RelationPickerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [availableContent, setAvailableContent] = useState<RelatedContent[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const selectedContent = multiple
    ? (Array.isArray(value) ? value : [])
    : (value && !Array.isArray(value) ? [value] : []);

  useEffect(() => {
    if (isDialogOpen) {
      fetchAvailableContent();
    }
  }, [isDialogOpen, targetContentType]);

  // Published entries of the target type, scheduled ones included (marked), searched on the server.
  const fetchAvailableContent = async (term = searchTerm) => {
    setLoading(true);
    try {
      const { data } = await axios.get(route('api.relations.search', targetContentType), {
        params: { search: term, per_page: 50 },
      });
      setAvailableContent(data.data ?? []);
    } catch {
      toast.error(t('admin.relations.load_failed', 'Could not load the entries. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleContentSelect = (content: RelatedContent) => {
    if (multiple) {
      const currentContent = Array.isArray(value) ? value : [];
      const exists = currentContent.find(c => c.id === content.id);

      if (exists) {
        // Remove if already selected
        const newContent = currentContent.filter(c => c.id !== content.id);
        onChange(newContent.length > 0 ? newContent : null);
      } else {
        // Add to selection
        onChange([...currentContent, content]);
      }
    } else {
      onChange(content);
      setIsDialogOpen(false);
    }
  };

  const handleRemoveContent = (contentId: number) => {
    if (multiple) {
      const currentContent = Array.isArray(value) ? value : [];
      const newContent = currentContent.filter(c => c.id !== contentId);
      onChange(newContent.length > 0 ? newContent : null);
    } else {
      onChange(null);
    }
  };

  // Search again a moment after typing stops.
  useEffect(() => {
    if (!isDialogOpen) return;
    const timer = window.setTimeout(() => fetchAvailableContent(searchTerm), 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const filteredContent = availableContent;

  const isSelected = (contentId: number) => {
    return selectedContent.some(c => c.id === contentId);
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {label}
        {required && <Badge variant="destructive" className="text-xs">Required</Badge>}
        <Badge variant="outline" className="text-xs">{targetContentType}</Badge>
      </Label>

      {/* Selected Content Display */}
      {selectedContent.length > 0 && (
        <div className="space-y-2">
          {selectedContent.map((content) => (
            <div key={content.id} className="flex items-center gap-3 p-3 border rounded-lg">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {content[displayField] || `Item ${content.id}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  ID: {content.id}
                  {content.status && ` • ${content.status}`}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveContent(content.id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Content Picker Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            {selectedContent.length > 0
              ? `${multiple ? 'Add More' : 'Change'} ${targetContentType}`
              : `Select ${targetContentType}`
            }
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Select {targetContentType}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={`Search ${targetContentType}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Content List */}
            <div className="flex-1 overflow-auto max-h-96">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading...
                </div>
              ) : filteredContent.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No {targetContentType} found
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>ID</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredContent.map((content) => (
                      <TableRow key={content.id}>
                        <TableCell className="font-medium">
                          {content[displayField] || `Item ${content.id}`}
                        </TableCell>
                        <TableCell>
                          {content.scheduled ? (
                            <Badge variant="outline" className="border-amber-300 text-amber-700 dark:text-amber-400">
                              {t('admin.relations.scheduled', 'Scheduled')}
                            </Badge>
                          ) : (
                            <Badge variant="default">{t('admin.relations.published', 'Published')}</Badge>
                          )}
                        </TableCell>
                        <TableCell>{content.id}</TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            size="sm"
                            variant={isSelected(content.id) ? "destructive" : "default"}
                            onClick={() => handleContentSelect(content)}
                          >
                            {isSelected(content.id) ? "Remove" : "Select"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
