'use client';

import React from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/components/providers/auth-provider';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem={false}
            disableTransitionOnChange
        >
            <AuthProvider>
                {children}
                <Toaster
                    position="bottom-right"
                    duration={3000}
                    toastOptions={{
                        classNames: {
                            toast: 'bg-background border-border shadow-lg',
                            title: 'text-foreground',
                            description: 'text-muted-foreground',
                            success: 'border-vetgreen-200 bg-vetgreen-50 dark:bg-vetgreen-950/30 dark:border-vetgreen-800',
                            error: 'border-vetred-200 bg-vetred-50 dark:bg-vetred-950/30 dark:border-vetred-800',
                            info: 'border-vetblue-200 bg-vetblue-50 dark:bg-vetblue-950/30 dark:border-vetblue-800',
                        },
                    }}
                    richColors
                    closeButton
                />
            </AuthProvider>
        </ThemeProvider>
    );
}
