'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    CalendarDays, Plus, ChevronLeft, ChevronRight, Clock,
    PawPrint, Stethoscope, User, MoreHorizontal, Edit,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn, formatTime } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/lib/store';
import { APPOINTMENT_STATUS_LABELS, APPOINTMENT_STATUS_COLORS } from '@/types';
import type { Appointment, AppointmentStatus, Profile } from '@/types';
import { AppointmentForm } from '@/components/forms/appointment-form';
import { AppointmentStatusTransition } from '@/components/forms/appointment-status';

const DAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function formatDateHeader(d: Date): string {
    return `${DAYS_ES[d.getDay()]} ${d.getDate()} de ${MONTHS_ES[d.getMonth()]} de ${d.getFullYear()}`;
}

function toDateStr(d: Date): string {
    return d.toISOString().split('T')[0];
}

function getStartOfWeek(d: Date): Date {
    const base = new Date(d);
    const day = base.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    base.setDate(base.getDate() + diff);
    base.setHours(0, 0, 0, 0);
    return base;
}

function getEndOfWeek(d: Date): Date {
    const start = getStartOfWeek(d);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
}

export default function AgendaPage() {
    const { profile } = useAuthStore();
    const isMedico = profile?.role === 'medico';
    const [currentDate, setCurrentDate] = useState(new Date());
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [doctors, setDoctors] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDoctor, setSelectedDoctor] = useState<string>('all');
    const [viewMode, setViewMode] = useState<'dia' | 'semana'>('dia');

    // Modal state
    const [formOpen, setFormOpen] = useState(false);
    const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const supabase = createClient();
            const dayStart = new Date(currentDate);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(currentDate);
            dayEnd.setHours(23, 59, 59, 999);
            const rangeStart = viewMode === 'semana' ? getStartOfWeek(currentDate) : dayStart;
            const rangeEnd = viewMode === 'semana' ? getEndOfWeek(currentDate) : dayEnd;

            // Fetch appointments for the day
            let query = supabase
                .from('appointments')
                .select(`
                    *,
                    patient:patients(id, name, species, breed, owner_id, owner:owners(id, full_name, primary_phone)),
                    doctor:profiles!appointments_doctor_id_fkey(id, full_name, avatar_url, role)
                `)
                .gte('scheduled_at', rangeStart.toISOString())
                .lte('scheduled_at', rangeEnd.toISOString())
                .is('deleted_at', null)
                .order('scheduled_at', { ascending: true });

            if (isMedico && profile) {
                query = query.eq('doctor_id', profile.id);
            } else if (selectedDoctor !== 'all') {
                query = query.eq('doctor_id', selectedDoctor);
            }

            const { data } = await query;
            setAppointments((data as unknown as Appointment[]) || []);

            // Fetch doctors
            const { data: docData } = await supabase
                .from('profiles')
                .select('*')
                .in('role', ['medico', 'jefe'])
                .eq('is_active', true)
                .is('deleted_at', null);
            setDoctors((docData as Profile[]) || []);
        } catch { /* empty */ }
        setLoading(false);
    }, [currentDate, selectedDoctor, viewMode, isMedico, profile]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (isMedico && profile) {
            setSelectedDoctor(profile.id);
        }
    }, [isMedico, profile]);

    const goDay = (offset: number) => {
        const d = new Date(currentDate);
        d.setDate(d.getDate() + offset);
        setCurrentDate(d);
    };

    const goToday = () => setCurrentDate(new Date());

    const handleNewAppointment = () => {
        setEditingAppt(null);
        setFormOpen(true);
    };

    const handleEditAppointment = (appt: Appointment) => {
        setEditingAppt(appt);
        setFormOpen(true);
    };

    const handleStatusChange = (apptId: string, newStatus: AppointmentStatus) => {
        setAppointments((prev) =>
            prev.map((a) => a.id === apptId ? { ...a, status: newStatus } : a)
        );
    };

    const isToday = toDateStr(currentDate) === toDateStr(new Date());

    // Group appointments by time slots
    const timeSlots: { time: string; appointments: Appointment[] }[] = [];
    const seenTimes = new Set<string>();
    for (const appt of appointments) {
        const time = formatTime(appt.scheduled_at);
        if (!seenTimes.has(time)) {
            seenTimes.add(time);
            timeSlots.push({ time, appointments: [appt] });
        } else {
            timeSlots.find((s) => s.time === time)?.appointments.push(appt);
        }
    }

    const weekStart = getStartOfWeek(currentDate);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
        const day = new Date(weekStart);
        day.setDate(weekStart.getDate() + i);
        return day;
    });

    const renderAppointmentCard = (appt: Appointment) => {
        const patientData = appt.patient as unknown as { name: string; species: string; breed: string; owner?: { full_name: string; primary_phone: string } } | null;
        const doctorData = appt.doctor as unknown as { full_name: string } | null;

        return (
            <Card key={appt.id} className="hover:shadow-md transition-all group">
                <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                        <div className={cn(
                            'flex h-10 w-10 items-center justify-center rounded-lg shrink-0 text-lg',
                            patientData?.species === 'perro' ? 'bg-vetblue-100 dark:bg-vetblue-900/30' :
                                patientData?.species === 'gato' ? 'bg-vetorange-100 dark:bg-vetorange-900/30' :
                                    'bg-purple-100 dark:bg-purple-900/30'
                        )}>
                            {patientData?.species === 'perro' ? '🐕' : patientData?.species === 'gato' ? '🐈' : '🐾'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold">{patientData?.name || 'Paciente'}</h3>
                                <Badge className={cn('text-[10px]', APPOINTMENT_STATUS_COLORS[appt.status])}>
                                    {APPOINTMENT_STATUS_LABELS[appt.status]}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{appt.chief_complaint}</p>
                            <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Stethoscope className="h-3 w-3" />
                                    {doctorData?.full_name || 'Sin asignar'}
                                </span>
                                <span className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {patientData?.owner?.full_name || ''}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {appt.duration_minutes} min
                                </span>
                            </div>
                            <div className="mt-2">
                                <AppointmentStatusTransition
                                    appointmentId={appt.id}
                                    currentStatus={appt.status}
                                    onStatusChange={(s) => handleStatusChange(appt.id, s)}
                                />
                            </div>
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon-sm" className="opacity-0 group-hover:opacity-100">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEditAppointment(appt)}>
                                    <Edit className="h-4 w-4 mr-2" />Editar Cita
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Agenda</h1>
                    <p className="text-muted-foreground">{formatDateHeader(currentDate)}</p>
                </div>
                <Button className="gradient-primary" onClick={handleNewAppointment}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nueva Cita
                </Button>
            </div>

            {/* Navigation */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon-sm" onClick={() => goDay(-1)}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant={isToday ? 'default' : 'outline'} size="sm" onClick={goToday}>
                        Hoy
                    </Button>
                    <Button variant="outline" size="icon-sm" onClick={() => goDay(1)}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                {/* Doctor filter */}
                {isMedico ? (
                    <div className="text-sm text-muted-foreground">
                        Médico: <span className="font-medium text-foreground">{profile?.full_name}</span>
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Médico:</span>
                        <select
                            value={selectedDoctor}
                            onChange={(e) => setSelectedDoctor(e.target.value)}
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="all">Todos</option>
                            {doctors.map((d) => (
                                <option key={d.id} value={d.id}>{d.full_name}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {(['pendiente', 'confirmada', 'en_espera', 'en_consulta', 'finalizada'] as AppointmentStatus[]).map((status) => {
                    const count = appointments.filter((a) => a.status === status).length;
                    return (
                        <Card key={status} className={cn(count > 0 && 'ring-1 ring-primary/20')}>
                            <CardContent className="p-3 text-center">
                                <p className="text-xl font-bold">{count}</p>
                                <p className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full inline-block', APPOINTMENT_STATUS_COLORS[status])}>
                                    {APPOINTMENT_STATUS_LABELS[status]}
                                </p>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'dia' | 'semana')} className="space-y-4">
                <TabsList>
                    <TabsTrigger value="dia">Vista diaria</TabsTrigger>
                    <TabsTrigger value="semana">Vista semanal</TabsTrigger>
                </TabsList>
                <TabsContent value="dia">
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => (
                                <Card key={i}><CardContent className="p-4"><div className="animate-pulse h-24 bg-muted rounded" /></CardContent></Card>
                            ))}
                        </div>
                    ) : appointments.length === 0 ? (
                        <Card>
                            <CardContent className="py-16 text-center">
                                <CalendarDays className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                                <p className="text-lg font-medium text-muted-foreground">Sin citas para este día</p>
                                <p className="text-sm text-muted-foreground mt-1">No hay citas programadas para {formatDateHeader(currentDate)}</p>
                                <Button className="mt-4 gradient-primary" onClick={handleNewAppointment}>
                                    <Plus className="h-4 w-4 mr-2" />Agendar Cita
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-4">
                            {timeSlots.map((slot) => (
                                <div key={slot.time}>
                                    <div className="flex items-center gap-2 mb-2">
                                        <Clock className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-sm font-semibold text-muted-foreground">{slot.time}</span>
                                        <div className="flex-1 h-px bg-border" />
                                    </div>
                                    <div className="space-y-2 ml-6">
                                        {slot.appointments.map((appt) => renderAppointmentCard(appt))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="semana">
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => (
                                <Card key={i}><CardContent className="p-4"><div className="animate-pulse h-24 bg-muted rounded" /></CardContent></Card>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
                            {weekDays.map((day) => {
                                const dayKey = toDateStr(day);
                                const dayAppointments = appointments.filter((a) => toDateStr(new Date(a.scheduled_at)) === dayKey);
                                return (
                                    <Card key={dayKey} className="min-h-[240px]">
                                        <CardHeader className="pb-2">
                                            <CardTitle className="text-sm">{DAYS_ES[day.getDay()]}</CardTitle>
                                            <CardDescription>{day.getDate()} de {MONTHS_ES[day.getMonth()]}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-2">
                                            {dayAppointments.length === 0 ? (
                                                <p className="text-xs text-muted-foreground">Sin citas</p>
                                            ) : (
                                                dayAppointments.map((appt) => (
                                                    <button
                                                        key={appt.id}
                                                        type="button"
                                                        onClick={() => handleEditAppointment(appt)}
                                                        className={cn(
                                                            'w-full text-left rounded-md border px-2.5 py-2 transition-colors hover:bg-muted/60',
                                                            APPOINTMENT_STATUS_COLORS[appt.status]
                                                        )}
                                                    >
                                                        <p className="text-xs font-semibold">{formatTime(appt.scheduled_at)} · {appt.patient?.name || 'Paciente'}</p>
                                                        <p className="text-[11px] opacity-90 truncate">{APPOINTMENT_STATUS_LABELS[appt.status]}</p>
                                                    </button>
                                                ))
                                            )}
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Modal */}
            <AppointmentForm
                open={formOpen}
                onOpenChange={setFormOpen}
                appointment={editingAppt}
                onSuccess={() => fetchData()}
            />
        </div>
    );
}
