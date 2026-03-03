import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers/providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'AniSanar — Sistema de Gestión Veterinaria',
    description: 'Sistema integral de gestión para clínicas veterinarias. Administra citas, pacientes, historiales clínicos, inventario y facturación.',
    keywords: ['veterinaria', 'gestión', 'clínica', 'mascotas', 'citas'],
    icons: {
        icon: '/logo.jpeg',
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="es" suppressHydrationWarning>
            <body className={inter.className}>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
