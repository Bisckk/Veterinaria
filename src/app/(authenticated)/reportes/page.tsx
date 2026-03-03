'use client';

import React, { useState } from 'react';
import { BarChart3, Calendar, TrendingUp, Users, PawPrint, Pill, Activity, DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn, formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';

const sampleData = [
    { day: 'Lun', ingresos: 0, consultas: 0 },
    { day: 'Mar', ingresos: 0, consultas: 0 },
    { day: 'Mié', ingresos: 0, consultas: 0 },
    { day: 'Jue', ingresos: 0, consultas: 0 },
    { day: 'Vie', ingresos: 0, consultas: 0 },
    { day: 'Sáb', ingresos: 0, consultas: 0 },
    { day: 'Dom', ingresos: 0, consultas: 0 },
];

export default function ReportesPage() {
    const { profile } = useAuthStore();
    const [period, setPeriod] = useState('semanal');

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Reportes y Estadísticas</h1>
                    <p className="text-muted-foreground">
                        {profile?.role === 'jefe' ? 'Inteligencia financiera y operativa' :
                            profile?.role === 'medico' ? 'Tus estadísticas clínicas' :
                                profile?.role === 'recepcionista' ? 'Métricas operativas' :
                                    'Tu historial de actividades'}
                    </p>
                </div>
                <div className="flex gap-2">
                    {['diario', 'semanal', 'mensual'].map((p) => (
                        <Button key={p} variant={period === p ? 'default' : 'outline'} size="sm" onClick={() => setPeriod(p)} className="capitalize">
                            {p}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Jefe & Recepcionista see financial charts */}
            {(profile?.role === 'jefe' || profile?.role === 'recepcionista') && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-vetgreen-600" />
                                Ingresos
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={sampleData}>
                                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                        <XAxis dataKey="day" tick={{ fill: 'hsl(var(--muted-foreground))' }} className="text-xs" />
                                        <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} className="text-xs" tickFormatter={(v) => `$${v}`} />
                                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                                        <Line type="monotone" dataKey="ingresos" stroke="hsl(152, 68%, 40%)" strokeWidth={2} dot={{ r: 4 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Activity className="h-4 w-4 text-vetblue-600" />
                                Consultas por Médico
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={sampleData}>
                                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                        <XAxis dataKey="day" tick={{ fill: 'hsl(var(--muted-foreground))' }} className="text-xs" />
                                        <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} className="text-xs" />
                                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                                        <Bar dataKey="consultas" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card><CardContent className="p-4 text-center">
                    <Activity className="h-5 w-5 mx-auto mb-2 text-vetgreen-600" />
                    <p className="text-2xl font-bold">0</p>
                    <p className="text-xs text-muted-foreground">Consultas</p>
                </CardContent></Card>
                <Card><CardContent className="p-4 text-center">
                    <PawPrint className="h-5 w-5 mx-auto mb-2 text-vetblue-600" />
                    <p className="text-2xl font-bold">0</p>
                    <p className="text-xs text-muted-foreground">Pacientes Nuevos</p>
                </CardContent></Card>
                <Card><CardContent className="p-4 text-center">
                    <Pill className="h-5 w-5 mx-auto mb-2 text-vetorange-600" />
                    <p className="text-2xl font-bold">0</p>
                    <p className="text-xs text-muted-foreground">Recetas Emitidas</p>
                </CardContent></Card>
                {profile?.role === 'jefe' && (
                    <Card><CardContent className="p-4 text-center">
                        <DollarSign className="h-5 w-5 mx-auto mb-2 text-purple-600" />
                        <p className="text-2xl font-bold">{formatCurrency(0)}</p>
                        <p className="text-xs text-muted-foreground">Ingresos Totales</p>
                    </CardContent></Card>
                )}
            </div>
        </div>
    );
}
