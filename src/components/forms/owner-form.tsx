'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDialog } from '@/components/forms/form-dialog';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Owner } from '@/types';

interface OwnerFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    owner?: Owner | null;
    onSuccess?: (owner: Owner) => void;
}

const EMPTY: Omit<Owner, 'id' | 'created_at' | 'updated_at' | 'deleted_at'> = {
    full_name: '',
    primary_phone: '',
    secondary_phone: null,
    email: null,
    address: null,
    billing_info: null,
    photo_url: null,
};

export function OwnerForm({ open, onOpenChange, owner, onSuccess }: OwnerFormProps) {
    const isEdit = !!owner;
    const [form, setForm] = useState(EMPTY);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (owner) {
            setForm({
                full_name: owner.full_name,
                primary_phone: owner.primary_phone,
                secondary_phone: owner.secondary_phone,
                email: owner.email,
                address: owner.address,
                billing_info: owner.billing_info,
                photo_url: owner.photo_url,
            });
        } else {
            setForm(EMPTY);
        }
    }, [owner, open]);

    const handleSubmit = async () => {
        if (!form.full_name.trim()) {
            toast.error('El nombre es obligatorio');
            return;
        }
        if (!form.primary_phone.trim()) {
            toast.error('El teléfono principal es obligatorio');
            return;
        }

        setSubmitting(true);
        try {
            const supabase = createClient();

            if (isEdit && owner) {
                const { data, error } = await supabase
                    .from('owners')
                    .update({
                        full_name: form.full_name.trim(),
                        primary_phone: form.primary_phone.trim(),
                        secondary_phone: form.secondary_phone?.trim() || null,
                        email: form.email?.trim() || null,
                        address: form.address?.trim() || null,
                    })
                    .eq('id', owner.id)
                    .select()
                    .single();

                if (error) throw error;
                toast.success('Propietario actualizado');
                onSuccess?.(data as Owner);
            } else {
                const { data, error } = await supabase
                    .from('owners')
                    .insert({
                        full_name: form.full_name.trim(),
                        primary_phone: form.primary_phone.trim(),
                        secondary_phone: form.secondary_phone?.trim() || null,
                        email: form.email?.trim() || null,
                        address: form.address?.trim() || null,
                    })
                    .select()
                    .single();

                if (error) throw error;
                toast.success('Propietario creado exitosamente');
                onSuccess?.(data as Owner);
            }

            onOpenChange(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Error desconocido';
            toast.error(`Error: ${message}`);
        }
        setSubmitting(false);
    };

    const set = (key: string, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Editar Propietario' : 'Nuevo Propietario'}
            description={isEdit ? 'Modifica los datos del propietario.' : 'Registra un nuevo propietario/tutor.'}
            onSubmit={handleSubmit}
            submitLabel={isEdit ? 'Actualizar' : 'Crear Propietario'}
            isSubmitting={submitting}
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="owner-name">Nombre completo *</Label>
                    <Input
                        id="owner-name"
                        value={form.full_name}
                        onChange={(e) => set('full_name', e.target.value)}
                        placeholder="Juan Pérez González"
                        autoFocus
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="owner-phone">Teléfono principal *</Label>
                    <Input
                        id="owner-phone"
                        value={form.primary_phone}
                        onChange={(e) => set('primary_phone', e.target.value)}
                        placeholder="+57 300 123 4567"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="owner-phone2">Teléfono secundario</Label>
                    <Input
                        id="owner-phone2"
                        value={form.secondary_phone || ''}
                        onChange={(e) => set('secondary_phone', e.target.value)}
                        placeholder="+57 601 234 5678"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="owner-email">Correo electrónico</Label>
                    <Input
                        id="owner-email"
                        type="email"
                        value={form.email || ''}
                        onChange={(e) => set('email', e.target.value)}
                        placeholder="juan@email.com"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="owner-address">Dirección</Label>
                    <Input
                        id="owner-address"
                        value={form.address || ''}
                        onChange={(e) => set('address', e.target.value)}
                        placeholder="Cra 15 #45-30, Bogotá"
                    />
                </div>
            </div>
        </FormDialog>
    );
}
