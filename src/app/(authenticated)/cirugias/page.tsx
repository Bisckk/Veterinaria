'use client';

import React from 'react';
import { Stethoscope, Plus, Clock, AlertTriangle, CheckCircle, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/store';

export default function CirugiasPage() {
    const { profile } = useAuthStore();
    const canCreate = profile?.role === 'jefe' || profile?.role === 'medico';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Cirugías y Procedimientos</h1>
                    <p className="text-muted-foreground">Gestión de procedimientos quirúrgicos en tres fases</p>
                </div>
                {canCreate && (
                    <Button className="gradient-primary">
                        <Plus className="h-4 w-4 mr-2" />
                        Nueva Cirugía
                    </Button>
                )}
            </div>

            {/* Phase cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-vetblue-200 dark:border-vetblue-800">
                    <CardHeader className="pb-2">
                        <CardDescription className="flex items-center gap-2 text-vetblue-600">
                            <Clock className="h-4 w-4" />
                            Preoperatorio
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">0</p>
                        <p className="text-xs text-muted-foreground mt-1">Cirugías en preparación</p>
                    </CardContent>
                </Card>
                <Card className="border-vetorange-200 dark:border-vetorange-800">
                    <CardHeader className="pb-2">
                        <CardDescription className="flex items-center gap-2 text-vetorange-600">
                            <Activity className="h-4 w-4" />
                            Intraoperatorio
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">0</p>
                        <p className="text-xs text-muted-foreground mt-1">En procedimiento</p>
                    </CardContent>
                </Card>
                <Card className="border-vetgreen-200 dark:border-vetgreen-800">
                    <CardHeader className="pb-2">
                        <CardDescription className="flex items-center gap-2 text-vetgreen-600">
                            <CheckCircle className="h-4 w-4" />
                            Postoperatorio
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">0</p>
                        <p className="text-xs text-muted-foreground mt-1">En recuperación</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardContent className="py-16 text-center">
                    <Stethoscope className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                    <p className="text-lg font-medium text-muted-foreground">Sin cirugías registradas</p>
                    <p className="text-sm text-muted-foreground mt-1">Las cirugías programadas aparecerán aquí con sus tres fases de seguimiento</p>
                </CardContent>
            </Card>
        </div>
    );
}
