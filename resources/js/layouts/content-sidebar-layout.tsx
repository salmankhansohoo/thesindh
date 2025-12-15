import React, { useState } from 'react';
import AppLayout from './app-layout';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface ContentSidebarLayoutProps {
  sidebar: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  breadcrumbs?: any;
  auth?: any;
  noPadding?: boolean;
  [key: string]: any; // For any other AppLayout props
}

const ContentSidebarLayout: React.FC<ContentSidebarLayoutProps> = ({
  sidebar,
  children,
  className,
  breadcrumbs,
  auth,
  noPadding,
  ...appLayoutProps
}) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth} noPadding={noPadding} {...appLayoutProps}>
      <div className="flex">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-72 min-w-[240px] max-w-xs h-screen sticky top-0 bg-white dark:bg-neutral-900 border-r border-muted-foreground/10">
          {sidebar}
        </div>
        {/* Main Content Area */}
        <div className="flex-1 min-w-0 p-2 lg:p-2">
          <div className={cn('space-y-4 p-3 sm:p-4 lg:p-4 h-full w-full bg-white dark:bg-neutral-900 border border-muted-foreground/10 relative overflow-y-auto', className)}>
            {/* Mobile Sidebar Trigger */}
            <div className="lg:hidden mb-4">
              <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 px-2">
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 p-0">
                  <div className="h-full bg-white dark:bg-neutral-900 border-r border-muted-foreground/10">
                    {sidebar}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
            {children}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default ContentSidebarLayout; 