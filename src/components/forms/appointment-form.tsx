'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDialog } from '@/components/forms/form-dialog';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/lib/store';
import { toast } from 'sonner';
import type { Appointment, Patient, Owner, Profile } from '@/types';

interface AppointmentFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    appointment?: Appointment | null;
    preselectedPatient?: Patient | null;
    onSuccess?: (appt: Appointment) => void;
}

interface AppointmentDraft {
    patient_search: string;
    patient_id: string;
    owner_id: string;
    doctor_id: string;
    date: string;
    time: string;
    duration_minutes: number;
    chief_complaint: string;
    notes: string;
}

const getDefaultDate = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
};

const getDefaultTime = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d.toTimeString().slice(0, 5);
};

export function AppointmentForm({ open, onOpenChange, appointment, preselectedPatient, onSuccess }: AppointmentFormProps) {
    const isEdit = !!appointment;
    const { profile } = useAuthStore();
    const isMedico = profile?.role === 'medico';
    const [form, setForm] = useState<AppointmentDraft>({
        patient_search: '',
        patient_id: '',
        owner_id: '',
        doctor_id: '',
        date: getDefaultDate(),
        time: getDefaultTime(),
        duration_minutes: 30,
        chief_complaint: '',
        notes: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [doctors, setDoctors] = useState<Profile[]>([]);
    const [patients, setPatients] = useState<(Patient & { owner?: Owner })[]>([]);
    const [showPatientResults, setShowPatientResults] = useState(false);

    // Load doctors
    useEffect(() => {
        if (!open) return;
        const fetchDoctors = async () => {
            if (isMedico && profile) {
                setDoctors([profile]);
                return;
            }
            const supabase = createClient();
            const { data } = await supabase
                .from('profiles')
                .select('*')
                .in('role', ['medico', 'jefe'])
                .eq('is_active', true)
                .is('deleted_at', null);
            setDoctors((data as Profile[]) || []);
        };
        fetchDoctors();
    }, [open, isMedico, profile]);

    // Initialize form
    useEffect(() => {
        if (appointment) {
            const d = new Date(appointment.scheduled_at);
            setForm({
                patient_search: appointment.patient?.name || '',
                patient_id: appointment.patient_id,
                owner_id: appointment.owner_id,
                doctor_id: isMedico && profile ? profile.id : appointment.doctor_id,
                date: d.toISOString().split('T')[0],
                time: d.toTimeString().slice(0, 5),
                duration_minutes: appointment.duration_minutes,
                chief_complaint: appointment.chief_complaint,
                notes: appointment.notes || '',
            });
        } else if (preselectedPatient) {
            setForm((prev) => ({
                ...prev,
                patient_search: preselectedPatient.name,
                patient_id: preselectedPatient.id,
                owner_id: preselectedPatient.owner_id,
                date: getDefaultDate(),
                time: getDefaultTime(),
            }));
        } else {
            setForm({
                patient_search: '',
                patient_id: '',
                owner_id: '',
                doctor_id: isMedico && profile ? profile.id : '',
                date: getDefaultDate(),
                time: getDefaultTime(),
                duration_minutes: 30,
                chief_complaint: '',
                notes: '',
            });
        }
    }, [appointment, preselectedPatient, open, profile, isMedico]);

    // Search patients
    useEffect(() => {
        if (!form.patient_search || form.patient_search.length < 2 || form.patient_id) return;
        const timer = setTimeout(async () => {
            const supabase = createClient();
            const { data } = await supabase
                .from('patients')
                .select('id, name, species, breed, owner_id, owner:owners(id, full_name)')
                .ilike('name', `%${form.patient_search}%`)
                .is('deleted_at', null)
                .limit(5);
            setPatients((data as unknown as (Patient & { owner?: Owner })[]) || []);
            setShowPatientResults(true);
        }, 300);
        return () => clearTimeout(timer);
    }, [form.patient_search, form.patient_id]);

    const handleSubmit = async () => {
        if (!form.patient_id) { toast.error('Selecciona un paciente'); return; }
        if (!form.doctor_id) { toast.error('Selecciona un médico'); return; }
        if (!form.chief_complaint.trim()) { toast.error('El motivo de consulta es obligatorio'); return; }

        setSubmitting(true);
        try {
            const supabase = createClient();
            const scheduled_at = `${form.date}T${form.time}:00`;
            const doctorId = isMedico && profile ? profile.id : form.doctor_id;

            const payload = {
                patient_id: form.patient_id,
                owner_id: form.owner_id,
                doctor_id: doctorId,
                scheduled_at,
                duration_minutes: form.duration_minutes,
                chief_complaint: form.chief_complaint.trim(),
                notes: form.notes.trim() || null,
                created_by: profile!.id,
            };

            if (isEdit && appointment) {
                const { data, error } = await supabase
                    .from('appointments')
                    .update(payload)
                    .eq('id', appointment.id)
                    .select('*, patient:patients(*, owner:owners(*)), doctor:profiles(*)')
                    .single();
                if (error) throw error;
                toast.success('Cita actualizada');
                onSuccess?.(data as unknown as Appointment);
            } else {
                const { data, error } = await supabase
                    .from('appointments')
                    .insert({ ...payload, status: 'pendiente' })
                    .select('*, patient:patients(*, owner:owners(*)), doctor:profiles(*)')
                    .single();
                if (error) throw error;
                toast.success('Cita agendada exitosamente');
                onSuccess?.(data as unknown as Appointment);
            }
            onOpenChange(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Error desconocido';
            toast.error(`Error: ${message}`);
        }
        setSubmitting(false);
    };

    const selectPatient = (p: Patient & { owner?: Owner }) => {
        setForm((prev) => ({
            ...prev,
            patient_id: p.id,
            patient_search: p.name,
            owner_id: p.owner_id,
        }));
        setShowPatientResults(false);
    };

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Editar Cita' : 'Nueva Cita'}
            description={isEdit ? 'Modifica los datos de la cita.' : 'Agenda una nueva cita médica.'}
            onSubmit={handleSubmit}
            submitLabel={isEdit ? 'Actualizar' : 'Agendar Cita'}
            isSubmitting={submitting}
            maxWidth="max-w-2xl"
        >
            {/* Patient search */}
            <div className="space-y-2 relative">
                <Label>Paciente *</Label>
                <Input
                    value={form.patient_search}
                    onChange={(e) => setForm((p) => ({ ...p, patient_search: e.target.value, patient_id: '', owner_id: '' }))}
                    placeholder="Buscar paciente por nombre..."
                    autoFocus
                />
                {form.patient_id && (
                    <p className="text-xs text-vetgreen-600 dark:text-vetgreen-400">✓ Paciente seleccionado</p>
                )}
                {showPatientResults && patients.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-md border bg-popover shadow-lg max-h-48 overflow-auto">
                        {patients.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors"
                                onClick={() => selectPatient(p)}
                            >
                                <span className="font-medium">{p.name}</span>
                                <span className="text-muted-foreground ml-2">
                                    {p.species === 'perro' ? '🐕' : p.species === 'gato' ? '🐈' : '🐾'} {p.breed}
                                </span>
                                {p.owner && (
                                    <span className="text-muted-foreground ml-2">— {p.owner.full_name}</span>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Doctor */}
                <div className="space-y-2">
                    <Label htmlFor="appt-doctor">Médico *</Label>
                    <select
                        id="appt-doctor"
                        value={form.doctor_id}
                        onChange={(e) => setForm((p) => ({ ...p, doctor_id: e.target.value }))}
                        disabled={isMedico}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <option value="">Seleccionar médico...</option>
                        {doctors.map((d) => (
                            <option key={d.id} value={d.id}>{d.full_name}</option>
                        ))}
                    </select>
                </div>

                {/* Duration */}
                <div className="space-y-2">
                    <Label htmlFor="appt-duration">Duración</Label>
                    <select
                        id="appt-duration"
                        value={form.duration_minutes}
                        onChange={(e) => setForm((p) => ({ ...p, duration_minutes: +e.target.value }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>1 hora</option>
                        <option value={90}>1.5 horas</option>
                        <option value={120}>2 horas</option>
                    </select>
                </div>

                {/* Date */}
                <div className="space-y-2">
                    <Label htmlFor="appt-date">Fecha *</Label>
                    <Input
                        id="appt-date"
                        type="date"
                        value={form.date}
                        onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                    />
                </div>

                {/* Time */}
                <div className="space-y-2">
                    <Label htmlFor="appt-time">Hora *</Label>
                    <Input
                        id="appt-time"
                        type="time"
                        value={form.time}
                        onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                    />
                </div>
            </div>

            {/* Chief complaint */}
            <div className="space-y-2">
                <Label htmlFor="appt-complaint">Motivo de consulta *</Label>
                <textarea
                    id="appt-complaint"
                    value={form.chief_complaint}
                    onChange={(e) => setForm((p) => ({ ...p, chief_complaint: e.target.value }))}
                    placeholder="Describe el motivo de la consulta..."
                    rows={2}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
            </div>

            {/* Notes */}
            <div className="space-y-2">
                <Label htmlFor="appt-notes">Notas adicionales</Label>
                <textarea
                    id="appt-notes"
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Notas internas (no visibles al propietario)..."
                    rows={2}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
            </div>
        </FormDialog>
    );
}
