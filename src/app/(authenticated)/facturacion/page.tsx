'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    Receipt, Plus, Search, DollarSign, Clock, CheckCircle,
    AlertCircle, MoreHorizontal, Eye, FileText,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn, formatDate } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import type { Invoice, InvoiceStatus } from '@/types';
import { InvoiceForm } from '@/components/forms/invoice-form';

const STATUS_LABELS: Record<InvoiceStatus, string> = {
    borrador: 'Borrador',
    pendiente: 'Pendiente',
    pagada: 'Pagada',
    parcial: 'Parcial',
    cancelada: 'Cancelada',
};

const STATUS_STYLES: Record<InvoiceStatus, string> = {
    borrador: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    pendiente: 'bg-vetorange-100 text-vetorange-700 dark:bg-vetorange-900/30 dark:text-vetorange-400',
    pagada: 'bg-vetgreen-100 text-vetgreen-700 dark:bg-vetgreen-900/30 dark:text-vetgreen-400',
    parcial: 'bg-vetblue-100 text-vetblue-700 dark:bg-vetblue-900/30 dark:text-vetblue-400',
    cancelada: 'bg-vetred-100 text-vetred-700 dark:bg-vetred-900/30 dark:text-vetred-400',
};

export default function FacturacionPage() {
    const [tab, setTab] = useState('facturas');
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    // Modal
    const [formOpen, setFormOpen] = useState(false);

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const supabase = createClient();
            let query = supabase
                .from('invoices')
                .select('*, owner:owners(id, full_name), patient:patients(id, name)')
                .is('deleted_at', null)
                .order('created_at', { ascending: false })
                .limit(50);

            if (statusFilter !== 'all') query = query.eq('status', statusFilter);

            const { data } = await query;
            setInvoices((data as unknown as Invoice[]) || []);
        } catch { setInvoices([]); }
        setLoading(false);
    }, [statusFilter]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const totalRevenue = invoices.filter(i => i.status === 'pagada').reduce((s, i) => s + i.total, 0);
    const totalPending = invoices.filter(i => i.status === 'pendiente' || i.status === 'parcial').reduce((s, i) => s + (i.total - i.paid_amount), 0);
    const invoiceCount = invoices.length;
    const paidCount = invoices.filter(i => i.status === 'pagada').length;

    const filteredInvoices = searchQuery
        ? invoices.filter(i => {
            const ownerData = i.owner as unknown as { full_name: string } | null;
            return ownerData?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
        })
        : invoices;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Facturación</h1>
                    <p className="text-muted-foreground">Gestión de facturas, pagos y cuentas por cobrar</p>
                </div>
                <Button className="gradient-primary" onClick={() => setFormOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />Nueva Factura
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card><CardContent className="p-4"><div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-vetgreen-100 dark:bg-vetgreen-900/30">
                        <DollarSign className="h-5 w-5 text-vetgreen-600" />
                    </div>
                    <div>
                        <p className="text-xl font-bold text-vetgreen-600">{formatCurrency(totalRevenue)}</p>
                        <p className="text-xs text-muted-foreground">Recaudado</p>
                    </div>
                </div></CardContent></Card>

                <Card className={cn(totalPending > 0 && 'ring-1 ring-vetorange-300')}>
                    <CardContent className="p-4"><div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-vetorange-100 dark:bg-vetorange-900/30">
                            <Clock className="h-5 w-5 text-vetorange-600" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-vetorange-600">{formatCurrency(totalPending)}</p>
                            <p className="text-xs text-muted-foreground">Pendiente</p>
                        </div>
                    </div></CardContent>
                </Card>

                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold">{invoiceCount}</p>
                    <p className="text-xs text-muted-foreground">Total Facturas</p>
                </CardContent></Card>

                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-vetgreen-600">{paidCount}</p>
                    <p className="text-xs text-muted-foreground">Pagadas</p>
                </CardContent></Card>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="facturas"><Receipt className="h-4 w-4 mr-1.5" />Facturas</TabsTrigger>
                    <TabsTrigger value="cxc"><AlertCircle className="h-4 w-4 mr-1.5" />Cuentas por Cobrar</TabsTrigger>
                </TabsList>

                <TabsContent value="facturas" className="mt-4 space-y-4">
                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Buscar por propietario..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="all">Todos los estados</option>
                            {Object.entries(STATUS_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>{v}</option>
                            ))}
                        </select>
                    </div>

                    {loading ? (
                        <Card><CardContent className="p-4"><div className="animate-pulse space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-muted rounded" />)}</div></CardContent></Card>
                    ) : filteredInvoices.length === 0 ? (
                        <Card>
                            <CardContent className="py-16 text-center">
                                <Receipt className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                                <p className="text-lg font-medium text-muted-foreground">Sin facturas</p>
                                <Button className="mt-4 gradient-primary" onClick={() => setFormOpen(true)}>
                                    <Plus className="h-4 w-4 mr-2" />Nueva Factura
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b bg-muted/30">
                                                <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Propietario</th>
                                                <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Fecha</th>
                                                <th className="text-center text-xs font-medium text-muted-foreground px-4 py-3">Estado</th>
                                                <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">Total</th>
                                                <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">Pagado</th>
                                                <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">Saldo</th>
                                                <th className="w-12"></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredInvoices.map((invoice) => {
                                                const ownerData = invoice.owner as unknown as { full_name: string } | null;
                                                const patientData = invoice.patient as unknown as { name: string } | null;
                                                const balance = invoice.total - invoice.paid_amount;

                                                return (
                                                    <tr key={invoice.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors group">
                                                        <td className="px-4 py-3">
                                                            <p className="font-medium text-sm">{ownerData?.full_name || 'Sin propietario'}</p>
                                                            {patientData && <p className="text-xs text-muted-foreground">🐾 {patientData.name}</p>}
                                                        </td>
                                                        <td className="px-4 py-3 text-sm text-muted-foreground">{formatDate(invoice.created_at)}</td>
                                                        <td className="px-4 py-3 text-center">
                                                            <Badge className={cn('text-[10px]', STATUS_STYLES[invoice.status])}>
                                                                {STATUS_LABELS[invoice.status]}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-4 py-3 text-right text-sm font-medium">{formatCurrency(invoice.total)}</td>
                                                        <td className="px-4 py-3 text-right text-sm text-vetgreen-600">{formatCurrency(invoice.paid_amount)}</td>
                                                        <td className={cn('px-4 py-3 text-right text-sm font-semibold', balance > 0 ? 'text-vetorange-600' : 'text-vetgreen-600')}>
                                                            {formatCurrency(balance)}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon-sm" className="opacity-0 group-hover:opacity-100">
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem><Eye className="h-4 w-4 mr-2" />Ver Detalle</DropdownMenuItem>
                                                                    <DropdownMenuItem><FileText className="h-4 w-4 mr-2" />Generar PDF</DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="cxc" className="mt-4">
                    <Card>
                        <CardContent className="py-16 text-center">
                            <AlertCircle className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                            <p className="text-lg font-medium text-muted-foreground">Cuentas por Cobrar</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {totalPending > 0
                                    ? `Hay ${formatCurrency(totalPending)} en cuentas pendientes de cobro`
                                    : 'No hay cuentas pendientes'
                                }
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <InvoiceForm
                open={formOpen}
                onOpenChange={setFormOpen}
                onSuccess={() => fetchData()}
            />
        </div>
    );
}
