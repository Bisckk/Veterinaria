'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/lib/store';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
    Clock,
    CheckCircle,
    UserCheck,
    Stethoscope,
    XCircle,
    AlertCircle,
    Check,
} from 'lucide-react';
import type { AppointmentStatus, UserRole } from '@/types';
import { APPOINTMENT_STATUS_LABELS } from '@/types';

interface StatusTransitionProps {
    appointmentId: string;
    currentStatus: AppointmentStatus;
    onStatusChange?: (newStatus: AppointmentStatus) => void;
}

const STATUS_FLOW: Record<AppointmentStatus, AppointmentStatus[]> = {
    pendiente: ['confirmada', 'cancelada'],
    confirmada: ['en_espera', 'cancelada'],
    en_espera: ['en_consulta', 'no_asistio'],
    en_consulta: ['finalizada'],
    finalizada: [],
    cancelada: ['pendiente'],
    no_asistio: ['pendiente'],
};

const STATUS_ICONS: Record<AppointmentStatus, React.ReactNode> = {
    pendiente: <Clock className="h-4 w-4" />,
    confirmada: <CheckCircle className="h-4 w-4" />,
    en_espera: <UserCheck className="h-4 w-4" />,
    en_consulta: <Stethoscope className="h-4 w-4" />,
    finalizada: <Check className="h-4 w-4" />,
    cancelada: <XCircle className="h-4 w-4" />,
    no_asistio: <AlertCircle className="h-4 w-4" />,
};

const STATUS_COLORS: Record<AppointmentStatus, string> = {
    pendiente: 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300',
    confirmada: 'bg-vetblue-100 text-vetblue-700 hover:bg-vetblue-200 dark:bg-vetblue-900/30 dark:text-vetblue-400',
    en_espera: 'bg-vetorange-100 text-vetorange-700 hover:bg-vetorange-200 dark:bg-vetorange-900/30',
    en_consulta: 'bg-vetgreen-100 text-vetgreen-700 hover:bg-vetgreen-200 dark:bg-vetgreen-900/30',
    finalizada: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30',
    cancelada: 'bg-vetred-100 text-vetred-700 hover:bg-vetred-200 dark:bg-vetred-900/30',
    no_asistio: 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-900/30',
};

const ROLE_ALLOWED_TARGETS: Record<UserRole, AppointmentStatus[]> = {
    jefe: ['pendiente', 'confirmada', 'en_espera', 'en_consulta', 'finalizada', 'cancelada', 'no_asistio'],
    medico: ['en_consulta', 'finalizada'],
    recepcionista: ['confirmada', 'en_espera', 'cancelada', 'no_asistio'],
    auxiliar: [],
};

export function AppointmentStatusTransition({
    appointmentId,
    currentStatus,
    onStatusChange,
}: StatusTransitionProps) {
    const { profile } = useAuthStore();
    const [updating, setUpdating] = useState(false);
    const nextStates = STATUS_FLOW[currentStatus].filter((status) => {
        if (!profile) return false;
        return ROLE_ALLOWED_TARGETS[profile.role].includes(status);
    });

    if (nextStates.length === 0) return null;

    const handleTransition = async (newStatus: AppointmentStatus) => {
        setUpdating(true);
        try {
            const supabase = createClient();
            const { error } = await supabase
                .from('appointments')
                .update({ status: newStatus })
                .eq('id', appointmentId);

            if (error) throw error;
            toast.success(`Estado cambiado a: ${APPOINTMENT_STATUS_LABELS[newStatus]}`);
            onStatusChange?.(newStatus);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Error desconocido';
            toast.error(`Error: ${message}`);
        }
        setUpdating(false);
    };

    return (
        <div className="flex items-center gap-1.5 flex-wrap">
            {nextStates.map((status) => (
                <Button
                    key={status}
                    variant="ghost"
                    size="sm"
                    disabled={updating}
                    onClick={() => handleTransition(status)}
                    className={cn('h-7 text-xs gap-1.5 rounded-full px-3', STATUS_COLORS[status])}
                >
                    {STATUS_ICONS[status]}
                    {APPOINTMENT_STATUS_LABELS[status]}
                </Button>
            ))}
        </div>
    );
}
