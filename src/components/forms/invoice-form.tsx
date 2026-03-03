'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FormDialog } from '@/components/forms/form-dialog';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/lib/store';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import type { Invoice, Owner, Patient } from '@/types';

interface InvoiceFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    invoice?: Invoice | null;
    preselectedOwner?: Owner | null;
    preselectedPatient?: Patient | null;
    onSuccess?: (invoice: Invoice) => void;
}

interface LineItem {
    description: string;
    quantity: number;
    unit_price: number;
}

interface InvoiceDraft {
    owner_search: string;
    owner_id: string;
    patient_id: string;
    notes: string;
    items: LineItem[];
    tax_pct: number;
    discount_amount: number;
}

const EMPTY_ITEM: LineItem = { description: '', quantity: 1, unit_price: 0 };

export function InvoiceForm({ open, onOpenChange, invoice, preselectedOwner, preselectedPatient, onSuccess }: InvoiceFormProps) {
    const isEdit = !!invoice;
    const { profile } = useAuthStore();
    const [form, setForm] = useState<InvoiceDraft>({
        owner_search: '',
        owner_id: '',
        patient_id: '',
        notes: '',
        items: [{ ...EMPTY_ITEM }],
        tax_pct: 0,
        discount_amount: 0,
    });
    const [submitting, setSubmitting] = useState(false);
    const [owners, setOwners] = useState<Owner[]>([]);
    const [showOwnerResults, setShowOwnerResults] = useState(false);

    useEffect(() => {
        if (preselectedOwner) {
            setForm((prev) => ({
                ...prev,
                owner_id: preselectedOwner.id,
                owner_search: preselectedOwner.full_name,
                patient_id: preselectedPatient?.id || '',
            }));
        } else if (!isEdit) {
            setForm({
                owner_search: '',
                owner_id: '',
                patient_id: '',
                notes: '',
                items: [{ ...EMPTY_ITEM }],
                tax_pct: 0,
                discount_amount: 0,
            });
        }
    }, [preselectedOwner, preselectedPatient, open, isEdit]);

    // Owner search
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

    const subtotal = form.items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
    const tax = subtotal * (form.tax_pct / 100);
    const total = subtotal + tax - form.discount_amount;

    const addItem = () => setForm((p) => ({ ...p, items: [...p.items, { ...EMPTY_ITEM }] }));
    const removeItem = (idx: number) => setForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));
    const updateItem = (idx: number, field: keyof LineItem, value: string | number) =>
        setForm((p) => ({
            ...p,
            items: p.items.map((item, i) => i === idx ? { ...item, [field]: value } : item),
        }));

    const handleSubmit = async () => {
        if (!form.owner_id) { toast.error('Selecciona un propietario'); return; }
        if (form.items.length === 0 || !form.items.some((i) => i.description.trim())) {
            toast.error('Agrega al menos un concepto');
            return;
        }

        setSubmitting(true);
        try {
            const supabase = createClient();

            const invoiceData = {
                owner_id: form.owner_id,
                patient_id: form.patient_id || null,
                status: 'pendiente' as const,
                subtotal,
                tax_amount: tax,
                discount_amount: form.discount_amount,
                total,
                paid_amount: 0,
                notes: form.notes.trim() || null,
                created_by: profile!.id,
            };

            const { data: newInvoice, error: invoiceErr } = await supabase
                .from('invoices')
                .insert(invoiceData)
                .select()
                .single();

            if (invoiceErr) throw invoiceErr;

            // Insert line items
            const itemsPayload = form.items
                .filter((i) => i.description.trim())
                .map((i) => ({
                    invoice_id: (newInvoice as Invoice).id,
                    description: i.description.trim(),
                    quantity: i.quantity,
                    unit_price: i.unit_price,
                    total: i.quantity * i.unit_price,
                }));

            if (itemsPayload.length > 0) {
                const { error: itemsErr } = await supabase
                    .from('invoice_items')
                    .insert(itemsPayload);
                if (itemsErr) throw itemsErr;
            }

            toast.success('Factura creada exitosamente');
            onSuccess?.(newInvoice as Invoice);
            onOpenChange(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Error desconocido';
            toast.error(`Error: ${message}`);
        }
        setSubmitting(false);
    };

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n);

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Editar Factura' : 'Nueva Factura'}
            description="Crea una factura con líneas de detalle."
            onSubmit={handleSubmit}
            submitLabel={isEdit ? 'Actualizar' : 'Crear Factura'}
            isSubmitting={submitting}
            maxWidth="max-w-3xl"
        >
            {/* Owner */}
            <div className="space-y-2 relative">
                <Label>Propietario *</Label>
                <Input
                    value={form.owner_search}
                    onChange={(e) => setForm((p) => ({ ...p, owner_search: e.target.value, owner_id: '' }))}
                    placeholder="Buscar propietario..."
                    autoFocus
                />
                {form.owner_id && (
                    <p className="text-xs text-vetgreen-600">✓ Propietario seleccionado</p>
                )}
                {showOwnerResults && owners.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-md border bg-popover shadow-lg">
                        {owners.map((o) => (
                            <button
                                key={o.id}
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors"
                                onClick={() => {
                                    setForm((p) => ({ ...p, owner_id: o.id, owner_search: o.full_name }));
                                    setShowOwnerResults(false);
                                }}
                            >
                                <span className="font-medium">{o.full_name}</span>
                                <span className="text-muted-foreground ml-2">{o.primary_phone}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Line items */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-base font-semibold">Conceptos</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addItem}>
                        <Plus className="h-3.5 w-3.5 mr-1" /> Agregar línea
                    </Button>
                </div>

                <div className="space-y-2">
                    {/* Header */}
                    <div className="grid grid-cols-[1fr_80px_100px_32px] gap-2 text-xs text-muted-foreground font-medium px-1">
                        <span>Descripción</span>
                        <span>Cant.</span>
                        <span>Precio</span>
                        <span></span>
                    </div>

                    {form.items.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-[1fr_80px_100px_32px] gap-2 items-center">
                            <Input
                                value={item.description}
                                onChange={(e) => updateItem(idx, 'description', e.target.value)}
                                placeholder="Consulta general, Vacuna..."
                                className="h-9 text-sm"
                            />
                            <Input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updateItem(idx, 'quantity', +e.target.value)}
                                className="h-9 text-sm"
                            />
                            <Input
                                type="number"
                                min="0"
                                step="100"
                                value={item.unit_price}
                                onChange={(e) => updateItem(idx, 'unit_price', +e.target.value)}
                                className="h-9 text-sm"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => removeItem(idx)}
                                disabled={form.items.length <= 1}
                                className="text-vetred-500 hover:text-vetred-700"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Totals */}
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="inv-tax">Impuesto (%)</Label>
                    <Input
                        id="inv-tax"
                        type="number"
                        min="0"
                        max="100"
                        value={form.tax_pct}
                        onChange={(e) => setForm((p) => ({ ...p, tax_pct: +e.target.value }))}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="inv-discount">Descuento ($)</Label>
                    <Input
                        id="inv-discount"
                        type="number"
                        min="0"
                        value={form.discount_amount}
                        onChange={(e) => setForm((p) => ({ ...p, discount_amount: +e.target.value }))}
                    />
                </div>
            </div>

            <div className="rounded-lg bg-muted/50 p-4 space-y-1">
                <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                </div>
                {tax > 0 && (
                    <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Impuesto ({form.tax_pct}%)</span>
                        <span>{formatCurrency(tax)}</span>
                    </div>
                )}
                {form.discount_amount > 0 && (
                    <div className="flex justify-between text-sm text-vetred-600">
                        <span>Descuento</span>
                        <span>-{formatCurrency(form.discount_amount)}</span>
                    </div>
                )}
                <div className="flex justify-between text-base font-bold pt-2 border-t">
                    <span>Total</span>
                    <span className="text-vetgreen-600">{formatCurrency(total)}</span>
                </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
                <Label htmlFor="inv-notes">Notas</Label>
                <textarea
                    id="inv-notes"
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Notas adicionales..."
                    rows={2}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
            </div>
        </FormDialog>
    );
}
