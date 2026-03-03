'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDialog } from '@/components/forms/form-dialog';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Patient, Owner } from '@/types';

interface PatientFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patient?: Patient | null;
    preselectedOwner?: Owner | null;
    onSuccess?: (patient: Patient) => void;
}

interface PatientDraft {
    owner_id: string;
    owner_search: string;
    name: string;
    species: 'perro' | 'gato' | 'otro';
    breed: string;
    date_of_birth: string;
    sex: 'macho' | 'hembra';
    coat_color: string;
    microchip_number: string;
    is_neutered: boolean;
}

const EMPTY: PatientDraft = {
    owner_id: '',
    owner_search: '',
    name: '',
    species: 'perro',
    breed: '',
    date_of_birth: '',
    sex: 'macho',
    coat_color: '',
    microchip_number: '',
    is_neutered: false,
};

export function PatientForm({ open, onOpenChange, patient, preselectedOwner, onSuccess }: PatientFormProps) {
    const isEdit = !!patient;
    const [form, setForm] = useState<PatientDraft>(EMPTY);
    const [submitting, setSubmitting] = useState(false);
    const [owners, setOwners] = useState<Owner[]>([]);
    const [showOwnerResults, setShowOwnerResults] = useState(false);

    useEffect(() => {
        if (patient) {
            setForm({
                owner_id: patient.owner_id,
                owner_search: patient.owner?.full_name || '',
                name: patient.name,
                species: patient.species,
                breed: patient.breed,
                date_of_birth: patient.date_of_birth,
                sex: patient.sex,
                coat_color: patient.coat_color || '',
                microchip_number: patient.microchip_number || '',
                is_neutered: patient.is_neutered,
            });
        } else if (preselectedOwner) {
            setForm({
                ...EMPTY,
                owner_id: preselectedOwner.id,
                owner_search: preselectedOwner.full_name,
            });
        } else {
            setForm(EMPTY);
        }
    }, [patient, preselectedOwner, open]);

    // Search owners
    useEffect(() => {
        if (!form.owner_search || form.owner_search.length < 2 || form.owner_id) return;
        const timer = setTimeout(async () => {
            const supabase = createClient();
            const { data } = await supabase
                .from('owners')
                .select('id, full_name, primary_phone')
                .ilike('full_name', `%${form.owner_search}%`)
                .is('deleted_at', null)
                .limit(5);
            setOwners((data as Owner[]) || []);
            setShowOwnerResults(true);
        }, 300);
        return () => clearTimeout(timer);
    }, [form.owner_search, form.owner_id]);

    const handleSubmit = async () => {
        if (!form.name.trim()) { toast.error('El nombre es obligatorio'); return; }
        if (!form.owner_id) { toast.error('Selecciona un propietario'); return; }
        if (!form.date_of_birth) { toast.error('La fecha de nacimiento es obligatoria'); return; }

        setSubmitting(true);
        try {
            const supabase = createClient();
            const payload = {
                owner_id: form.owner_id,
                name: form.name.trim(),
                species: form.species,
                breed: form.breed.trim(),
                date_of_birth: form.date_of_birth,
                sex: form.sex,
                coat_color: form.coat_color.trim() || null,
                microchip_number: form.microchip_number.trim() || null,
                is_neutered: form.is_neutered,
            };

            if (isEdit && patient) {
                const { data, error } = await supabase
                    .from('patients')
                    .update(payload)
                    .eq('id', patient.id)
                    .select('*, owner:owners(*)')
                    .single();
                if (error) throw error;
                toast.success('Paciente actualizado');
                onSuccess?.(data as unknown as Patient);
            } else {
                const { data, error } = await supabase
                    .from('patients')
                    .insert(payload)
                    .select('*, owner:owners(*)')
                    .single();
                if (error) throw error;
                toast.success('Paciente registrado exitosamente');
                onSuccess?.(data as unknown as Patient);
            }
            onOpenChange(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Error desconocido';
            toast.error(`Error: ${message}`);
        }
        setSubmitting(false);
    };

    const selectOwner = (o: Owner) => {
        setForm((prev) => ({ ...prev, owner_id: o.id, owner_search: o.full_name }));
        setShowOwnerResults(false);
    };

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Editar Paciente' : 'Nuevo Paciente'}
            description={isEdit ? 'Modifica los datos del paciente.' : 'Registra un nuevo paciente.'}
            onSubmit={handleSubmit}
            submitLabel={isEdit ? 'Actualizar' : 'Registrar Paciente'}
            isSubmitting={submitting}
            maxWidth="max-w-2xl"
        >
            {/* Owner search */}
            <div className="space-y-2 relative">
                <Label>Propietario *</Label>
                <Input
                    value={form.owner_search}
                    onChange={(e) => {
                        setForm((prev) => ({
                            ...prev,
                            owner_search: e.target.value,
                            owner_id: '',
                        }));
                    }}
                    placeholder="Buscar propietario por nombre..."
                    autoFocus={!preselectedOwner}
                />
                {form.owner_id && (
                    <p className="text-xs text-vetgreen-600 dark:text-vetgreen-400">
                        ✓ Propietario seleccionado
                    </p>
                )}
                {showOwnerResults && owners.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-md border bg-popover shadow-lg">
                        {owners.map((o) => (
                            <button
                                key={o.id}
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors first:rounded-t-md last:rounded-b-md"
                                onClick={() => selectOwner(o)}
                            >
                                <span className="font-medium">{o.full_name}</span>
                                <span className="text-muted-foreground ml-2">{o.primary_phone}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="patient-name">Nombre del paciente *</Label>
                    <Input
                        id="patient-name"
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Max, Luna, Firulais..."
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="patient-species">Especie *</Label>
                    <select
                        id="patient-species"
                        value={form.species}
                        onChange={(e) => setForm((p) => ({ ...p, species: e.target.value as PatientDraft['species'] }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <option value="perro">🐕 Perro</option>
                        <option value="gato">🐈 Gato</option>
                        <option value="otro">🐾 Otro</option>
                    </select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="patient-breed">Raza *</Label>
                    <Input
                        id="patient-breed"
                        value={form.breed}
                        onChange={(e) => setForm((p) => ({ ...p, breed: e.target.value }))}
                        placeholder="Labrador, Mestizo, Siamés..."
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="patient-dob">Fecha de nacimiento *</Label>
                    <Input
                        id="patient-dob"
                        type="date"
                        value={form.date_of_birth}
                        onChange={(e) => setForm((p) => ({ ...p, date_of_birth: e.target.value }))}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="patient-sex">Sexo *</Label>
                    <select
                        id="patient-sex"
                        value={form.sex}
                        onChange={(e) => setForm((p) => ({ ...p, sex: e.target.value as PatientDraft['sex'] }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <option value="macho">♂ Macho</option>
                        <option value="hembra">♀ Hembra</option>
                    </select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="patient-color">Color de pelaje</Label>
                    <Input
                        id="patient-color"
                        value={form.coat_color}
                        onChange={(e) => setForm((p) => ({ ...p, coat_color: e.target.value }))}
                        placeholder="Negro, Blanco, Atigrado..."
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="patient-chip">Número de microchip</Label>
                    <Input
                        id="patient-chip"
                        value={form.microchip_number}
                        onChange={(e) => setForm((p) => ({ ...p, microchip_number: e.target.value }))}
                        placeholder="900012345678"
                    />
                </div>
            </div>

            <div className="flex items-center gap-2">
                <input
                    type="checkbox"
                    id="patient-neutered"
                    checked={form.is_neutered}
                    onChange={(e) => setForm((p) => ({ ...p, is_neutered: e.target.checked }))}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
                <Label htmlFor="patient-neutered" className="text-sm font-normal cursor-pointer">
                    Esterilizado / Castrado
                </Label>
            </div>
        </FormDialog>
    );
}
