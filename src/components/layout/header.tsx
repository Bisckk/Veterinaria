'use client';

import React, { useEffect, useCallback } from 'react';
// unused import omitted
import {
    Search,
    Bell,
    LogOut,
    Sun,
    Moon,
    User,
    Menu,
    ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore, useNotificationStore, useSidebarStore } from '@/lib/store';
import { ROLE_LABELS, ROLE_COLORS } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getInitials } from '@/lib/utils';
import { useTheme } from 'next-themes';

export function Header() {
    const { profile } = useAuthStore();
    const { unreadCount, notifications } = useNotificationStore();
    const { isCollapsed, isMobileOpen, setMobileOpen } = useSidebarStore();
    const { theme, setTheme } = useTheme();

    const handleLogout = useCallback(() => {
        // We use window.location to do a hard navigation to the switch route.
        // AuthProvider and middleware handle the actual cleanup logic automatically.
        window.location.href = '/login?switch=1';
    }, []);

    // Ctrl+K shortcut
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                // Will trigger command palette
                document.dispatchEvent(new CustomEvent('open-command-palette'));
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    if (!profile) return null;

    return (
        <header
            className={cn(
                'fixed top-0 right-0 z-30 h-16 border-b bg-background/80 backdrop-blur-xl transition-all duration-300',
                isCollapsed ? 'md:left-[68px]' : 'md:left-[260px]',
                'left-0'
            )}
        >
            <div className="flex h-full items-center justify-between px-4 md:px-6">
                <div className="flex flex-1 items-center gap-2 md:gap-4 md:flex-none">
                    {/* Mobile Menu Toggle */}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="md:hidden shrink-0"
                        onClick={() => setMobileOpen(!isMobileOpen)}
                    >
                        <Menu className="h-5 w-5" />
                        <span className="sr-only">Menú</span>
                    </Button>

                    {/* Global Search */}
                    <button
                        onClick={() => document.dispatchEvent(new CustomEvent('open-command-palette'))}
                        className="flex flex-1 items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted md:w-[320px] w-full"
                    >
                        <Search className="h-4 w-4 shrink-0" />
                        <span className="truncate text-left flex-1 md:flex-none">Buscar pacientes, tutores, citas...</span>
                        <kbd className="ml-auto pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex shrink-0">
                            <span className="text-xs">Ctrl</span>K
                        </kbd>
                    </button>
                </div>

                {/* Right side actions */}
                <div className="flex items-center gap-3">
                    {/* Theme toggle */}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="relative"
                    >
                        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                        <span className="sr-only">Cambiar tema</span>
                    </Button>

                    {/* Notifications bell */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="relative">
                                <Bell className="h-5 w-5" />
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-vetred-500 text-[10px] font-bold text-white animate-pulse-soft">
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                                <span className="sr-only">Notificaciones</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[380px]">
                            <DropdownMenuLabel className="flex items-center justify-between">
                                <span>Notificaciones</span>
                                {unreadCount > 0 && (
                                    <Badge variant="secondary" className="text-xs">
                                        {unreadCount} sin leer
                                    </Badge>
                                )}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {notifications.length === 0 ? (
                                <div className="py-8 text-center text-sm text-muted-foreground">
                                    <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                                    <p>No hay notificaciones</p>
                                </div>
                            ) : (
                                notifications.slice(0, 5).map((notification) => (
                                    <DropdownMenuItem
                                        key={notification.id}
                                        className={cn(
                                            'flex flex-col items-start gap-1 p-3 cursor-pointer',
                                            !notification.is_read && 'bg-primary/5'
                                        )}
                                    >
                                        <span className="text-sm font-medium">{notification.title}</span>
                                        <span className="text-xs text-muted-foreground">{notification.message}</span>
                                    </DropdownMenuItem>
                                ))
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {/* User menu */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={profile.avatar_url || undefined} />
                                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                        {getInitials(profile.full_name)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="hidden md:flex flex-col items-start">
                                    <span className="text-sm font-medium leading-tight">{profile.full_name}</span>
                                    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', ROLE_COLORS[profile.role])}>
                                        {ROLE_LABELS[profile.role]}
                                    </span>
                                </div>
                                <ChevronDown className="h-3 w-3 text-muted-foreground hidden md:block" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium">{profile.full_name}</p>
                                    <p className="text-xs text-muted-foreground">{profile.email}</p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                                {theme === 'dark' ? (
                                    <Sun className="mr-2 h-4 w-4" />
                                ) : (
                                    <Moon className="mr-2 h-4 w-4" />
                                )}
                                {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={handleLogout} className="text-vetred-600">
                                <LogOut className="mr-2 h-4 w-4" />
                                Cerrar sesión
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}
