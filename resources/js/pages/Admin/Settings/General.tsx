import React, { useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type BreadcrumbItem } from '@/types';
import { toast } from 'sonner';
import axios from 'axios';
import { Save } from 'lucide-react';
import { formatLocalDateTime } from '@/lib/datetimeLocal';
import CmsDateTimePicker from '@/components/CmsDateTimePicker';

interface GeneralSettingsProps {
  pageBuilderEnabledPages: boolean;
  pageBuilderEnabledPosts: boolean;
  pageBuilderEnabledContentTypes: boolean;
  auth: any;
  comingSoonEnabled: boolean;
  comingSoonTitle: string;
  comingSoonMessage: string;
  comingSoonExpiryEnabled?: boolean;
  comingSoonExpiryDate?: string | null;
  comingSoonPasswordEnabled: boolean;
  comingSoonPasswordExpiry: string;
  comingSoonPasswordSet: boolean;
  comingSoonPasswordCurrent?: string | null;
  chatWidgetEnabled: boolean;
  chatWidgetShowOnComingSoon: boolean;
}

interface ContentTypeToggle {
  id: number;
  name: string;
  plural_name: string;
  pagebuilder_enabled: boolean;
}

function getCsrfToken() {
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta ? meta.getAttribute('content') : '';
}

function parseExpiryFromProp(raw: string | null | undefined): Date | null {
  if (!raw || !String(raw).trim()) {
    return null;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default function GeneralSettings({
  pageBuilderEnabledPages: initialPages,
  pageBuilderEnabledPosts: initialPosts,
  pageBuilderEnabledContentTypes: initialContentTypes,
  comingSoonEnabled: comingSoonEnabledProp,
  comingSoonTitle: comingSoonTitleProp,
  comingSoonMessage: comingSoonMessageProp,
  comingSoonExpiryEnabled: comingSoonExpiryEnabledProp,
  comingSoonExpiryDate: comingSoonExpiryDateProp,
  chatWidgetEnabled: chatWidgetEnabledProp,
  chatWidgetShowOnComingSoon: chatWidgetShowOnComingSoonProp,
  comingSoonPasswordEnabled: comingSoonPasswordEnabledProp,
  comingSoonPasswordExpiry: comingSoonPasswordExpiryProp,
  comingSoonPasswordSet: comingSoonPasswordSetProp,
  comingSoonPasswordCurrent: comingSoonPasswordCurrentProp,
  auth,
}: GeneralSettingsProps) {
  const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Settings', href: route('admin.settings.index') },
    { title: 'General Settings', href: route('admin.settings.general') },
  ];

  const [pagesEnabled, setPagesEnabled] = React.useState(initialPages);
  const [postsEnabled, setPostsEnabled] = React.useState(initialPosts);
  const [contentTypesEnabled, setContentTypesEnabled] = React.useState(initialContentTypes);
  const [saving, setSaving] = React.useState(false);
  const [comingSoonEnabled, setComingSoonEnabled] = useState(comingSoonEnabledProp);
  const [comingSoonTitle, setComingSoonTitle] = useState(comingSoonTitleProp || 'Coming Soon');
  const [comingSoonMessage, setComingSoonMessage] = useState(
    comingSoonMessageProp || 'We are working hard to launch soon. Stay tuned!',
  );
  const [comingSoonExpiryEnabled, setComingSoonExpiryEnabled] = useState<boolean>(!!comingSoonExpiryEnabledProp);
  const [comingSoonExpiryDate, setComingSoonExpiryDate] = useState<Date | null>(() =>
    parseExpiryFromProp(comingSoonExpiryDateProp),
  );
  const [comingSoonSaving, setComingSoonSaving] = useState(false);
  const [chatWidgetEnabled, setChatWidgetEnabled] = useState(chatWidgetEnabledProp);
  const [chatWidgetShowOnComingSoon, setChatWidgetShowOnComingSoon] = useState(chatWidgetShowOnComingSoonProp);
  const [chatSaving, setChatSaving] = useState(false);

  // Password protection state
  const [passwordEnabled, setPasswordEnabled] = useState(comingSoonPasswordEnabledProp);
  const [password, setPassword] = useState(comingSoonPasswordCurrentProp || '');
  const [passwordExpiry, setPasswordExpiry] = useState(comingSoonPasswordExpiryProp || '24h');
  const [passwordSet, setPasswordSet] = useState(comingSoonPasswordSetProp);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [contentTypes, setContentTypes] = useState<ContentTypeToggle[]>([]);
  const [loadingContentTypes, setLoadingContentTypes] = useState(true);

  const handleToggle = async (type: 'pages' | 'posts' | 'contenttypes', value: boolean) => {
    setSaving(true);
    try {
      await axios.post(
        '/admin/settings/general/pagebuilder',
        {
          type,
          enabled: value,
        },
        {
          headers: {
            'X-CSRF-TOKEN': getCsrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
      );
      if (type === 'pages') setPagesEnabled(value);
      if (type === 'posts') setPostsEnabled(value);
      if (type === 'contenttypes') setContentTypesEnabled(value);
      toast.success('Page Builder setting updated');
    } catch (e) {
      toast.error('Failed to update setting');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    axios
      .get('/admin/settings/general/content-types-pagebuilder')
      .then((res) => {
        setContentTypes(res.data.contentTypes);
      })
      .finally(() => setLoadingContentTypes(false));
  }, []);

  const handleContentTypeToggle = async (id: number, value: boolean) => {
    setContentTypes((prev) => prev.map((ct) => (ct.id === id ? { ...ct, pagebuilder_enabled: value } : ct)));
    try {
      await axios.post(`/admin/settings/general/content-types-pagebuilder/${id}`, { enabled: value });
      toast.success('Page Builder setting updated for content type');
    } catch (e) {
      toast.error('Failed to update content type setting');
    }
  };

  const handleComingSoonSave = async () => {
    setComingSoonSaving(true);
    try {
      let expiry_date = null;
      if (comingSoonExpiryEnabled && comingSoonExpiryDate) {
        expiry_date = comingSoonExpiryDate.toISOString();
      }

      await axios.post(
        '/admin/settings/general/coming-soon',
        {
          enabled: comingSoonEnabled,
          title: comingSoonTitle,
          message: comingSoonMessage,
          expiry_enabled: comingSoonExpiryEnabled,
          expiry_date,
        },
        {
          headers: {
            'X-CSRF-TOKEN': getCsrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
      );
      toast.success('Coming soon settings updated');
    } catch (e) {
      toast.error('Failed to update coming soon settings');
    } finally {
      setComingSoonSaving(false);
    }
  };

  const handleChatWidgetSave = async () => {
    setChatSaving(true);
    try {
      await axios.post(
        '/admin/settings/general/chat-widget',
        {
          enabled: chatWidgetEnabled,
          show_on_coming_soon: chatWidgetShowOnComingSoon,
        },
        {
          headers: {
            'X-CSRF-TOKEN': getCsrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
      );
      toast.success('Chat widget settings updated');
    } catch (e) {
      toast.error('Failed to update chat widget settings');
    } finally {
      setChatSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    if (passwordEnabled && !password && !passwordSet) {
      toast.error('Please enter a password to enable password protection.');
      return;
    }
    setPasswordSaving(true);
    try {
      await axios.post(
        '/admin/settings/general/coming-soon-password',
        {
          password_enabled: passwordEnabled,
          password: password || undefined,
          password_expiry: passwordExpiry,
        },
        {
          headers: {
            'X-CSRF-TOKEN': getCsrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
      );
      toast.success('Password settings saved.');
      if (password) {
        setPasswordSet(true);
        // Don't clear — keep showing the password so admin can reference it
      }
    } catch (e) {
      toast.error('Failed to save password settings.');
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="General Settings" />
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">General Settings</h1>
          <p className="text-gray-600 dark:text-gray-400">Basic site configuration and preferences.</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Coming Soon</CardTitle>
            <CardDescription>Toggle maintenance/coming-soon mode and set the message shown to visitors.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-medium">Enable Coming Soon</div>
                <p className="text-sm text-muted-foreground">
                  When enabled, public visitors see the coming soon page. Admins bypass automatically.
                </p>
              </div>
              <ModernToggle
                checked={comingSoonEnabled}
                onCheckedChange={(checked) => setComingSoonEnabled(checked)}
                disabled={comingSoonSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="coming_soon_title">Title</Label>
              <Input
                id="coming_soon_title"
                value={comingSoonTitle}
                onChange={(e) => setComingSoonTitle(e.target.value)}
                placeholder="Coming Soon"
                disabled={comingSoonSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="coming_soon_message">Message</Label>
              <Textarea
                id="coming_soon_message"
                value={comingSoonMessage}
                onChange={(e) => setComingSoonMessage(e.target.value)}
                placeholder="We are working hard to launch soon. Stay tuned!"
                rows={3}
                disabled={comingSoonSaving}
              />
            </div>

            <div className="space-y-2">
              <Label>Auto-disable on date</Label>
              <div className="flex flex-wrap items-center gap-4">
                <ModernToggle
                  checked={comingSoonExpiryEnabled}
                  onCheckedChange={(checked) => setComingSoonExpiryEnabled(checked)}
                  disabled={comingSoonSaving}
                />
                <CmsDateTimePicker
                  value={comingSoonExpiryDate}
                  onChange={(d: Date | null) => setComingSoonExpiryDate(d)}
                  showTimeSelect
                  disabled={!comingSoonExpiryEnabled || comingSoonSaving}
                  placeholder="Select date and time…"
                  className="w-full min-w-[240px] md:w-auto"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Expiry is saved as UTC (ISO). The picker uses your local time; when this moment passes, coming soon mode
                can auto-disable.
              </p>
              {comingSoonExpiryDate && (
                <p className="text-sm text-muted-foreground">
                  Expiry (local):{' '}
                  <span className="font-medium text-foreground">{formatLocalDateTime(comingSoonExpiryDate)}</span>
                </p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button type="button" onClick={handleComingSoonSave} disabled={comingSoonSaving}>
                <Save className="mr-2 h-4 w-4" />
                {comingSoonSaving ? 'Saving…' : 'Save Coming Soon'}
              </Button>
            </div>

            {/* Password Protection */}
            <div className="border-t border-border pt-4 mt-2">
              <h3 className="font-semibold text-sm mb-3">Password Protection</h3>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-sm">Require password to enter website</div>
                    <p className="text-xs text-muted-foreground">
                      Visitors must enter a password before seeing the site.
                    </p>
                  </div>
                  <ModernToggle
                    checked={passwordEnabled}
                    onCheckedChange={setPasswordEnabled}
                    disabled={passwordSaving}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="coming_soon_password">
                    {passwordSet ? 'Password' : 'Set Password'}
                  </Label>
                  <Input
                    id="coming_soon_password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={passwordSet ? '' : 'Enter a password (min. 4 characters)'}
                    disabled={passwordSaving}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password_expiry">Session expires after</Label>
                  <Select
                    value={passwordExpiry}
                    onValueChange={setPasswordExpiry}
                    disabled={passwordSaving}
                  >
                    <SelectTrigger id="password_expiry" className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="24h">24 hours</SelectItem>
                      <SelectItem value="3d">3 days</SelectItem>
                      <SelectItem value="1w">1 week</SelectItem>
                      <SelectItem value="1m">1 month</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    How long a visitor stays authenticated after entering the correct password.
                  </p>
                </div>

                <div className="flex justify-end">
                  <Button type="button" variant="outline" onClick={handlePasswordSave} disabled={passwordSaving}>
                    <Save className="mr-2 h-4 w-4" />
                    {passwordSaving ? 'Saving…' : 'Save Password Settings'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Chat Widget</CardTitle>
            <CardDescription>Enable or disable the chat widget across the frontend (including coming soon page).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div>
                <div className="font-medium">Enable Chat Widget</div>
                <p className="text-sm text-muted-foreground">Turns the chat widget on or off for visitors.</p>
              </div>
              <ModernToggle checked={chatWidgetEnabled} onCheckedChange={setChatWidgetEnabled} disabled={chatSaving} />
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <div className="font-medium">Show on Coming Soon page</div>
                <p className="text-sm text-muted-foreground">
                  If enabled, visitors can use chat while the site is in coming soon mode.
                </p>
              </div>
              <ModernToggle
                checked={chatWidgetShowOnComingSoon}
                onCheckedChange={setChatWidgetShowOnComingSoon}
                disabled={chatSaving || !chatWidgetEnabled}
              />
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={handleChatWidgetSave} disabled={chatSaving}>
                <Save className="mr-2 h-4 w-4" />
                {chatSaving ? 'Saving…' : 'Save Chat Widget'}
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Page Builder Options</CardTitle>
            <CardDescription>Enable the Page Builder feature for each type individually.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between py-4">
              <span className="font-medium">Enable Page Builder for Pages</span>
              <ModernToggle checked={pagesEnabled} onCheckedChange={(checked) => handleToggle('pages', checked)} disabled={saving} />
            </div>
            <div className="flex items-center justify-between py-4">
              <span className="font-medium">Enable Page Builder for Posts</span>
              <ModernToggle checked={postsEnabled} onCheckedChange={(checked) => handleToggle('posts', checked)} disabled={saving} />
            </div>
            <div className="mt-8">
              <h3 className="font-semibold mb-2">Enable Page Builder for Content Types</h3>
              {loadingContentTypes ? (
                <div>Loading...</div>
              ) : (
                <div className="divide-y divide-gray-200 dark:divide-neutral-700">
                  {contentTypes.map((ct) => (
                    <div key={ct.id} className="flex items-center justify-between py-2">
                      <span>{ct.plural_name || ct.name}</span>
                      <ModernToggle checked={ct.pagebuilder_enabled} onCheckedChange={(checked) => handleContentTypeToggle(ct.id, checked)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
