'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    CalendarDays,
    PawPrint,
    ClipboardPlus,
    Package,
    Receipt,
    Stethoscope,
    BarChart3,
    Shield,
    Mail,
    Settings,
    Users,
    ChevronLeft,
    ChevronRight,
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore, useSidebarStore } from '@/lib/store';
import { NAV_ITEMS } from '@/lib/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

const ICON_MAP: Record<string, LucideIcon> = {
    LayoutDashboard,
    CalendarDays,
    PawPrint,
    ClipboardPlus,
    Package,
    Receipt,
    Stethoscope,
    BarChart3,
    Shield,
    Mail,
    Settings,
    Users,
};

export function Sidebar() {
    const pathname = usePathname();
    const { profile } = useAuthStore();
    const { isCollapsed, toggle, isMobileOpen, setMobileOpen } = useSidebarStore();

    // Auto close mobile menu on path change
    React.useEffect(() => {
        setMobileOpen(false);
    }, [pathname, setMobileOpen]);

    if (!profile) return null;

    const filteredItems = NAV_ITEMS.filter((item) =>
        item.roles.includes(profile.role)
    );

    return (
        <TooltipProvider delayDuration={0}>
            <>
                {/* Mobile Overlay */}
                {isMobileOpen && (
                    <div
                        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
                        onClick={() => setMobileOpen(false)}
                    />
                )}

                <aside
                    className={cn(
                        'fixed left-0 top-0 z-50 h-screen border-r bg-sidebar transition-all duration-300 ease-in-out flex flex-col',
                        isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
                        isCollapsed ? 'md:w-[68px]' : 'md:w-[260px]',
                        'w-[260px]'
                    )}
                >
                    {/* Logo */}
                    <div className={cn(
                        'flex h-16 items-center border-b px-4',
                        isCollapsed ? 'justify-center' : 'gap-3'
                    )}>
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white shadow-sm">
                            <Image src="/logo.jpeg" alt="AniSanar Logo" fill className="object-cover" />
                        </div>
                        {!isCollapsed && (
                            <div className="flex flex-col">
                                <span className="text-sm font-bold text-sidebar-foreground">AniSanar</span>
                                <span className="text-[10px] text-muted-foreground">Sistema Veterinario</span>
                            </div>
                        )}
                    </div>

                    {/* Navigation */}
                    <ScrollArea className="flex-1 py-3">
                        <nav className="space-y-1 px-2">
                            {filteredItems.map((item) => {
                                const Icon = ICON_MAP[item.icon];
                                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

                                if (isCollapsed) {
                                    return (
                                        <Tooltip key={item.href}>
                                            <TooltipTrigger asChild>
                                                <Link
                                                    href={item.href}
                                                    className={cn(
                                                        'flex h-10 w-10 items-center justify-center rounded-lg mx-auto transition-all duration-200',
                                                        isActive
                                                            ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                                                            : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                                                    )}
                                                >
                                                    {Icon && <Icon className="h-5 w-5" />}
                                                </Link>
                                            </TooltipTrigger>
                                            <TooltipContent side="right" className="flex items-center gap-2">
                                                {item.label}
                                            </TooltipContent>
                                        </Tooltip>
                                    );
                                }

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={cn(
                                            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                                            isActive
                                                ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                                                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                                        )}
                                    >
                                        {Icon && <Icon className="h-5 w-5 shrink-0" />}
                                        <span className="truncate">{item.label}</span>
                                        {/* Badge placeholder — will be driven by realtime data */}
                                    </Link>
                                );
                            })}
                        </nav>
                    </ScrollArea>

                    <Separator />

                    {/* Collapse toggle (Desktop only) */}
                    <div className="p-2 hidden md:block">
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={toggle}
                            className="w-full flex items-center justify-center"
                        >
                            {isCollapsed ? (
                                <ChevronRight className="h-4 w-4" />
                            ) : (
                                <ChevronLeft className="h-4 w-4" />
                            )}
                        </Button>
                    </div>
                </aside>
            </>
        </TooltipProvider>
    );
}
