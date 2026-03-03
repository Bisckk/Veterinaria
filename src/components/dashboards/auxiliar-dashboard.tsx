'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    Scale,
    Syringe,
    ListTodo,
    Search,
    Clock,
    AlertTriangle,
    Activity,
    CheckCircle,
    Circle,
    Thermometer,
    HeartPulse,
    PawPrint,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, formatTime } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import { createClient } from '@/lib/supabase/client';

function WidgetSkeleton() {
    return (
        <Card>
            <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                    <div className="h-4 w-1/3 bg-muted rounded" />
                    <div className="h-8 w-1/2 bg-muted rounded" />
                </div>
            </CardContent>
        </Card>
    );
}

function EmptyState({ message, icon: Icon }: { message: string; icon: React.ComponentType<{ className?: string }> }) {
    return (
        <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
            <Icon className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-sm">{message}</p>
        </div>
    );
}

// ── Quick Actions ────────────────────────────────────────
function AuxiliarQuickActions() {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/pacientes?action=peso">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetgreen-300 hover:bg-vetgreen-50/50 dark:hover:bg-vetgreen-950/20 transition-all">
                    <Scale className="h-5 w-5 text-vetgreen-600" />
                    <span className="text-xs font-medium">Registrar Peso</span>
                </Button>
            </Link>
            <Link href="/historial?action=vacuna">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetblue-300 hover:bg-vetblue-50/50 dark:hover:bg-vetblue-950/20 transition-all">
                    <Syringe className="h-5 w-5 text-vetblue-600" />
                    <span className="text-xs font-medium">Aplicar Vacuna</span>
                </Button>
            </Link>
            <Link href="/agenda?filter=mis-tareas">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetorange-300 hover:bg-vetorange-50/50 dark:hover:bg-vetorange-950/20 transition-all">
                    <ListTodo className="h-5 w-5 text-vetorange-600" />
                    <span className="text-xs font-medium">Mis Tareas</span>
                </Button>
            </Link>
            <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-purple-300 hover:bg-purple-50/50 dark:hover:bg-purple-950/20 transition-all"
                onClick={() => document.dispatchEvent(new CustomEvent('open-command-palette'))}
            >
                <Search className="h-5 w-5 text-purple-600" />
                <span className="text-xs font-medium">Buscar Paciente</span>
            </Button>
        </div>
    );
}

// ── Today's Tasks Widget ─────────────────────────────────
function TodaysTasksWidget() {
    const { profile } = useAuthStore();
    const [tasks, setTasks] = useState<Array<{
        id: string;
        patient: string;
        task: string;
        time: string;
        status: string;
    }>>([]);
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
            id, scheduled_at, delegation_notes, status,
            patient:patients(name)
          `)
                    .eq('auxiliar_id', profile.id)
                    .gte('scheduled_at', `${today}T00:00:00`)
                    .lte('scheduled_at', `${today}T23:59:59`)
                    .is('deleted_at', null)
                    .order('scheduled_at', { ascending: true });

                if (data) {
                    setTasks(
                        data.map((d: Record<string, unknown>) => ({
                            id: d.id as string,
                            patient: (d.patient as { name: string })?.name || '',
                            task: (d.delegation_notes as string) || 'Tarea asignada',
                            time: formatTime(d.scheduled_at as string),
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

    const statusIcon = (status: string) => {
        switch (status) {
            case 'finalizada':
                return <CheckCircle className="h-4 w-4 text-vetgreen-500" />;
            case 'en_consulta':
                return <Activity className="h-4 w-4 text-vetblue-500 animate-pulse" />;
            default:
                return <Circle className="h-4 w-4 text-muted-foreground" />;
        }
    };

    return (
        <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
                <CardDescription className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        <ListTodo className="h-4 w-4" />
                        Mis Tareas del Día
                    </span>
                    <Badge variant="secondary">{tasks.length} tarea(s)</Badge>
                </CardDescription>
            </CardHeader>
            <CardContent>
                {tasks.length === 0 ? (
                    <EmptyState message="Sin tareas asignadas para hoy" icon={ListTodo} />
                ) : (
                    <div className="space-y-2">
                        {tasks.map((task) => (
                            <div key={task.id} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/30 transition-colors">
                                {statusIcon(task.status)}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <PawPrint className="h-3 w-3 text-vetgreen-500" />
                                        <p className="text-sm font-medium truncate">{task.patient}</p>
                                    </div>
                                    <p className="text-xs text-muted-foreground truncate">{task.task}</p>
                                </div>
                                <span className="text-xs text-muted-foreground">{task.time}</span>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Next Task Card ───────────────────────────────────────
function NextTaskCard() {
    const { profile } = useAuthStore();
    const [nextTask, setNextTask] = useState<{
        patient: string;
        task: string;
        time: string;
    } | null>(null);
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
            scheduled_at, delegation_notes,
            patient:patients(name)
          `)
                    .eq('auxiliar_id', profile.id)
                    .in('status', ['confirmada', 'en_espera', 'pendiente'])
                    .gte('scheduled_at', now)
                    .is('deleted_at', null)
                    .order('scheduled_at', { ascending: true })
                    .limit(1)
                    .single();

                if (data) {
                    const patientData = data.patient as unknown as { name: string } | null;
                    setNextTask({
                        patient: patientData?.name || '',
                        task: (data.delegation_notes as string) || 'Tarea asignada',
                        time: formatTime(data.scheduled_at),
                    });
                }
            } catch {
                setNextTask(null);
            }
            setLoading(false);
        };
        fetchData();
    }, [profile]);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card className={cn(
            nextTask
                ? 'border-vetblue-200 dark:border-vetblue-800 bg-gradient-to-br from-vetblue-50/50 to-transparent dark:from-vetblue-950/20'
                : 'border-dashed'
        )}>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Próxima Tarea
                </CardDescription>
            </CardHeader>
            <CardContent>
                {!nextTask ? (
                    <EmptyState message="Sin tareas pendientes" icon={Clock} />
                ) : (
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <PawPrint className="h-5 w-5 text-vetblue-500" />
                            <p className="text-lg font-bold">{nextTask.patient}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">{nextTask.task}</p>
                        <Badge variant="info">{nextTask.time}</Badge>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Monthly Summary Widget (Auxiliar) ────────────────────
function AuxiliarMonthlySummary() {
    const { profile } = useAuthStore();
    const [stats, setStats] = useState({ vacunas: 0, signos: 0, tareas: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profile) return;
        setLoading(false);
        setStats({ vacunas: 0, signos: 0, tareas: 0 });
    }, [profile]);

    if (loading) return <WidgetSkeleton />;

    const items = [
        { label: 'Vacunas Aplicadas', value: stats.vacunas, icon: Syringe, color: 'text-vetblue-600' },
        { label: 'Signos Registrados', value: stats.signos, icon: HeartPulse, color: 'text-vetred-600' },
        { label: 'Tareas Completadas', value: stats.tareas, icon: CheckCircle, color: 'text-vetgreen-600' },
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
                <div className="grid grid-cols-3 gap-3">
                    {items.map((item) => (
                        <div key={item.label} className="text-center p-3 rounded-lg bg-muted/50">
                            <item.icon className={cn('h-5 w-5 mx-auto mb-1', item.color)} />
                            <p className="text-xl font-bold">{item.value}</p>
                            <p className="text-[10px] text-muted-foreground leading-tight">{item.label}</p>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

// ── Medical Alerts Widget ────────────────────────────────
function MedicalAlertsWidget() {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Alertas Médicas Activas
                </CardDescription>
            </CardHeader>
            <CardContent>
                <EmptyState message="Sin alertas médicas para pacientes asignados" icon={AlertTriangle} />
            </CardContent>
        </Card>
    );
}

// ── Main Auxiliar Dashboard ──────────────────────────────
export function AuxiliarDashboard() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Mis Tareas del Día</h1>
                <p className="text-muted-foreground">Tus asignaciones y actividades de hoy</p>
            </div>

            <AuxiliarQuickActions />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <TodaysTasksWidget />
                <NextTaskCard />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AuxiliarMonthlySummary />
                <MedicalAlertsWidget />
            </div>
        </div>
    );
}
