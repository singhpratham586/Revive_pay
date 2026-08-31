import React, { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DetailDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  children: ReactNode;
}

export function DetailDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children
}: DetailDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm transition-opacity duration-300 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content className={cn(
          "fixed inset-y-0 right-0 z-50 w-full max-w-md lg:max-w-xl flex flex-col bg-card border-l border-border shadow-2xl transition-transform duration-300 ease-in-out",
          "data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right",
          "data-[state=open]:animate-in data-[state=open]:slide-in-from-right"
        )}>
          <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4 bg-muted/20">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-3">
                <Dialog.Title className="text-base font-bold text-foreground">
                  {title}
                </Dialog.Title>
                {badge && <div>{badge}</div>}
              </div>
              {subtitle && (
                <Dialog.Description className="text-xs text-muted-foreground">
                  {subtitle}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <button
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          
          <div className="flex-1 overflow-y-auto bg-background p-5">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
