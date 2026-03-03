import type { NavItem } from '@/types';

export const NAV_ITEMS: NavItem[] = [
    {
        label: 'Panel Principal',
        href: '/dashboard',
        icon: 'LayoutDashboard',
        roles: ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    },
    {
        label: 'Agenda',
        href: '/agenda',
        icon: 'CalendarDays',
        roles: ['jefe', 'medico', 'recepcionista', 'auxiliar'],
        badgeKey: 'pending_appointments',
    },
    {
        label: 'Pacientes',
        href: '/pacientes',
        icon: 'PawPrint',
        roles: ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    },
    {
        label: 'Historia Clínica',
        href: '/historial',
        icon: 'ClipboardPlus',
        roles: ['jefe', 'medico', 'auxiliar'],
    },
    {
        label: 'Inventario',
        href: '/inventario',
        icon: 'Package',
        roles: ['jefe', 'medico', 'recepcionista', 'auxiliar'],
        badgeKey: 'low_stock',
    },
    {
        label: 'Facturación',
        href: '/facturacion',
        icon: 'Receipt',
        roles: ['jefe', 'recepcionista'],
        badgeKey: 'pending_invoices',
    },
    {
        label: 'Cirugías',
        href: '/cirugias',
        icon: 'Stethoscope',
        roles: ['jefe', 'medico', 'auxiliar'],
    },
    {
        label: 'Reportes',
        href: '/reportes',
        icon: 'BarChart3',
        roles: ['jefe', 'medico', 'recepcionista', 'auxiliar'],
    },
    {
        label: 'Auditoría',
        href: '/auditoria',
        icon: 'Shield',
        roles: ['jefe'],
    },
    {
        label: 'Comunicaciones',
        href: '/comunicaciones',
        icon: 'Mail',
        roles: ['jefe', 'recepcionista'],
    },
    {
        label: 'Configuración',
        href: '/configuracion',
        icon: 'Settings',
        roles: ['jefe'],
    },
    {
        label: 'Usuarios',
        href: '/usuarios',
        icon: 'Users',
        roles: ['jefe'],
    },
];
