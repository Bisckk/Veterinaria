'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { useAuthStore, useSidebarStore } from '@/lib/store';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { CommandPalette } from '@/components/layout/command-palette';

export default function AuthenticatedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isCollapsed } = useSidebarStore();
    const { profile } = useAuthStore();

    if (!profile) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-10 w-10 rounded-full border-4 border-muted border-t-primary animate-spin" />
                    <p className="text-sm text-muted-foreground">Cargando sesión...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            <Sidebar />
            <Header />
            <CommandPalette />
            <main
                className={cn(
                    'pt-16 transition-all duration-300 min-h-screen',
                    isCollapsed ? 'md:pl-[68px]' : 'md:pl-[260px]'
                )}
            >
                <div className="p-4 md:p-6">{children}</div>
            </main>
        </div>
    );
}
