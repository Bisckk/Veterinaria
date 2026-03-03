'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    CalendarPlus,
    UserPlus,
    FileBarChart,
    Package,
    TrendingUp,
    TrendingDown,
    Clock,
    Users,
    AlertTriangle,
    DollarSign,
    Activity,
    CheckCircle2,
    XCircle,
    Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn, formatCurrency, getInitials } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
} from 'recharts';

// ── Types for dashboard data ─────────────────────────────
interface DailyRevenue {
    today: number;
    lastWeek: number;
    delta: number;
}

interface AppointmentSummary {
    confirmada: number;
    en_espera: number;
    en_consulta: number;
    finalizada: number;
    cancelada: number;
}

interface TeamMember {
    id: string;
    name: string;
    role: string;
    status: 'en_consulta' | 'disponible' | 'offline';
}

interface DoctorConsultations {
    name: string;
    count: number;
}

interface CriticalAlert {
    type: 'stock' | 'vacuna' | 'deuda' | 'cita';
    message: string;
    link: string;
    count: number;
}

interface LowStockItem {
    name: string;
    current: number;
    minimum: number;
}

interface DebtorOwner {
    name: string;
    amount: number;
}

interface ChartDay {
    day: string;
    revenue: number;
}

// ── Quick Action Buttons ─────────────────────────────────
function QuickActions() {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/agenda?mode=create">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetgreen-300 hover:bg-vetgreen-50/50 dark:hover:bg-vetgreen-950/20 transition-all">
                    <CalendarPlus className="h-5 w-5 text-vetgreen-600" />
                    <span className="text-xs font-medium">Nueva Cita</span>
                </Button>
            </Link>
            <Link href="/usuarios?action=create">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetblue-300 hover:bg-vetblue-50/50 dark:hover:bg-vetblue-950/20 transition-all">
                    <UserPlus className="h-5 w-5 text-vetblue-600" />
                    <span className="text-xs font-medium">Nuevo Usuario</span>
                </Button>
            </Link>
            <Link href="/reportes">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetorange-300 hover:bg-vetorange-50/50 dark:hover:bg-vetorange-950/20 transition-all">
                    <FileBarChart className="h-5 w-5 text-vetorange-600" />
                    <span className="text-xs font-medium">Reportes</span>
                </Button>
            </Link>
            <Link href="/inventario?filter=critico">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:border-vetred-300 hover:bg-vetred-50/50 dark:hover:bg-vetred-950/20 transition-all">
                    <Package className="h-5 w-5 text-vetred-600" />
                    <span className="text-xs font-medium">Inventario Crítico</span>
                </Button>
            </Link>
        </div>
    );
}

// ── Widget Skeleton ──────────────────────────────────────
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

// ── Empty State ──────────────────────────────────────────
function EmptyState({ message, icon: Icon }: { message: string; icon: React.ComponentType<{ className?: string }> }) {
    return (
        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Icon className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-sm">{message}</p>
        </div>
    );
}

// ── Revenue Widget ───────────────────────────────────────
function RevenueWidget() {
    const [data, setData] = useState<DailyRevenue | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Simulate data fetch — in production this queries Supabase
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date();
                const todayStr = today.toISOString().split('T')[0];

                const { data: paymentsToday } = await supabase
                    .from('payments')
                    .select('amount')
                    .gte('created_at', `${todayStr}T00:00:00`)
                    .lte('created_at', `${todayStr}T23:59:59`);

                const lastWeekDate = new Date(today);
                lastWeekDate.setDate(lastWeekDate.getDate() - 7);
                const lastWeekStr = lastWeekDate.toISOString().split('T')[0];

                const { data: paymentsLastWeek } = await supabase
                    .from('payments')
                    .select('amount')
                    .gte('created_at', `${lastWeekStr}T00:00:00`)
                    .lte('created_at', `${lastWeekStr}T23:59:59`);

                const todayTotal = paymentsToday?.reduce((sum, p) => sum + p.amount, 0) || 0;
                const lastWeekTotal = paymentsLastWeek?.reduce((sum, p) => sum + p.amount, 0) || 0;
                const delta = lastWeekTotal > 0 ? ((todayTotal - lastWeekTotal) / lastWeekTotal) * 100 : 0;

                setData({ today: todayTotal, lastWeek: lastWeekTotal, delta });
            } catch {
                setData({ today: 0, lastWeek: 0, delta: 0 });
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Link href="/reportes?filter=hoy">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-200 group">
                <CardHeader className="pb-2">
                    <CardDescription className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Ingresos del Día
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-bold tracking-tight">
                                {formatCurrency(data?.today || 0)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                vs la semana pasada: {formatCurrency(data?.lastWeek || 0)}
                            </p>
                        </div>
                        {data && data.delta !== 0 && (
                            <Badge
                                variant={data.delta >= 0 ? 'success' : 'danger'}
                                className="flex items-center gap-1"
                            >
                                {data.delta >= 0 ? (
                                    <TrendingUp className="h-3 w-3" />
                                ) : (
                                    <TrendingDown className="h-3 w-3" />
                                )}
                                {Math.abs(data.delta).toFixed(1)}%
                            </Badge>
                        )}
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}

// ── Appointments Summary Widget ──────────────────────────
function AppointmentsWidget() {
    const [data, setData] = useState<AppointmentSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date().toISOString().split('T')[0];

                const { data: appointments } = await supabase
                    .from('appointments')
                    .select('status')
                    .gte('scheduled_at', `${today}T00:00:00`)
                    .lte('scheduled_at', `${today}T23:59:59`)
                    .is('deleted_at', null);

                const summary: AppointmentSummary = {
                    confirmada: 0,
                    en_espera: 0,
                    en_consulta: 0,
                    finalizada: 0,
                    cancelada: 0,
                };

                appointments?.forEach((apt) => {
                    if (apt.status in summary) {
                        summary[apt.status as keyof AppointmentSummary]++;
                    }
                });

                setData(summary);
            } catch {
                setData({ confirmada: 0, en_espera: 0, en_consulta: 0, finalizada: 0, cancelada: 0 });
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    const total = data
        ? data.confirmada + data.en_espera + data.en_consulta + data.finalizada + data.cancelada
        : 0;

    return (
        <Link href="/agenda">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-2">
                    <CardDescription className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Citas del Día
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {total === 0 ? (
                        <EmptyState message="Sin citas programadas para hoy" icon={Clock} />
                    ) : (
                        <>
                            <p className="text-3xl font-bold tracking-tight mb-3">{total}</p>
                            <div className="grid grid-cols-5 gap-1">
                                {[
                                    { label: 'Confirmadas', value: data?.confirmada, color: 'text-vetblue-600' },
                                    { label: 'En espera', value: data?.en_espera, color: 'text-vetorange-600' },
                                    { label: 'En consulta', value: data?.en_consulta, color: 'text-vetgreen-600' },
                                    { label: 'Finalizadas', value: data?.finalizada, color: 'text-emerald-600' },
                                    { label: 'Canceladas', value: data?.cancelada, color: 'text-vetred-600' },
                                ].map((item) => (
                                    <div key={item.label} className="text-center">
                                        <p className={cn('text-lg font-bold', item.color)}>{item.value || 0}</p>
                                        <p className="text-[10px] text-muted-foreground leading-tight">{item.label}</p>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}

// ── Team Activity Widget ─────────────────────────────────
function TeamActivityWidget() {
    const [members, setMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { data: profiles } = await supabase
                    .from('profiles')
                    .select('id, full_name, role')
                    .eq('is_active', true)
                    .is('deleted_at', null);

                if (profiles) {
                    setMembers(
                        profiles.map((p) => ({
                            id: p.id,
                            name: p.full_name,
                            role: p.role,
                            status: 'disponible' as const,
                        }))
                    );
                }
            } catch {
                setMembers([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    const statusColors = {
        en_consulta: 'bg-vetgreen-500',
        disponible: 'bg-vetblue-400',
        offline: 'bg-gray-300',
    };

    const statusLabels = {
        en_consulta: 'En consulta',
        disponible: 'Disponible',
        offline: 'Desconectado',
    };

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Actividad del Equipo
                </CardDescription>
            </CardHeader>
            <CardContent>
                {members.length === 0 ? (
                    <EmptyState message="Sin miembros activos" icon={Users} />
                ) : (
                    <div className="space-y-3">
                        {members.slice(0, 6).map((member) => (
                            <div key={member.id} className="flex items-center gap-3">
                                <div className="relative">
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback className="text-xs bg-primary/10">
                                            {getInitials(member.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span
                                        className={cn(
                                            'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background',
                                            statusColors[member.status]
                                        )}
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{member.name}</p>
                                    <p className="text-xs text-muted-foreground">{statusLabels[member.status]}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Critical Alerts Widget ───────────────────────────────
function CriticalAlertsWidget() {
    const [alerts, setAlerts] = useState<CriticalAlert[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const alertsList: CriticalAlert[] = [];

                // Low stock products
                const { data: lowStock } = await supabase
                    .from('products')
                    .select('id')
                    .lte('current_stock', 0) // Will compare with minimum_stock via RPC in production
                    .is('deleted_at', null);

                if (lowStock && lowStock.length > 0) {
                    alertsList.push({
                        type: 'stock',
                        message: `${lowStock.length} producto(s) con stock bajo`,
                        link: '/inventario?filter=critico',
                        count: lowStock.length,
                    });
                }

                // Unconfirmed tomorrow appointments
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                const tomorrowStr = tomorrow.toISOString().split('T')[0];

                const { data: unconfirmed } = await supabase
                    .from('appointments')
                    .select('id')
                    .eq('status', 'pendiente')
                    .gte('scheduled_at', `${tomorrowStr}T00:00:00`)
                    .lte('scheduled_at', `${tomorrowStr}T23:59:59`)
                    .is('deleted_at', null);

                if (unconfirmed && unconfirmed.length > 0) {
                    alertsList.push({
                        type: 'cita',
                        message: `${unconfirmed.length} cita(s) sin confirmar para mañana`,
                        link: '/agenda?filter=sin_confirmar',
                        count: unconfirmed.length,
                    });
                }

                setAlerts(alertsList);
            } catch {
                setAlerts([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    const alertIcons = {
        stock: Package,
        vacuna: AlertTriangle,
        deuda: DollarSign,
        cita: Clock,
    };

    const alertColors = {
        stock: 'text-vetred-600 bg-vetred-50 dark:bg-vetred-950/30',
        vacuna: 'text-vetorange-600 bg-vetorange-50 dark:bg-vetorange-950/30',
        deuda: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/30',
        cita: 'text-vetblue-600 bg-vetblue-50 dark:bg-vetblue-950/30',
    };

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Alertas Críticas
                </CardDescription>
            </CardHeader>
            <CardContent>
                {alerts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6">
                        <CheckCircle2 className="h-8 w-8 text-vetgreen-500 mb-2" />
                        <p className="text-sm text-muted-foreground">Sin alertas críticas</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {alerts.map((alert, i) => {
                            const Icon = alertIcons[alert.type];
                            return (
                                <Link key={i} href={alert.link}>
                                    <div className={cn(
                                        'flex items-center gap-3 rounded-lg p-3 transition-all hover:opacity-80 cursor-pointer',
                                        alertColors[alert.type]
                                    )}>
                                        <Icon className="h-4 w-4 shrink-0" />
                                        <span className="text-sm font-medium flex-1">{alert.message}</span>
                                        <Badge variant="secondary" className="text-xs">{alert.count}</Badge>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Low Stock Widget ─────────────────────────────────────
function LowStockWidget() {
    const [items, setItems] = useState<LowStockItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { data } = await supabase
                    .from('products')
                    .select('name, current_stock, minimum_stock')
                    .is('deleted_at', null)
                    .order('current_stock', { ascending: true })
                    .limit(5);

                if (data) {
                    setItems(
                        data
                            .filter((p) => p.current_stock <= p.minimum_stock)
                            .map((p) => ({
                                name: p.name,
                                current: p.current_stock,
                                minimum: p.minimum_stock,
                            }))
                    );
                }
            } catch {
                setItems([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Link href="/inventario?filter=critico">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-2">
                    <CardDescription className="flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        Stock Bajo
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {items.length === 0 ? (
                        <EmptyState message="Todo el inventario tiene stock suficiente" icon={Package} />
                    ) : (
                        <div className="space-y-3">
                            {items.map((item, i) => (
                                <div key={i} className="flex items-center justify-between">
                                    <span className="text-sm truncate flex-1">{item.name}</span>
                                    <Badge variant={item.current === 0 ? 'danger' : 'warning'}>
                                        {item.current} / {item.minimum}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}

// ── Accounts Receivable Widget ───────────────────────────
function AccountsReceivableWidget() {
    const [total, setTotal] = useState(0);
    const [debtors, setDebtors] = useState<DebtorOwner[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { data } = await supabase
                    .from('owner_balance')
                    .select('owner:owners(full_name), balance')
                    .gt('balance', 0)
                    .order('balance', { ascending: false })
                    .limit(5);

                if (data) {
                    const debtorList = data.map((d: Record<string, unknown>) => ({
                        name: (d.owner as { full_name: string })?.full_name || 'Sin nombre',
                        amount: d.balance as number,
                    }));
                    setDebtors(debtorList);
                    setTotal(debtorList.reduce((sum, d) => sum + d.amount, 0));
                }
            } catch {
                setDebtors([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Link href="/facturacion?vista=cxc">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-2">
                    <CardDescription className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Cuentas por Cobrar
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {total === 0 ? (
                        <EmptyState message="Sin saldos pendientes" icon={DollarSign} />
                    ) : (
                        <>
                            <p className="text-2xl font-bold text-vetred-600 mb-3">{formatCurrency(total)}</p>
                            <div className="space-y-2">
                                {debtors.map((d, i) => (
                                    <div key={i} className="flex items-center justify-between text-sm">
                                        <span className="truncate flex-1 text-muted-foreground">{d.name}</span>
                                        <span className="font-medium">{formatCurrency(d.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}

// ── Weekly Revenue Chart Widget ──────────────────────────
function WeeklyRevenueChart() {
    const [chartData, setChartData] = useState<ChartDay[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const days: ChartDay[] = [];

                for (let i = 6; i >= 0; i--) {
                    const date = new Date();
                    date.setDate(date.getDate() - i);
                    const dateStr = date.toISOString().split('T')[0];
                    const dayName = date.toLocaleDateString('es-MX', { weekday: 'short' });

                    const { data: payments } = await supabase
                        .from('payments')
                        .select('amount')
                        .gte('created_at', `${dateStr}T00:00:00`)
                        .lte('created_at', `${dateStr}T23:59:59`);

                    days.push({
                        day: dayName.charAt(0).toUpperCase() + dayName.slice(1),
                        revenue: payments?.reduce((sum, p) => sum + p.amount, 0) || 0,
                    });
                }

                setChartData(days);
            } catch {
                setChartData([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    return (
        <Link href="/reportes?periodo=semanal">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-2">
                    <CardDescription className="flex items-center gap-2">
                        <Activity className="h-4 w-4" />
                        Ingresos Semanales
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {chartData.length === 0 ? (
                        <EmptyState message="Sin datos de ingresos" icon={Activity} />
                    ) : (
                        <div className="h-[200px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="day" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                                    <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `$${v}`} />
                                    <RechartsTooltip
                                        contentStyle={{
                                            backgroundColor: 'hsl(var(--popover))',
                                            border: '1px solid hsl(var(--border))',
                                            borderRadius: '8px',
                                            color: 'hsl(var(--foreground))',
                                        }}
                                        formatter={(value: number) => [formatCurrency(value), 'Ingresos']}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="revenue"
                                        stroke="hsl(152, 68%, 40%)"
                                        strokeWidth={2}
                                        dot={{ fill: 'hsl(152, 68%, 40%)', strokeWidth: 2, r: 4 }}
                                        activeDot={{ r: 6, strokeWidth: 0 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}

// ── Doctor Consultations Widget ──────────────────────────
function DoctorConsultationsWidget() {
    const [doctors, setDoctors] = useState<DoctorConsultations[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const today = new Date().toISOString().split('T')[0];

                const { data: profiles } = await supabase
                    .from('profiles')
                    .select('id, full_name')
                    .eq('role', 'medico')
                    .eq('is_active', true)
                    .is('deleted_at', null);

                if (profiles) {
                    const doctorData: DoctorConsultations[] = [];
                    for (const p of profiles) {
                        const { count } = await supabase
                            .from('appointments')
                            .select('id', { count: 'exact', head: true })
                            .eq('doctor_id', p.id)
                            .eq('status', 'finalizada')
                            .gte('scheduled_at', `${today}T00:00:00`)
                            .lte('scheduled_at', `${today}T23:59:59`)
                            .is('deleted_at', null);

                        doctorData.push({ name: p.full_name, count: count || 0 });
                    }
                    doctorData.sort((a, b) => b.count - a.count);
                    setDoctors(doctorData);
                }
            } catch {
                setDoctors([]);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) return <WidgetSkeleton />;

    const maxCount = Math.max(...doctors.map((d) => d.count), 1);

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Consultas por Médico (Hoy)
                </CardDescription>
            </CardHeader>
            <CardContent>
                {doctors.length === 0 || doctors.every((d) => d.count === 0) ? (
                    <EmptyState message="Sin consultas finalizadas hoy" icon={Activity} />
                ) : (
                    <div className="space-y-3">
                        {doctors.map((doc) => (
                            <div key={doc.name} className="space-y-1">
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium truncate">{doc.name}</span>
                                    <span className="text-muted-foreground">{doc.count}</span>
                                </div>
                                <div className="h-2 rounded-full bg-muted overflow-hidden">
                                    <div
                                        className="h-full rounded-full gradient-primary transition-all duration-500"
                                        style={{ width: `${(doc.count / maxCount) * 100}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Main Jefe Dashboard ──────────────────────────────────
export function JefeDashboard() {
    return (
        <div className="space-y-6">
            {/* Page header */}
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Vista Ejecutiva</h1>
                <p className="text-muted-foreground">
                    Resumen completo de la operación de la clínica
                </p>
            </div>

            {/* Quick actions */}
            <QuickActions />

            {/* Widgets grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <RevenueWidget />
                <AppointmentsWidget />
                <div className="lg:col-span-2">
                    <WeeklyRevenueChart />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <TeamActivityWidget />
                <DoctorConsultationsWidget />
                <CriticalAlertsWidget />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <LowStockWidget />
                <AccountsReceivableWidget />
            </div>
        </div>
    );
}
