'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    ClipboardPlus,
    CalendarDays,
    Search,
    FileText,
    Clock,
    AlertTriangle,
    Activity,
    Syringe,
    Pill,
    UserPlus,
    Scissors,
    CheckSquare,
    PawPrint,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, formatTime, getInitials, calcAge } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import { createClient } from '@/lib/supabase/client';
import { APPOINTMENT_STATUS_COLORS, APPOINTMENT_STATUS_LABELS } from '@/types';
import type { Appointment, Patient, PatientAlert } from '@/types';

function WidgetSkeleton() {
    return (
        <Card>
            <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                    <div className="h-4 w-1/3 bg-muted rounded" />
                    <div className="h-8 w-1/2 bg-muted rounded" />
                    <div className="h-3 w-2/3 bg-muted rounded" />
                </div>
            </CardContent>
        </Card>
    );
}

function EmptyState({ message, icon: Icon }: { message: string; icon: React.ComponentType<{ className?: string }> }) {
    return (
        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Icon className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-sm">{message}</p>
        </div>
    );
}

// ── Quick Actions (Medico) ───────────────────────────────
function MedicoQuickActions() {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/historial?mode=new">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetgreen-300 hover:bg-vetgreen-50/50 dark:hover:bg-vetgreen-950/20 transition-all">
                    <ClipboardPlus className="h-5 w-5 text-vetgreen-600" />
                    <span className="text-xs font-medium">Nueva Consulta</span>
                </Button>
            </Link>
            <Link href="/agenda">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetblue-300 hover:bg-vetblue-50/50 dark:hover:bg-vetblue-950/20 transition-all">
                    <CalendarDays className="h-5 w-5 text-vetblue-600" />
                    <span className="text-xs font-medium">Mi Agenda</span>
                </Button>
            </Link>
            <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetorange-300 hover:bg-vetorange-50/50 dark:hover:bg-vetorange-950/20 transition-all"
                onClick={() => document.dispatchEvent(new CustomEvent('open-command-palette'))}
            >
                <Search className="h-5 w-5 text-vetorange-600" />
                <span className="text-xs font-medium">Buscar Paciente</span>
            </Button>
            <Link href="/historial/plantillas">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-purple-300 hover:bg-purple-50/50 dark:hover:bg-purple-950/20 transition-all">
                    <FileText className="h-5 w-5 text-purple-600" />
                    <span className="text-xs font-medium">Mis Plantillas</span>
                </Button>
            </Link>
        </div>
    );
}

// ── Today's Appointments (Medico) ────────────────────────
function MedicoAppointmentsWidget() {
    const { profile } = useAuthStore();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profile) return;
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date().toISOString().split('T')[0];

                const { data } = await supabase
                    .from('appointments')
                    .select(`
            *,
            patient:patients(id, name, species, breed, date_of_birth, photo_url, alerts:patient_alerts(id, alert_type, description, is_active)),
            owner:owners(id, full_name)
          `)
                    .eq('doctor_id', profile.id)
                    .gte('scheduled_at', `${today}T00:00:00`)
                    .lte('scheduled_at', `${today}T23:59:59`)
                    .is('deleted_at', null)
                    .order('scheduled_at', { ascending: true });

                setAppointments((data as Appointment[]) || []);
            } catch {
                setAppointments([]);
            }
            setLoading(false);
        };
        fetchData();
    }, [profile]);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
                <CardDescription className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Mis Citas del Día
                </CardDescription>
            </CardHeader>
            <CardContent>
                {appointments.length === 0 ? (
                    <EmptyState message="Sin citas programadas para hoy" icon={CalendarDays} />
                ) : (
                    <div className="space-y-2">
                        {appointments.map((apt) => (
                            <Link key={apt.id} href={`/historial/${apt.patient_id}`}>
                                <div className={cn(
                                    'flex items-center gap-3 rounded-lg border p-3 transition-all hover:shadow-sm cursor-pointer',
                                    apt.status === 'en_consulta' && 'border-vetgreen-300 bg-vetgreen-50/50 dark:bg-vetgreen-950/20',
                                    apt.status === 'en_espera' && 'border-vetorange-200 bg-vetorange-50/30 dark:bg-vetorange-950/10'
                                )}>
                                    <div className="text-center min-w-[50px]">
                                        <p className="text-sm font-bold">{formatTime(apt.scheduled_at)}</p>
                                    </div>
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={apt.patient?.photo_url || undefined} />
                                        <AvatarFallback className="text-xs bg-vetgreen-100 text-vetgreen-700">
                                            {apt.patient?.name ? getInitials(apt.patient.name) : '?'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">{apt.patient?.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {apt.patient?.species} {apt.patient?.breed && `• ${apt.patient.breed}`}
                                        </p>
                                        {apt.chief_complaint && (
                                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                                Motivo: {apt.chief_complaint}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <Badge className={cn('text-[10px]', APPOINTMENT_STATUS_COLORS[apt.status])}>
                                            {APPOINTMENT_STATUS_LABELS[apt.status]}
                                        </Badge>
                                        {apt.patient?.alerts && apt.patient.alerts.filter(a => a.is_active).length > 0 && (
                                            <div className="flex gap-1">
                                                {apt.patient.alerts.filter(a => a.is_active).map((alert) => (
                                                    <span
                                                        key={alert.id}
                                                        className={cn(
                                                            'h-2 w-2 rounded-full',
                                                            alert.alert_type === 'alergia' && 'bg-vetred-500',
                                                            alert.alert_type === 'cronica' && 'bg-vetorange-500',
                                                            alert.alert_type === 'medicacion' && 'bg-yellow-500'
                                                        )}
                                                        title={alert.description}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Next Appointment Card ────────────────────────────────
function NextAppointmentCard() {
    const { profile } = useAuthStore();
    const [next, setNext] = useState<Appointment | null>(null);
    const [countdown, setCountdown] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profile) return;
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const now = new Date().toISOString();

                const { data } = await supabase
                    .from('appointments')
                    .select(`
            *,
            patient:patients(id, name, species, breed, date_of_birth, photo_url, alerts:patient_alerts(id, alert_type, description, is_active)),
            owner:owners(id, full_name)
          `)
                    .eq('doctor_id', profile.id)
                    .in('status', ['confirmada', 'en_espera'])
                    .gte('scheduled_at', now)
                    .is('deleted_at', null)
                    .order('scheduled_at', { ascending: true })
                    .limit(1)
                    .single();

                setNext(data as Appointment | null);
            } catch {
                setNext(null);
            }
            setLoading(false);
        };
        fetchData();
    }, [profile]);

    // Live countdown
    useEffect(() => {
        if (!next) return;
        const updateCountdown = () => {
            const diff = new Date(next.scheduled_at).getTime() - Date.now();
            if (diff <= 0) {
                setCountdown('Ahora');
                return;
            }
            const minutes = Math.floor(diff / 60000);
            if (minutes < 60) {
                setCountdown(`en ${minutes} min`);
            } else {
                const hours = Math.floor(minutes / 60);
                const remainingMinutes = minutes % 60;
                setCountdown(`en ${hours}h ${remainingMinutes}m`);
            }
        };
        updateCountdown();
        const interval = setInterval(updateCountdown, 60000);
        return () => clearInterval(interval);
    }, [next]);

    if (loading) return <WidgetSkeleton />;
    if (!next) return (
        <Card className="border-dashed">
            <CardContent className="p-6">
                <EmptyState message="Sin próxima cita programada" icon={Clock} />
            </CardContent>
        </Card>
    );

    return (
        <Card className="border-vetgreen-200 dark:border-vetgreen-800 bg-gradient-to-br from-vetgreen-50/50 to-transparent dark:from-vetgreen-950/20">
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Próxima Cita
                    </span>
                    <Badge variant="success" className="animate-pulse-soft">{countdown}</Badge>
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Link href={`/historial/${next.patient_id}`} className="block">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-14 w-14">
                            <AvatarImage src={next.patient?.photo_url || undefined} />
                            <AvatarFallback className="text-lg bg-vetgreen-100 text-vetgreen-700">
                                {next.patient?.name ? getInitials(next.patient.name) : '?'}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="text-lg font-bold">{next.patient?.name}</p>
                            <p className="text-sm text-muted-foreground">{formatTime(next.scheduled_at)}</p>
                            {next.chief_complaint && (
                                <p className="text-sm mt-1">{next.chief_complaint}</p>
                            )}
                            {next.patient?.alerts && next.patient.alerts.filter(a => a.is_active).length > 0 && (
                                <div className="flex gap-1.5 mt-2">
                                    {next.patient.alerts.filter(a => a.is_active).map((alert) => (
                                        <Badge
                                            key={alert.id}
                                            variant={alert.alert_type === 'alergia' ? 'danger' : alert.alert_type === 'cronica' ? 'warning' : 'info'}
                                            className="text-[10px]"
                                        >
                                            {alert.description}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </Link>
            </CardContent>
        </Card>
    );
}

// ── Monthly Summary Widget (Medico) ──────────────────────
function MedicoMonthlySummary() {
    const { profile } = useAuthStore();
    const [stats, setStats] = useState({ consultas: 0, recetas: 0, cirugias: 0, nuevos: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profile) return;
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const now = new Date();
                const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

                const { count: consultasCount } = await supabase
                    .from('appointments')
                    .select('id', { count: 'exact', head: true })
                    .eq('doctor_id', profile.id)
                    .eq('status', 'finalizada')
                    .gte('scheduled_at', monthStart)
                    .is('deleted_at', null);

                const { count: recetasCount } = await supabase
                    .from('prescriptions')
                    .select('id', { count: 'exact', head: true })
                    .gte('created_at', monthStart);

                const { count: cirugiasCount } = await supabase
                    .from('surgeries')
                    .select('id', { count: 'exact', head: true })
                    .eq('surgeon_id', profile.id)
                    .gte('created_at', monthStart)
                    .is('deleted_at', null);

                setStats({
                    consultas: consultasCount || 0,
                    recetas: recetasCount || 0,
                    cirugias: cirugiasCount || 0,
                    nuevos: 0,
                });
            } catch {
                // keep defaults
            }
            setLoading(false);
        };
        fetchData();
    }, [profile]);

    if (loading) return <WidgetSkeleton />;

    const items = [
        { label: 'Consultas', value: stats.consultas, icon: Activity, color: 'text-vetgreen-600' },
        { label: 'Recetas', value: stats.recetas, icon: Pill, color: 'text-vetblue-600' },
        { label: 'Cirugías', value: stats.cirugias, icon: Scissors, color: 'text-vetorange-600' },
        { label: 'Pac. Nuevos', value: stats.nuevos, icon: UserPlus, color: 'text-purple-600' },
    ];

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Resumen del Mes
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-4">
                    {items.map((item) => (
                        <div key={item.label} className="text-center p-3 rounded-lg bg-muted/50">
                            <item.icon className={cn('h-5 w-5 mx-auto mb-1', item.color)} />
                            <p className="text-2xl font-bold">{item.value}</p>
                            <p className="text-xs text-muted-foreground">{item.label}</p>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

// ── Delegated Tasks Widget ───────────────────────────────
function DelegatedTasksWidget() {
    const { profile } = useAuthStore();
    const [tasks, setTasks] = useState<Array<{ patient: string; task: string; status: string }>>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profile) return;
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date().toISOString().split('T')[0];

                const { data } = await supabase
                    .from('appointments')
                    .select(`
            id, delegation_notes, status,
            patient:patients(name),
            auxiliar:profiles!appointments_auxiliar_id_fkey(full_name)
          `)
                    .eq('doctor_id', profile.id)
                    .not('auxiliar_id', 'is', null)
                    .gte('scheduled_at', `${today}T00:00:00`)
                    .lte('scheduled_at', `${today}T23:59:59`)
                    .is('deleted_at', null);

                if (data) {
                    setTasks(
                        data.map((d: Record<string, unknown>) => ({
                            patient: (d.patient as { name: string })?.name || '',
                            task: (d.delegation_notes as string) || 'Tarea delegada',
                            status: d.status as string,
                        }))
                    );
                }
            } catch {
                setTasks([]);
            }
            setLoading(false);
        };
        fetchData();
    }, [profile]);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <CheckSquare className="h-4 w-4" />
                    Tareas Delegadas (Hoy)
                </CardDescription>
            </CardHeader>
            <CardContent>
                {tasks.length === 0 ? (
                    <EmptyState message="Sin tareas delegadas hoy" icon={CheckSquare} />
                ) : (
                    <div className="space-y-2">
                        {tasks.map((task, i) => (
                            <div key={i} className="flex items-center gap-3 rounded-lg border p-2.5">
                                <PawPrint className="h-4 w-4 text-vetgreen-500 shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{task.patient}</p>
                                    <p className="text-xs text-muted-foreground truncate">{task.task}</p>
                                </div>
                                <Badge variant="secondary" className="text-[10px]">{task.status}</Badge>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Recent Clinical Records Widget ───────────────────────
function RecentRecordsWidget() {
    const { profile } = useAuthStore();
    const [records, setRecords] = useState<Array<{ id: string; patient_name: string; date: string }>>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profile) return;
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { data } = await supabase
                    .from('medical_records')
                    .select('id, created_at, patient:patients(name)')
                    .eq('created_by', profile.id)
                    .is('deleted_at', null)
                    .order('created_at', { ascending: false })
                    .limit(5);

                if (data) {
                    setRecords(
                        data.map((r: Record<string, unknown>) => ({
                            id: r.id as string,
                            patient_name: (r.patient as { name: string })?.name || '',
                            date: new Date(r.created_at as string).toLocaleDateString('es-MX'),
                        }))
                    );
                }
            } catch {
                setRecords([]);
            }
            setLoading(false);
        };
        fetchData();
    }, [profile]);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <ClipboardPlus className="h-4 w-4" />
                    Últimas Historias Clínicas
                </CardDescription>
            </CardHeader>
            <CardContent>
                {records.length === 0 ? (
                    <EmptyState message="Sin historias clínicas recientes" icon={ClipboardPlus} />
                ) : (
                    <div className="space-y-2">
                        {records.map((record) => (
                            <Link key={record.id} href={`/historial/registro/${record.id}`}>
                                <div className="flex items-center justify-between rounded-lg border p-2.5 hover:bg-muted/50 transition-colors cursor-pointer">
                                    <div className="flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-vetblue-500" />
                                        <span className="text-sm font-medium">{record.patient_name}</span>
                                    </div>
                                    <span className="text-xs text-muted-foreground">{record.date}</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Main Medico Dashboard ────────────────────────────────
export function MedicoDashboard() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Mi Día Clínico</h1>
                <p className="text-muted-foreground">Tu agenda y actividades del día</p>
            </div>

            <MedicoQuickActions />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <MedicoAppointmentsWidget />
                <NextAppointmentCard />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MedicoMonthlySummary />
                <DelegatedTasksWidget />
                <RecentRecordsWidget />
            </div>
        </div>
    );
}
