'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    PawPrint, Search, Plus, Users, Phone, Mail, ChevronRight,
    AlertTriangle, Heart, Pill, MoreHorizontal, Edit, CalendarPlus,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn, getInitials, calcAge } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { ALERT_TYPE_LABELS, ALERT_TYPE_CLASSES } from '@/types';
import type { Patient, Owner, PatientAlert } from '@/types';
import { OwnerForm } from '@/components/forms/owner-form';
import { PatientForm } from '@/components/forms/patient-form';
import { AppointmentForm } from '@/components/forms/appointment-form';

export default function PacientesPage() {
    const [tab, setTab] = useState('pacientes');
    const [searchQuery, setSearchQuery] = useState('');
    const [patients, setPatients] = useState<Patient[]>([]);
    const [owners, setOwners] = useState<Owner[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [ownerFormOpen, setOwnerFormOpen] = useState(false);
    const [patientFormOpen, setPatientFormOpen] = useState(false);
    const [appointmentFormOpen, setAppointmentFormOpen] = useState(false);
    const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
    const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
    const [selectedOwnerForPatient, setSelectedOwnerForPatient] = useState<Owner | null>(null);
    const [selectedPatientForAppt, setSelectedPatientForAppt] = useState<Patient | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const supabase = createClient();

            if (tab === 'pacientes') {
                let query = supabase
                    .from('patients')
                    .select('*, owner:owners(id, full_name, primary_phone), alerts:patient_alerts(id, alert_type, description, is_active)')
                    .is('deleted_at', null)
                    .order('created_at', { ascending: false })
                    .limit(50);

                if (searchQuery) {
                    query = query.ilike('name', `%${searchQuery}%`);
                }

                const { data } = await query;
                setPatients((data as unknown as Patient[]) || []);
            } else {
                let query = supabase
                    .from('owners')
                    .select('*, patients:patients(id, name, species)')
                    .is('deleted_at', null)
                    .order('created_at', { ascending: false })
                    .limit(50);

                if (searchQuery) {
                    query = query.ilike('full_name', `%${searchQuery}%`);
                }

                const { data } = await query;
                setOwners((data as unknown as Owner[]) || []);
            }
        } catch { /* use empty defaults */ }
        setLoading(false);
    }, [tab, searchQuery]);

    useEffect(() => {
        const timer = setTimeout(fetchData, 300);
        return () => clearTimeout(timer);
    }, [fetchData]);

    const handleNewOwner = () => {
        setEditingOwner(null);
        setOwnerFormOpen(true);
    };

    const handleEditOwner = (owner: Owner) => {
        setEditingOwner(owner);
        setOwnerFormOpen(true);
    };

    const handleNewPatient = (owner?: Owner) => {
        setEditingPatient(null);
        setSelectedOwnerForPatient(owner || null);
        setPatientFormOpen(true);
    };

    const handleEditPatient = (patient: Patient) => {
        setEditingPatient(patient);
        setPatientFormOpen(true);
    };

    const handleNewAppointment = (patient: Patient) => {
        setSelectedPatientForAppt(patient);
        setAppointmentFormOpen(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Pacientes y Propietarios</h1>
                    <p className="text-muted-foreground">Gestión de fichas de pacientes y datos de propietarios</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handleNewOwner}>
                        <Users className="h-4 w-4 mr-2" />
                        Nuevo Propietario
                    </Button>
                    <Button className="gradient-primary" onClick={() => handleNewPatient()}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo Paciente
                    </Button>
                </div>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <TabsList>
                        <TabsTrigger value="pacientes">
                            <PawPrint className="h-4 w-4 mr-1.5" />Pacientes
                        </TabsTrigger>
                        <TabsTrigger value="propietarios">
                            <Users className="h-4 w-4 mr-1.5" />Propietarios
                        </TabsTrigger>
                    </TabsList>
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={tab === 'pacientes' ? 'Buscar paciente...' : 'Buscar propietario...'}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>

                {/* Patients Tab */}
                <TabsContent value="pacientes" className="mt-4">
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <Card key={i}><CardContent className="p-4"><div className="animate-pulse h-32 bg-muted rounded" /></CardContent></Card>
                            ))}
                        </div>
                    ) : patients.length === 0 ? (
                        <Card>
                            <CardContent className="py-16 text-center">
                                <PawPrint className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                                <p className="text-lg font-medium text-muted-foreground">Sin pacientes registrados</p>
                                <p className="text-sm text-muted-foreground mt-1">Registra el primer paciente para empezar</p>
                                <Button className="mt-4 gradient-primary" onClick={() => handleNewPatient()}>
                                    <Plus className="h-4 w-4 mr-2" />Nuevo Paciente
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {patients.map((patient) => {
                                const activeAlerts = (patient.alerts || []).filter((a: PatientAlert) => a.is_active);
                                return (
                                    <Card key={patient.id} className="hover:shadow-lg transition-all duration-200 group">
                                        <CardContent className="p-4">
                                            <div className="flex items-start gap-3">
                                                <Avatar className="h-12 w-12 shrink-0">
                                                    <AvatarImage src={patient.photo_url || undefined} />
                                                    <AvatarFallback className={cn(
                                                        'text-lg',
                                                        patient.species === 'perro' ? 'bg-vetblue-100 text-vetblue-700' :
                                                            patient.species === 'gato' ? 'bg-vetorange-100 text-vetorange-700' :
                                                                'bg-purple-100 text-purple-700'
                                                    )}>
                                                        {patient.species === 'perro' ? '🐕' : patient.species === 'gato' ? '🐈' : '🐾'}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="font-semibold truncate">{patient.name}</h3>
                                                        {patient.is_neutered && (
                                                            <span className="text-xs text-muted-foreground">♻️</span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {patient.breed} · {patient.sex === 'macho' ? '♂' : '♀'} · {calcAge(patient.date_of_birth)}
                                                    </p>
                                                    {patient.owner && (
                                                        <p className="text-xs text-muted-foreground mt-0.5">
                                                            👤 {(patient.owner as Owner).full_name}
                                                        </p>
                                                    )}
                                                </div>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon-sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleEditPatient(patient)}>
                                                            <Edit className="h-4 w-4 mr-2" />Editar Paciente
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleNewAppointment(patient)}>
                                                            <CalendarPlus className="h-4 w-4 mr-2" />Agendar Cita
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>

                                            {/* Medical alerts */}
                                            {activeAlerts.length > 0 && (
                                                <div className="mt-3 space-y-1">
                                                    {activeAlerts.map((alert: PatientAlert) => (
                                                        <div key={alert.id} className={cn('flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border', ALERT_TYPE_CLASSES[alert.alert_type])}>
                                                            {alert.alert_type === 'alergia' ? <AlertTriangle className="h-3 w-3 shrink-0" /> :
                                                                alert.alert_type === 'cronica' ? <Heart className="h-3 w-3 shrink-0" /> :
                                                                    <Pill className="h-3 w-3 shrink-0" />}
                                                            <span className="font-medium">{ALERT_TYPE_LABELS[alert.alert_type]}:</span>
                                                            <span className="truncate">{alert.description}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </TabsContent>

                {/* Owners Tab */}
                <TabsContent value="propietarios" className="mt-4">
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => <Card key={i}><CardContent className="p-4"><div className="animate-pulse h-20 bg-muted rounded" /></CardContent></Card>)}
                        </div>
                    ) : owners.length === 0 ? (
                        <Card>
                            <CardContent className="py-16 text-center">
                                <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                                <p className="text-lg font-medium text-muted-foreground">Sin propietarios registrados</p>
                                <Button className="mt-4 gradient-primary" onClick={handleNewOwner}>
                                    <Plus className="h-4 w-4 mr-2" />Nuevo Propietario
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-2">
                            {owners.map((owner) => (
                                <Card key={owner.id} className="hover:shadow-md transition-all group">
                                    <CardContent className="p-4">
                                        <div className="flex items-center gap-4">
                                            <Avatar className="h-12 w-12">
                                                <AvatarFallback className="bg-vetblue-100 text-vetblue-700">
                                                    {getInitials(owner.full_name)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold">{owner.full_name}</h3>
                                                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5">
                                                    <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{owner.primary_phone}</span>
                                                    {owner.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{owner.email}</span>}
                                                </div>
                                                {owner.patients && (owner.patients as Patient[]).length > 0 && (
                                                    <div className="flex items-center gap-1.5 mt-1.5">
                                                        <PawPrint className="h-3.5 w-3.5 text-vetgreen-500" />
                                                        {(owner.patients as Patient[]).map((p: Patient) => (
                                                            <Badge key={p.id} variant="secondary" className="text-[10px] h-5">
                                                                {p.species === 'perro' ? '🐕' : p.species === 'gato' ? '🐈' : '🐾'} {p.name}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button variant="ghost" size="icon-sm" onClick={() => handleEditOwner(owner)} className="opacity-0 group-hover:opacity-100">
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon-sm" onClick={() => handleNewPatient(owner)} className="opacity-0 group-hover:opacity-100">
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Modals */}
            <OwnerForm
                open={ownerFormOpen}
                onOpenChange={setOwnerFormOpen}
                owner={editingOwner}
                onSuccess={() => fetchData()}
            />
            <PatientForm
                open={patientFormOpen}
                onOpenChange={setPatientFormOpen}
                patient={editingPatient}
                preselectedOwner={selectedOwnerForPatient}
                onSuccess={() => fetchData()}
            />
            <AppointmentForm
                open={appointmentFormOpen}
                onOpenChange={setAppointmentFormOpen}
                preselectedPatient={selectedPatientForAppt}
                onSuccess={() => { }}
            />
        </div>
    );
}
