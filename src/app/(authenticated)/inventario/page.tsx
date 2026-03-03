'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    Package, Plus, Search, AlertTriangle, TrendingDown,
    MoreHorizontal, Edit, ArrowUpDown, Filter,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/lib/store';
import type { Product } from '@/types';
import { ProductForm } from '@/components/forms/product-form';

const CATEGORY_LABELS: Record<string, string> = {
    medicamento: '💊 Medicamento',
    vacuna: '💉 Vacuna',
    insumo: '📦 Insumo',
    equipo: '🔧 Equipo',
};

export default function InventarioPage() {
    const { profile } = useAuthStore();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [showLowStock, setShowLowStock] = useState(false);

    // Modal
    const [formOpen, setFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);

    const canSeePrices = profile?.role === 'jefe' || profile?.role === 'recepcionista';

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const supabase = createClient();
            let query = supabase
                .from('products')
                .select('*')
                .is('deleted_at', null)
                .order('name', { ascending: true });

            if (searchQuery) query = query.ilike('name', `%${searchQuery}%`);
            if (filterCategory !== 'all') query = query.eq('category', filterCategory);

            const { data } = await query;
            let result = (data as Product[]) || [];
            if (showLowStock) {
                result = result.filter((p) => p.current_stock <= p.minimum_stock);
            }
            setProducts(result);
        } catch { setProducts([]); }
        setLoading(false);
    }, [searchQuery, filterCategory, showLowStock]);

    useEffect(() => {
        const timer = setTimeout(fetchData, 300);
        return () => clearTimeout(timer);
    }, [fetchData]);

    const totalProducts = products.length;
    const lowStockCount = products.filter((p) => p.current_stock <= p.minimum_stock).length;
    const outOfStockCount = products.filter((p) => p.current_stock === 0).length;
    const totalValue = canSeePrices ? products.reduce((s, p) => s + p.current_stock * p.cost_price, 0) : 0;

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n);

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Inventario</h1>
                    <p className="text-muted-foreground">Gestión de productos, medicamentos y suministros</p>
                </div>
                {(profile?.role === 'jefe' || profile?.role === 'recepcionista') && (
                    <Button className="gradient-primary" onClick={() => { setEditingProduct(null); setFormOpen(true); }}>
                        <Plus className="h-4 w-4 mr-2" />Nuevo Producto
                    </Button>
                )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold">{totalProducts}</p>
                    <p className="text-xs text-muted-foreground">Total Productos</p>
                </CardContent></Card>
                <Card className={cn(lowStockCount > 0 && 'ring-1 ring-vetorange-300 dark:ring-vetorange-700')}>
                    <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold text-vetorange-600">{lowStockCount}</p>
                        <p className="text-xs text-muted-foreground">Stock Bajo</p>
                    </CardContent>
                </Card>
                <Card className={cn(outOfStockCount > 0 && 'ring-1 ring-vetred-300 dark:ring-vetred-700')}>
                    <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold text-vetred-600">{outOfStockCount}</p>
                        <p className="text-xs text-muted-foreground">Agotados</p>
                    </CardContent>
                </Card>
                {canSeePrices && (
                    <Card><CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold text-vetgreen-600">{formatCurrency(totalValue)}</p>
                        <p className="text-xs text-muted-foreground">Valor Total</p>
                    </CardContent></Card>
                )}
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Buscar producto..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
                </div>
                <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <option value="all">Todas las categorías</option>
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                    ))}
                </select>
                <Button
                    variant={showLowStock ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setShowLowStock(!showLowStock)}
                    className={cn(showLowStock && 'bg-vetorange-600 hover:bg-vetorange-700')}
                >
                    <AlertTriangle className="h-4 w-4 mr-1.5" />
                    Stock Crítico
                    {lowStockCount > 0 && (
                        <Badge variant="secondary" className="ml-1.5 h-5 text-[10px]">{lowStockCount}</Badge>
                    )}
                </Button>
            </div>

            {/* Product table */}
            {loading ? (
                <Card><CardContent className="p-4"><div className="animate-pulse space-y-3">{[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-muted rounded" />)}</div></CardContent></Card>
            ) : products.length === 0 ? (
                <Card>
                    <CardContent className="py-16 text-center">
                        <Package className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                        <p className="text-lg font-medium text-muted-foreground">Sin productos{showLowStock ? ' con stock bajo' : ''}</p>
                        <Button className="mt-4 gradient-primary" onClick={() => { setEditingProduct(null); setFormOpen(true); }}>
                            <Plus className="h-4 w-4 mr-2" />Nuevo Producto
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardContent className="p-0">
                        {/* Mobile View (Cards) */}
                        <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
                            {products.map((product) => {
                                const isLow = product.current_stock <= product.minimum_stock;
                                const isOut = product.current_stock === 0;
                                const margin = product.sale_price > 0 && product.cost_price > 0
                                    ? (((product.sale_price - product.cost_price) / product.sale_price) * 100).toFixed(0)
                                    : null;

                                return (
                                    <div key={product.id} className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-sm relative pr-10">
                                        <div className="absolute right-2 top-2">
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() => { setEditingProduct(product); setFormOpen(true); }}
                                            >
                                                <Edit className="h-4 w-4 text-muted-foreground" />
                                            </Button>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-semibold text-base">{product.name}</span>
                                                {isOut && <Badge variant="danger" className="text-[10px] h-5">Agotado</Badge>}
                                                {isLow && !isOut && <Badge variant="warning" className="text-[10px] h-5">Bajo</Badge>}
                                            </div>
                                            <p className="text-xs text-muted-foreground">{CATEGORY_LABELS[product.category] || product.category}</p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 text-sm mt-2">
                                            <div className="flex flex-col">
                                                <span className="text-muted-foreground text-xs mb-1">Stock Actual</span>
                                                <span className={cn('font-semibold', isOut ? 'text-vetred-600' : isLow ? 'text-vetorange-600' : '')}>
                                                    {product.current_stock} {product.unit_of_measure}
                                                </span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-muted-foreground text-xs mb-1">Stock Mín.</span>
                                                <span>{product.minimum_stock}</span>
                                            </div>

                                            {canSeePrices && (
                                                <>
                                                    <div className="flex flex-col">
                                                        <span className="text-muted-foreground text-xs mb-1">Precio Compra</span>
                                                        <span>{formatCurrency(product.cost_price)}</span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-muted-foreground text-xs mb-1">Precio Venta</span>
                                                        <span className="font-medium text-vetgreen-600">{formatCurrency(product.sale_price)}</span>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Desktop View (Table) */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b bg-muted/30">
                                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Producto</th>
                                        <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Categoría</th>
                                        <th className="text-center text-xs font-medium text-muted-foreground px-4 py-3">Stock</th>
                                        <th className="text-center text-xs font-medium text-muted-foreground px-4 py-3">Mín.</th>
                                        {canSeePrices && (
                                            <>
                                                <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">Costo</th>
                                                <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">Venta</th>
                                                <th className="text-right text-xs font-medium text-muted-foreground px-4 py-3">Margen</th>
                                            </>
                                        )}
                                        <th className="w-12"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((product) => {
                                        const isLow = product.current_stock <= product.minimum_stock;
                                        const isOut = product.current_stock === 0;
                                        const margin = product.sale_price > 0 && product.cost_price > 0
                                            ? (((product.sale_price - product.cost_price) / product.sale_price) * 100).toFixed(0)
                                            : null;

                                        return (
                                            <tr key={product.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors group">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-medium text-sm">{product.name}</span>
                                                        {isOut && <Badge variant="danger" className="text-[10px] h-5">Agotado</Badge>}
                                                        {isLow && !isOut && <Badge variant="warning" className="text-[10px] h-5">Bajo</Badge>}
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">{product.unit_of_measure}</p>
                                                </td>
                                                <td className="px-4 py-3 text-sm">{CATEGORY_LABELS[product.category] || product.category}</td>
                                                <td className={cn('px-4 py-3 text-center text-sm font-semibold', isOut ? 'text-vetred-600' : isLow ? 'text-vetorange-600' : '')}>
                                                    {product.current_stock}
                                                </td>
                                                <td className="px-4 py-3 text-center text-sm text-muted-foreground">{product.minimum_stock}</td>
                                                {canSeePrices && (
                                                    <>
                                                        <td className="px-4 py-3 text-right text-sm">{formatCurrency(product.cost_price)}</td>
                                                        <td className="px-4 py-3 text-right text-sm font-medium">{formatCurrency(product.sale_price)}</td>
                                                        <td className="px-4 py-3 text-right text-sm">
                                                            {margin && <span className="text-vetgreen-600">{margin}%</span>}
                                                        </td>
                                                    </>
                                                )}
                                                <td className="px-4 py-3">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        onClick={() => { setEditingProduct(product); setFormOpen(true); }}
                                                        className="opacity-0 group-hover:opacity-100"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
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

            <ProductForm
                open={formOpen}
                onOpenChange={setFormOpen}
                product={editingProduct}
                onSuccess={() => fetchData()}
            />
        </div>
    );
}
