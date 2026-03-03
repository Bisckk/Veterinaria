'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/lib/store';
import type { Profile } from '@/types';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const { setProfile, setLoading } = useAuthStore();

    useEffect(() => {
        const withTimeout = <T,>(promise: PromiseLike<T>, ms: number): Promise<T> => {
            return new Promise<T>((resolve, reject) => {
                const timeoutId = window.setTimeout(() => reject(new Error('AUTH_TIMEOUT')), ms);
                Promise.resolve(promise)
                    .then((value) => {
                        window.clearTimeout(timeoutId);
                        resolve(value);
                    })
                    .catch((error: unknown) => {
                        window.clearTimeout(timeoutId);
                        reject(error);
                    });
            });
        };
        let supabase: ReturnType<typeof createClient> | null = null;
        try {
            supabase = createClient();
        } catch {
            setProfile(null);
            setLoading(false);
            if (pathname !== '/login' && pathname !== '/') {
                router.push('/login');
            }
            return;
        }
        if (!supabase) return;
        const supabaseClient = supabase;
        const isSwitchAccountRoute =
            pathname === '/login' &&
            new URLSearchParams(window.location.search).get('switch') === '1';
        if (isSwitchAccountRoute) {
            setProfile(null);
            setLoading(false);
            void supabaseClient.auth.signOut({ scope: 'local' });
            void fetch('/api/auth/logout', { method: 'POST', keepalive: true });
        }
        const getMetaString = (meta: unknown, key: string) => {
            if (!meta || typeof meta !== 'object') return undefined;
            const value = (meta as Record<string, unknown>)[key];
            return typeof value === 'string' ? value : undefined;
        };
        const buildFallbackProfile = (sessionUser: {
            id: string;
            email?: string | null;
            user_metadata?: unknown;
            app_metadata?: unknown;
        }): Profile => ({
            id: sessionUser.id,
            role: (getMetaString(sessionUser.app_metadata, 'role') || getMetaString(sessionUser.user_metadata, 'role') || 'auxiliar') as Profile['role'],
            full_name: getMetaString(sessionUser.user_metadata, 'full_name') || sessionUser.email || '',
            avatar_url: null,
            email: sessionUser.email || '',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            deleted_at: null,
        });
        const loadProfile = async (userId: string, fallback: Profile) => {
            try {
                const { data: profileData } = await withTimeout(
                    supabaseClient
                        .from('profiles')
                        .select('*')
                        .eq('id', userId)
                        .single(),
                    1500
                );
                if (profileData) {
                    setProfile({
                        ...profileData,
                        email: fallback.email,
                    } as Profile);
                }
            } catch {
                setProfile(fallback);
            }
        };

        const initAuth = async () => {
            if (pathname !== '/login' && pathname !== '/') {
                setLoading(true);
            }
            try {
                const { data: { session } } = await withTimeout(supabaseClient.auth.getSession(), 2500);

                if (session?.user) {
                    const fallback = buildFallbackProfile(session.user);
                    setProfile(fallback);
                    void loadProfile(session.user.id, fallback);
                    return;
                } else {
                    setProfile(null);
                    if (pathname !== '/login' && pathname !== '/') {
                        router.push('/login');
                    }
                }
            } catch {
                setProfile(null);
                if (pathname !== '/login' && pathname !== '/') {
                    router.push('/login');
                }
            } finally {
                setLoading(false);
            }
        };

        if (!isSwitchAccountRoute) {
            initAuth();
        }

        // Listen for auth state changes
        const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(
            async (event, session) => {
                try {
                    if (event === 'SIGNED_OUT') {
                        setProfile(null);
                        if (pathname !== '/login') {
                            router.replace('/login?switch=1');
                        }
                    } else if (event === 'SIGNED_IN' && session?.user) {
                        const fallback = buildFallbackProfile(session.user);
                        setProfile(fallback);
                        void loadProfile(session.user.id, fallback);
                    }
                } catch {
                    setProfile(null);
                }
            }
        );

        const handlePageClose = () => {
            void supabaseClient.auth.signOut({ scope: 'local' });
            navigator.sendBeacon('/api/auth/logout');
        };
        window.addEventListener('pagehide', handlePageClose);

        return () => {
            window.removeEventListener('pagehide', handlePageClose);
            subscription.unsubscribe();
        };
    }, [router, pathname, setProfile, setLoading]);

    return <>{children}</>;
}
