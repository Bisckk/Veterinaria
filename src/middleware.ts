import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { UserRole } from '@/types';

// Route access configuration per role
const ROUTE_ACCESS: Record<string, UserRole[]> = {
    '/dashboard': ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    '/agenda': ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    '/pacientes': ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    '/historial': ['jefe', 'medico', 'auxiliar'],
    '/inventario': ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    '/facturacion': ['jefe', 'recepcionista'],
    '/cirugias': ['jefe', 'medico', 'auxiliar'],
    '/reportes': ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    '/auditoria': ['jefe'],
    '/comunicaciones': ['jefe', 'recepcionista'],
    '/configuracion': ['jefe'],
    '/usuarios': ['jefe'],
};

export async function middleware(request: NextRequest) {
    const pathname = request.nextUrl.pathname;
    const switchAccount = pathname === '/login' && request.nextUrl.searchParams.get('switch') === '1';
    const isStaticAsset = pathname.startsWith('/_next') || pathname.includes('.');
    const isApiRoute = pathname.startsWith('/api');
    const isPublicRoute = pathname === '/' || pathname === '/login';

    if (isStaticAsset || isApiRoute) {
        return NextResponse.next();
    }

    if (switchAccount) {
        return NextResponse.next();
    }

    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                get(name: string) {
                    return request.cookies.get(name)?.value;
                },
                set(name: string, value: string, options: CookieOptions) {
                    request.cookies.set({ name, value, ...options });
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    response.cookies.set({ name, value, ...options });
                },
                remove(name: string, options: CookieOptions) {
                    request.cookies.set({ name, value: '', ...options });
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    response.cookies.set({ name, value: '', ...options });
                },
            },
        }
    );

    const { data: { session } } = await supabase.auth.getSession();

    if (isPublicRoute) {
        if (session && !switchAccount) {
            return NextResponse.redirect(new URL('/dashboard', request.url));
        }
        return response;
    }

    if (!session) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
    }

    const userRole = (session.user?.app_metadata?.role ||
        session.user?.user_metadata?.role || 'auxiliar') as UserRole;

    const matchedRoute = Object.keys(ROUTE_ACCESS).find((route) =>
        pathname.startsWith(route)
    );

    if (matchedRoute) {
        const allowedRoles = ROUTE_ACCESS[matchedRoute];
        if (!allowedRoles.includes(userRole)) {
            return NextResponse.redirect(new URL('/dashboard', request.url));
        }
    }

    return response;
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};
