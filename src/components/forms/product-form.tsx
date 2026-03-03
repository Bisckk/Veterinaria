'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDialog } from '@/components/forms/form-dialog';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Product } from '@/types';

interface ProductFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product?: Product | null;
    onSuccess?: (product: Product) => void;
}

interface ProductDraft {
    name: string;
    category: 'medicamento' | 'vacuna' | 'insumo' | 'equipo';
    unit_of_measure: string;
    minimum_stock: number;
    current_stock: number;
    cost_price: number;
    sale_price: number;
    is_active: boolean;
}

const EMPTY: ProductDraft = {
    name: '',
    category: 'insumo',
    unit_of_measure: 'unidad',
    minimum_stock: 5,
    current_stock: 0,
    cost_price: 0,
    sale_price: 0,
    is_active: true,
};

const CATEGORIES = [
    { value: 'medicamento', label: '💊 Medicamento' },
    { value: 'vacuna', label: '💉 Vacuna' },
    { value: 'insumo', label: '📦 Insumo' },
    { value: 'equipo', label: '🔧 Equipo' },
];

const UNITS = ['unidad', 'ml', 'mg', 'g', 'kg', 'litro', 'dosis', 'frasco', 'caja', 'rollo'];

export function ProductForm({ open, onOpenChange, product, onSuccess }: ProductFormProps) {
    const isEdit = !!product;
    const [form, setForm] = useState<ProductDraft>(EMPTY);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (product) {
            setForm({
                name: product.name,
                category: product.category,
                unit_of_measure: product.unit_of_measure,
                minimum_stock: product.minimum_stock,
                current_stock: product.current_stock,
                cost_price: product.cost_price,
                sale_price: product.sale_price,
                is_active: product.is_active,
            });
        } else {
            setForm(EMPTY);
        }
    }, [product, open]);

    const handleSubmit = async () => {
        if (!form.name.trim()) { toast.error('El nombre es obligatorio'); return; }
        if (form.sale_price <= 0) { toast.error('El precio de venta debe ser mayor a 0'); return; }

        setSubmitting(true);
        try {
            const supabase = createClient();
            const payload = {
                name: form.name.trim(),
                category: form.category,
                unit_of_measure: form.unit_of_measure,
                minimum_stock: form.minimum_stock,
                current_stock: form.current_stock,
                cost_price: form.cost_price,
                sale_price: form.sale_price,
                is_active: form.is_active,
            };

            if (isEdit && product) {
                const { data, error } = await supabase
                    .from('products')
                    .update(payload)
                    .eq('id', product.id)
                    .select()
                    .single();
                if (error) throw error;
                toast.success('Producto actualizado');
                onSuccess?.(data as Product);
            } else {
                const { data, error } = await supabase
                    .from('products')
                    .insert(payload)
                    .select()
                    .single();
                if (error) throw error;
                toast.success('Producto creado exitosamente');
                onSuccess?.(data as Product);
            }
            onOpenChange(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Error desconocido';
            toast.error(`Error: ${message}`);
        }
        setSubmitting(false);
    };

    const margin = form.sale_price > 0 && form.cost_price > 0
        ? (((form.sale_price - form.cost_price) / form.sale_price) * 100).toFixed(1)
        : null;

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Editar Producto' : 'Nuevo Producto'}
            description={isEdit ? 'Modifica los datos del producto.' : 'Añade un nuevo producto al inventario.'}
            onSubmit={handleSubmit}
            submitLabel={isEdit ? 'Actualizar' : 'Crear Producto'}
            isSubmitting={submitting}
            maxWidth="max-w-2xl"
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="prod-name">Nombre *</Label>
                    <Input
                        id="prod-name"
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Amoxicilina 500mg, Vacuna Rabia..."
                        autoFocus
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="prod-cat">Categoría</Label>
                    <select
                        id="prod-cat"
                        value={form.category}
                        onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as ProductDraft['category'] }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        {CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                    </select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="prod-unit">Unidad de medida</Label>
                    <select
                        id="prod-unit"
                        value={form.unit_of_measure}
                        onChange={(e) => setForm((p) => ({ ...p, unit_of_measure: e.target.value }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        {UNITS.map((u) => (
                            <option key={u} value={u}>{u}</option>
                        ))}
                    </select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="prod-stock">Stock actual</Label>
                    <Input
                        id="prod-stock"
                        type="number"
                        min="0"
                        value={form.current_stock}
                        onChange={(e) => setForm((p) => ({ ...p, current_stock: +e.target.value }))}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="prod-min">Stock mínimo</Label>
                    <Input
                        id="prod-min"
                        type="number"
                        min="0"
                        value={form.minimum_stock}
                        onChange={(e) => setForm((p) => ({ ...p, minimum_stock: +e.target.value }))}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="prod-cost">Precio de costo ($)</Label>
                    <Input
                        id="prod-cost"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.cost_price}
                        onChange={(e) => setForm((p) => ({ ...p, cost_price: +e.target.value }))}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="prod-sale">Precio de venta ($) *</Label>
                    <Input
                        id="prod-sale"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.sale_price}
                        onChange={(e) => setForm((p) => ({ ...p, sale_price: +e.target.value }))}
                    />
                    {margin && (
                        <p className="text-xs text-vetgreen-600">
                            Margen: {margin}%
                        </p>
                    )}
                </div>
            </div>
        </FormDialog>
    );
}
