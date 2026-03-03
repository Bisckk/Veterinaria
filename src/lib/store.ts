import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Profile, UserRole, Notification } from '@/types';

interface AuthState {
    profile: Profile | null;
    isLoading: boolean;
    setProfile: (profile: Profile | null) => void;
    setLoading: (loading: boolean) => void;
    hasRole: (roles: UserRole[]) => boolean;
    clear: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            profile: null,
            isLoading: false,
            setProfile: (profile) => set({ profile, isLoading: false }),
            setLoading: (isLoading) => set({ isLoading }),
            hasRole: (roles) => {
                const { profile } = get();
                if (!profile) return false;
                return roles.includes(profile.role);
            },
            clear: () => set({ profile: null, isLoading: false }),
        }),
        {
            name: 'vetcare-auth',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({ profile: state.profile }),
        }
    )
);

interface NotificationState {
    notifications: Notification[];
    unreadCount: number;
    setNotifications: (notifications: Notification[]) => void;
    addNotification: (notification: Notification) => void;
    markAsRead: (id: string) => void;
    markAllAsRead: () => void;
    removeNotification: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
    notifications: [],
    unreadCount: 0,
    setNotifications: (notifications) =>
        set({
            notifications,
            unreadCount: notifications.filter((n) => !n.is_read).length,
        }),
    addNotification: (notification) =>
        set((state) => ({
            notifications: [notification, ...state.notifications],
            unreadCount: state.unreadCount + (notification.is_read ? 0 : 1),
        })),
    markAsRead: (id) =>
        set((state) => ({
            notifications: state.notifications.map((n) =>
                n.id === id ? { ...n, is_read: true } : n
            ),
            unreadCount: Math.max(0, state.unreadCount - 1),
        })),
    markAllAsRead: () =>
        set((state) => ({
            notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
            unreadCount: 0,
        })),
    removeNotification: (id) =>
        set((state) => ({
            notifications: state.notifications.filter((n) => n.id !== id),
            unreadCount: state.unreadCount - (state.notifications.find((n) => n.id === id && !n.is_read) ? 1 : 0),
        })),
}));

interface ThemeState {
    theme: 'light' | 'dark';
    setTheme: (theme: 'light' | 'dark') => void;
    toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            theme: 'light',
            setTheme: (theme) => set({ theme }),
            toggleTheme: () => set({ theme: get().theme === 'light' ? 'dark' : 'light' }),
        }),
        { name: 'vetcare-theme' }
    )
);

interface SidebarState {
    isCollapsed: boolean;
    isMobileOpen: boolean;
    setCollapsed: (collapsed: boolean) => void;
    setMobileOpen: (open: boolean) => void;
    toggle: () => void;
}

export const useSidebarStore = create<SidebarState>()((set, get) => ({
    isCollapsed: false,
    isMobileOpen: false,
    setCollapsed: (isCollapsed) => set({ isCollapsed }),
    setMobileOpen: (isMobileOpen) => set({ isMobileOpen }),
    toggle: () => set({ isCollapsed: !get().isCollapsed }),
}));
