'use client';

import React, { useState, useEffect } from 'react';
import { Users, Plus, Search, Shield, UserCheck, UserX, Key, MoreHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn, getInitials, formatDate } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { ROLE_LABELS, ROLE_COLORS } from '@/types';
import type { Profile } from '@/types';

export default function UsuariosPage() {
    const [users, setUsers] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const supabase = createClient();
                let query = supabase
                    .from('profiles')
                    .select('*')
                    .is('deleted_at', null)
                    .order('created_at', { ascending: false });

                if (searchQuery) {
                    query = query.ilike('full_name', `%${searchQuery}%`);
                }

                const { data } = await query;
                setUsers((data as Profile[]) || []);
            } catch { setUsers([]); }
            setLoading(false);
        };

        const timer = setTimeout(fetchData, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Usuarios</h1>
                    <p className="text-muted-foreground">Gestión de cuentas y permisos del sistema</p>
                </div>
                <Button className="gradient-primary">
                    <Plus className="h-4 w-4 mr-2" />
                    Nuevo Usuario
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold">{users.length}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                </CardContent></Card>
                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-vetgreen-600">{users.filter(u => u.is_active).length}</p>
                    <p className="text-xs text-muted-foreground">Activos</p>
                </CardContent></Card>
                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-vetblue-600">{users.filter(u => u.role === 'medico').length}</p>
                    <p className="text-xs text-muted-foreground">Médicos</p>
                </CardContent></Card>
                <Card><CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-vetred-600">{users.filter(u => !u.is_active).length}</p>
                    <p className="text-xs text-muted-foreground">Inactivos</p>
                </CardContent></Card>
            </div>

            {/* Search */}
            <div className="relative w-full max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar usuario..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
            </div>

            {/* User list */}
            {loading ? (
                <div className="space-y-3">{[1, 2, 3].map(i => <Card key={i}><CardContent className="p-4"><div className="animate-pulse h-16 bg-muted rounded" /></CardContent></Card>)}</div>
            ) : users.length === 0 ? (
                <Card><CardContent className="py-16 text-center">
                    <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                    <p className="text-lg font-medium text-muted-foreground">Sin usuarios registrados</p>
                </CardContent></Card>
            ) : (
                <div className="space-y-2">
                    {users.map(user => (
                        <Card key={user.id} className="hover:shadow-md transition-all">
                            <CardContent className="p-4">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <Avatar className="h-12 w-12">
                                            <AvatarImage src={user.avatar_url || undefined} />
                                            <AvatarFallback className="bg-primary/10 text-primary">{getInitials(user.full_name)}</AvatarFallback>
                                        </Avatar>
                                        <span className={cn(
                                            'absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background',
                                            user.is_active ? 'bg-vetgreen-500' : 'bg-gray-300'
                                        )} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-semibold">{user.full_name}</h3>
                                            <Badge className={cn('text-[10px]', ROLE_COLORS[user.role])}>{ROLE_LABELS[user.role]}</Badge>
                                            {!user.is_active && <Badge variant="secondary" className="text-[10px]">Inactivo</Badge>}
                                        </div>
                                        <p className="text-sm text-muted-foreground">{user.email}</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">Creado: {formatDate(user.created_at)}</p>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon-sm"><MoreHorizontal className="h-4 w-4" /></Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem><UserCheck className="h-4 w-4 mr-2" />Editar</DropdownMenuItem>
                                            <DropdownMenuItem><Key className="h-4 w-4 mr-2" />Restablecer Contraseña</DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem className="text-vetred-600">
                                                <UserX className="h-4 w-4 mr-2" />{user.is_active ? 'Desactivar' : 'Reactivar'}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
