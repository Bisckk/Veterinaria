'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    CalendarPlus,
    UserPlus,
    Receipt,
    Search,
    Clock,
    Users,
    DollarSign,
    Syringe,
    Package,
    Phone,
    AlertTriangle,
    Activity,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency, formatTime, getInitials } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { createClient } from '@/lib/supabase/client';
import { APPOINTMENT_STATUS_COLORS, APPOINTMENT_STATUS_LABELS } from '@/types';
import type { Appointment } from '@/types';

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
function RecepQuickActions() {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/agenda?mode=create">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetgreen-300 hover:bg-vetgreen-50/50 dark:hover:bg-vetgreen-950/20 transition-all">
                    <CalendarPlus className="h-5 w-5 text-vetgreen-600" />
                    <span className="text-xs font-medium">Nueva Cita</span>
                </Button>
            </Link>
            <Link href="/pacientes?mode=create">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetblue-300 hover:bg-vetblue-50/50 dark:hover:bg-vetblue-950/20 transition-all">
                    <UserPlus className="h-5 w-5 text-vetblue-600" />
                    <span className="text-xs font-medium">Nuevo Paciente</span>
                </Button>
            </Link>
            <Link href="/facturacion?modo=cobrar">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetorange-300 hover:bg-vetorange-50/50 dark:hover:bg-vetorange-950/20 transition-all">
                    <Receipt className="h-5 w-5 text-vetorange-600" />
                    <span className="text-xs font-medium">Cobrar Factura</span>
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

// ── Today's Agenda Widget ────────────────────────────────
function TodaysAgendaWidget() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date().toISOString().split('T')[0];

                const { data } = await supabase
                    .from('appointments')
                    .select(`
            *,
            patient:patients(id, name, species, photo_url),
            owner:owners(id, full_name),
            doctor:profiles!appointments_doctor_id_fkey(full_name)
          `)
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
    }, []);

    if (loading) return <WidgetSkeleton />;

    const waiting = appointments.filter((a) => a.status === 'en_espera');

    return (
        <Card className="lg:col-span-2 lg:row-span-2">
            <CardHeader className="pb-3">
                <CardDescription className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Agenda del Día
                    </span>
                    <Badge variant="secondary">{appointments.length} citas</Badge>
                </CardDescription>
            </CardHeader>
            <CardContent className="max-h-[500px] overflow-y-auto scrollbar-thin">
                {/* Waiting patients first */}
                {waiting.length > 0 && (
                    <div className="mb-4">
                        <p className="text-xs font-semibold text-vetorange-600 uppercase tracking-wider mb-2">
                            En Espera ({waiting.length})
                        </p>
                        <div className="space-y-1.5">
                            {waiting.map((apt) => (
                                <div key={apt.id} className="flex items-center gap-3 rounded-lg border border-vetorange-200 bg-vetorange-50/50 dark:bg-vetorange-950/20 p-2.5">
                                    <span className="text-sm font-bold min-w-[45px]">{formatTime(apt.scheduled_at)}</span>
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={apt.patient?.photo_url || undefined} />
                                        <AvatarFallback className="text-xs">{apt.patient?.name ? getInitials(apt.patient.name) : '?'}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">{apt.patient?.name}</p>
                                        <p className="text-xs text-muted-foreground truncate">Dr. {apt.doctor?.full_name}</p>
                                    </div>
                                    <Badge className={cn('text-[10px]', APPOINTMENT_STATUS_COLORS[apt.status])}>
                                        {APPOINTMENT_STATUS_LABELS[apt.status]}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* All appointments */}
                {appointments.length === 0 ? (
                    <EmptyState message="Sin citas programadas para hoy" icon={Clock} />
                ) : (
                    <div className="space-y-1.5">
                        {appointments.filter((a) => a.status !== 'en_espera').map((apt) => (
                            <div key={apt.id} className="flex items-center gap-3 rounded-lg border p-2.5 hover:bg-muted/30 transition-colors">
                                <span className="text-sm font-bold min-w-[45px] text-muted-foreground">{formatTime(apt.scheduled_at)}</span>
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={apt.patient?.photo_url || undefined} />
                                    <AvatarFallback className="text-xs">{apt.patient?.name ? getInitials(apt.patient.name) : '?'}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{apt.patient?.name}</p>
                                    <p className="text-xs text-muted-foreground truncate">Dr. {apt.doctor?.full_name}</p>
                                </div>
                                <Badge className={cn('text-[10px]', APPOINTMENT_STATUS_COLORS[apt.status])}>
                                    {APPOINTMENT_STATUS_LABELS[apt.status]}
                                </Badge>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Pending Invoices Widget ──────────────────────────────
function PendingInvoicesWidget() {
    const [invoices, setInvoices] = useState<Array<{ owner_name: string; total: number }>>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { data } = await supabase
                    .from('invoices')
                    .select('total, owner:owners(full_name)')
                    .eq('status', 'pendiente')
                    .is('deleted_at', null)
                    .limit(5);

                if (data) {
                    setInvoices(
                        data.map((d: Record<string, unknown>) => ({
                            owner_name: (d.owner as { full_name: string })?.full_name || 'Sin nombre',
                            total: d.total as number,
                        }))
                    );
                }
            } catch {
                setInvoices([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <Receipt className="h-4 w-4" />
                    Facturas Pendientes
                </CardDescription>
            </CardHeader>
            <CardContent>
                {invoices.length === 0 ? (
                    <EmptyState message="Sin facturas pendientes" icon={Receipt} />
                ) : (
                    <div className="space-y-2">
                        {invoices.map((inv, i) => (
                            <div key={i} className="flex items-center justify-between rounded-lg border p-2.5">
                                <span className="text-sm truncate flex-1">{inv.owner_name}</span>
                                <span className="text-sm font-bold text-vetorange-600">{formatCurrency(inv.total)}</span>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Daily Revenue Widget ─────────────────────────────────
function DailyRevenueWidget() {
    const [total, setTotal] = useState(0);
    const [txCount, setTxCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date().toISOString().split('T')[0];

                const { data } = await supabase
                    .from('payments')
                    .select('amount')
                    .gte('created_at', `${today}T00:00:00`)
                    .lte('created_at', `${today}T23:59:59`);

                if (data) {
                    setTotal(data.reduce((sum, p) => sum + p.amount, 0));
                    setTxCount(data.length);
                }
            } catch {
                // keep defaults
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Cobrado Hoy
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-3xl font-bold tracking-tight">{formatCurrency(total)}</p>
                <p className="text-xs text-muted-foreground mt-1">{txCount} transacción(es)</p>
            </CardContent>
        </Card>
    );
}

// ── Low Stock Alerts Widget ──────────────────────────────
function LowStockAlertsWidget() {
    const [count, setCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { count: lowCount } = await supabase
                    .from('products')
                    .select('id', { count: 'exact', head: true })
                    .lte('current_stock', 0) // Simplified — in production would compare with minimum_stock
                    .is('deleted_at', null);

                setCount(lowCount || 0);
            } catch {
                // keep defaults
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Link href="/inventario?filter=critico">
            <Card className="cursor-pointer hover:shadow-lg transition-all">
                <CardHeader className="pb-2">
                    <CardDescription className="flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        Stock Bajo
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {count === 0 ? (
                        <EmptyState message="Inventario con stock suficiente" icon={Package} />
                    ) : (
                        <div className="flex items-center gap-3">
                            <AlertTriangle className="h-8 w-8 text-vetorange-500" />
                            <div>
                                <p className="text-2xl font-bold text-vetorange-600">{count}</p>
                                <p className="text-xs text-muted-foreground">producto(s) en nivel crítico</p>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}

// ── Unconfirmed Tomorrow Widget ──────────────────────────
function UnconfirmedTomorrowWidget() {
    const [unconfirmed, setUnconfirmed] = useState<Array<{ owner_name: string; patient_name: string; time: string }>>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                const tomorrowStr = tomorrow.toISOString().split('T')[0];

                const { data } = await supabase
                    .from('appointments')
                    .select(`
            scheduled_at,
            patient:patients(name),
            owner:owners(full_name, primary_phone)
          `)
                    .eq('status', 'pendiente')
                    .gte('scheduled_at', `${tomorrowStr}T00:00:00`)
                    .lte('scheduled_at', `${tomorrowStr}T23:59:59`)
                    .is('deleted_at', null);

                if (data) {
                    setUnconfirmed(
                        data.map((d: Record<string, unknown>) => ({
                            owner_name: (d.owner as { full_name: string })?.full_name || '',
                            patient_name: (d.patient as { name: string })?.name || '',
                            time: formatTime(d.scheduled_at as string),
                        }))
                    );
                }
            } catch {
                setUnconfirmed([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Sin Confirmar (Mañana)
                </CardDescription>
            </CardHeader>
            <CardContent>
                {unconfirmed.length === 0 ? (
                    <EmptyState message="Todas las citas de mañana están confirmadas" icon={Phone} />
                ) : (
                    <div className="space-y-2">
                        {unconfirmed.slice(0, 5).map((item, i) => (
                            <div key={i} className="flex items-center gap-2 rounded-lg border p-2.5">
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{item.patient_name}</p>
                                    <p className="text-xs text-muted-foreground truncate">{item.owner_name} • {item.time}</p>
                                </div>
                                <Badge variant="warning" className="text-[10px]">Pendiente</Badge>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Main Recepcionista Dashboard ─────────────────────────
export function RecepcionistaDashboard() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Centro de Operaciones</h1>
                <p className="text-muted-foreground">Gestión de recepción y agenda del día</p>
            </div>

            <RecepQuickActions />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <TodaysAgendaWidget />
                <div className="space-y-4">
                    <DailyRevenueWidget />
                    <PendingInvoicesWidget />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <LowStockAlertsWidget />
                <UnconfirmedTomorrowWidget />
            </div>
        </div>
    );
}
