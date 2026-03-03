'use client';

import React from 'react';
import { useAuthStore } from '@/lib/store';
import { JefeDashboard } from '@/components/dashboards/jefe-dashboard';
import { MedicoDashboard } from '@/components/dashboards/medico-dashboard';
import { RecepcionistaDashboard } from '@/components/dashboards/recepcionista-dashboard';
import { AuxiliarDashboard } from '@/components/dashboards/auxiliar-dashboard';

export default function DashboardPage() {
    const { profile } = useAuthStore();

    if (!profile) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <p className="text-sm text-muted-foreground">Cargando perfil...</p>
            </div>
        );
    }

    switch (profile.role) {
        case 'jefe':
            return <JefeDashboard />;
        case 'medico':
            return <MedicoDashboard />;
        case 'recepcionista':
            return <RecepcionistaDashboard />;
        case 'auxiliar':
            return <AuxiliarDashboard />;
        default:
            return (
                <div className="flex min-h-[60vh] items-center justify-center">
                    <p className="text-sm text-muted-foreground">Tu perfil no tiene un rol válido.</p>
                </div>
            );
    }
}
