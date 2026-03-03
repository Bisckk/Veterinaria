'use client';

import React, { useState, useEffect } from 'react';
import { Shield, Search, Filter, ChevronDown, ChevronRight, Eye, Clock, User, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn, formatDateTime } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import type { AuditLogEntry, AuditAction } from '@/types';

const actionColors: Record<AuditAction, string> = {
    INSERT: 'bg-vetgreen-100 text-vetgreen-700 dark:bg-vetgreen-900/30 dark:text-vetgreen-400',
    UPDATE: 'bg-vetblue-100 text-vetblue-700 dark:bg-vetblue-900/30 dark:text-vetblue-400',
    DELETE: 'bg-vetred-100 text-vetred-700 dark:bg-vetred-900/30 dark:text-vetred-400',
    LOGIN: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    LOGOUT: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    ACCESS: 'bg-vetorange-100 text-vetorange-700 dark:bg-vetorange-900/30 dark:text-vetorange-400',
};

export default function AuditoriaPage() {
    const [logs, setLogs] = useState<AuditLogEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [tab, setTab] = useState('auditoria');

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const supabase = createClient();
                const { data } = await supabase
                    .from('audit_log')
                    .select('*, user:profiles(full_name, role)')
                    .order('created_at', { ascending: false })
                    .limit(50);
                setLogs((data as AuditLogEntry[]) || []);
            } catch { setLogs([]); }
            setLoading(false);
        };
        fetchData();
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Auditoría</h1>
                <p className="text-muted-foreground">Registro inmutable de todas las acciones del sistema</p>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="auditoria"><Shield className="h-4 w-4 mr-1" />Log de Auditoría</TabsTrigger>
                    <TabsTrigger value="accesos"><Eye className="h-4 w-4 mr-1" />Accesos a Historiales</TabsTrigger>
                </TabsList>

                <TabsContent value="auditoria">
                    {/* Filters */}
                    <div className="flex items-center gap-3 mb-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Filtrar por usuario, tabla..." className="pl-10" />
                        </div>
                        <Select>
                            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Acción" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas</SelectItem>
                                <SelectItem value="INSERT">INSERT</SelectItem>
                                <SelectItem value="UPDATE">UPDATE</SelectItem>
                                <SelectItem value="DELETE">DELETE</SelectItem>
                                <SelectItem value="LOGIN">LOGIN</SelectItem>
                                <SelectItem value="LOGOUT">LOGOUT</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Logs table */}
                    {loading ? (
                        <Card><CardContent className="p-6"><div className="animate-pulse space-y-3">{[1, 2, 3, 4, 5].map(i => <div key={i} className="h-12 bg-muted rounded" />)}</div></CardContent></Card>
                    ) : logs.length === 0 ? (
                        <Card><CardContent className="py-16 text-center">
                            <Shield className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                            <p className="text-lg font-medium text-muted-foreground">Sin registros de auditoría</p>
                        </CardContent></Card>
                    ) : (
                        <Card>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b bg-muted/50">
                                                <th className="text-left p-3 text-xs font-medium text-muted-foreground uppercase">Fecha</th>
                                                <th className="text-left p-3 text-xs font-medium text-muted-foreground uppercase">Usuario</th>
                                                <th className="text-left p-3 text-xs font-medium text-muted-foreground uppercase">Acción</th>
                                                <th className="text-left p-3 text-xs font-medium text-muted-foreground uppercase">Tabla</th>
                                                <th className="text-left p-3 text-xs font-medium text-muted-foreground uppercase">IP</th>
                                                <th className="p-3"></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {logs.map(log => (
                                                <React.Fragment key={log.id}>
                                                    <tr className="border-b hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                                                        <td className="p-3 text-sm">{formatDateTime(log.created_at)}</td>
                                                        <td className="p-3 text-sm"><span className="flex items-center gap-1"><User className="h-3 w-3" />{log.user?.full_name || log.user_id}</span></td>
                                                        <td className="p-3"><Badge className={cn('text-[10px]', actionColors[log.action])}>{log.action}</Badge></td>
                                                        <td className="p-3 text-sm font-mono text-xs">{log.table_name}</td>
                                                        <td className="p-3 text-sm text-muted-foreground">{log.ip_address || '—'}</td>
                                                        <td className="p-3">{expandedId === log.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</td>
                                                    </tr>
                                                    {expandedId === log.id && (
                                                        <tr className="border-b bg-muted/20">
                                                            <td colSpan={6} className="p-4">
                                                                <div className="grid grid-cols-2 gap-4">
                                                                    <div>
                                                                        <p className="text-xs font-semibold text-muted-foreground mb-1">Datos Anteriores</p>
                                                                        <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-x-auto max-h-[200px]">{log.old_data ? JSON.stringify(log.old_data, null, 2) : 'N/A'}</pre>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-xs font-semibold text-muted-foreground mb-1">Datos Nuevos</p>
                                                                        <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-x-auto max-h-[200px]">{log.new_data ? JSON.stringify(log.new_data, null, 2) : 'N/A'}</pre>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="accesos">
                    <Card><CardContent className="py-16 text-center">
                        <Eye className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                        <p className="text-lg font-medium text-muted-foreground">Accesos a Historias Clínicas</p>
                        <p className="text-sm text-muted-foreground mt-1">Registro de médicos que acceden a historiales de otros colegas</p>
                    </CardContent></Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
