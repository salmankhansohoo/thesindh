import { confirmDialog } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { router, useForm } from '@inertiajs/react';
import { Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ContentTypeOption, UserContentTypeAllocation } from './types';

interface Props {
  userId: number;
  contentTypes: ContentTypeOption[];
  allocations: UserContentTypeAllocation[];
  canManage: boolean;
}

/** Content types added to or taken away from one person on top of their role, optionally until a date. */
export function UserContentTypeExceptions({ userId, contentTypes, allocations, canManage }: Props) {
  const [open, setOpen] = useState(false);
  const form = useForm({ content_type_id: '', effect: 'allow' as 'allow' | 'deny', expires_at: '' });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.post(route('admin.users.allocateContentType', userId), {
      preserveScroll: true,
      onSuccess: () => {
        form.reset();
        setOpen(false);
      },
    });
  };

  const remove = async (allocation: UserContentTypeAllocation) => {
    const confirmed = await confirmDialog({
      title: 'Remove this exception?',
      description: `${allocation.effect === 'allow' ? 'Added' : 'Taken away'}: ${allocation.content_type}. The person goes back to what their role allows.`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (confirmed) {
      router.delete(route('admin.users.removeContentTypeAllocation', [userId, allocation.id]), { preserveScroll: true });
    }
  };

  return (
    <div className="space-y-3">
      {canManage && !open && (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)} className="rounded-full">
          <Plus className="mr-2 h-4 w-4" />
          Add exception
        </Button>
      )}
      {open && (
        <form onSubmit={submit} className="space-y-3 rounded-xl border bg-muted/30 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Content type</Label>
              <Select value={form.data.content_type_id} onValueChange={(value) => form.setData('content_type_id', value)}>
                <SelectTrigger className="text-xs">
                  <SelectValue placeholder="Choose a content type" />
                </SelectTrigger>
                <SelectContent>
                  {contentTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id.toString()}>{type.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.errors.content_type_id && <p className="text-xs text-red-600">{form.errors.content_type_id}</p>}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Exception</Label>
              <Select value={form.data.effect} onValueChange={(value: 'allow' | 'deny') => form.setData('effect', value)}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="allow">Add it for this person</SelectItem>
                  <SelectItem value="deny">Take it away from this person</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Until (optional)</Label>
            <Input type="datetime-local" value={form.data.expires_at} onChange={(e) => form.setData('expires_at', e.target.value)} className="text-xs" />
            {form.errors.expires_at && <p className="text-xs text-red-600">{form.errors.expires_at}</p>}
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={form.processing || !form.data.content_type_id} className="rounded-full">Save exception</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancel</Button>
          </div>
        </form>
      )}
      {allocations.length === 0 ? (
        <p className="text-xs text-muted-foreground">No content-type exceptions: this person works in the content types their role allows.</p>
      ) : (
        <ul className="space-y-2">
          {allocations.map((allocation) => (
            <li key={allocation.id} className="flex items-center justify-between rounded-xl border bg-muted/20 p-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={allocation.effect === 'allow' ? 'default' : 'destructive'} className="rounded-full">
                  {allocation.effect === 'allow' ? 'Added' : 'Taken away'}
                </Badge>
                <span className="font-medium">{allocation.content_type}</span>
                {allocation.expires_at && <span className="text-muted-foreground">until {new Date(allocation.expires_at).toLocaleDateString()}</span>}
              </div>
              {canManage && (
                <Button variant="ghost" size="sm" onClick={() => remove(allocation)} className="rounded-full text-destructive hover:text-destructive" aria-label="Remove exception">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
