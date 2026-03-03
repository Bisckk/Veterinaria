'use client';

import React, { useState, useEffect } from 'react';
import {
    ClipboardPlus,
    Search,
    Plus,
    FileText,
    Calendar,
    User,
    AlertTriangle,
    Clock,
    ChevronRight,
    Save,
    Eye,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn, formatDate, formatDateTime, calcAge, getInitials } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthStore } from '@/lib/store';
import { createClient } from '@/lib/supabase/client';
import type { MedicalRecord, Patient } from '@/types';

export default function HistorialPage() {
    const { profile } = useAuthStore();
    const [records, setRecords] = useState<MedicalRecord[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const supabase = createClient();
                let query = supabase
                    .from('medical_records')
                    .select(`
            *,
            patient:patients(id, name, species, breed, date_of_birth, photo_url),
            doctor:profiles!medical_records_created_by_fkey(full_name)
          `)
                    .is('deleted_at', null)
                    .order('created_at', { ascending: false })
                    .limit(30);

                // Medico sees only their records
                if (profile?.role === 'medico') {
                    query = query.eq('created_by', profile.id);
                }

                const { data } = await query;
                setRecords((data as MedicalRecord[]) || []);
            } catch {
                setRecords([]);
            }
            setLoading(false);
        };
        fetchData();
    }, [profile, searchQuery]);

    const canCreate = profile?.role === 'jefe' || profile?.role === 'medico';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Historia Clínica</h1>
                    <p className="text-muted-foreground">Registros SOAP y expedientes de pacientes</p>
                </div>
                {canCreate && (
                    <Button className="gradient-primary">
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo Registro
                    </Button>
                )}
            </div>

            {/* Search */}
            <div className="relative w-full max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Buscar por paciente, diagnóstico..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Records list */}
            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                        <Card key={i}>
                            <CardContent className="p-4">
                                <div className="animate-pulse flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-full bg-muted" />
                                    <div className="flex-1 space-y-2">
                                        <div className="h-4 w-1/3 bg-muted rounded" />
                                        <div className="h-3 w-1/2 bg-muted rounded" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : records.length === 0 ? (
                <Card>
                    <CardContent className="py-16 text-center">
                        <ClipboardPlus className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                        <p className="text-lg font-medium text-muted-foreground">Sin historias clínicas</p>
                        <p className="text-sm text-muted-foreground mt-1">
                            {searchQuery
                                ? `No se encontraron resultados para "${searchQuery}"`
                                : 'Las historias clínicas aparecerán aquí cuando se creen'}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {records.map((record) => (
                        <Card key={record.id} className="group cursor-pointer hover:shadow-lg transition-all">
                            <CardContent className="p-4">
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={record.patient?.photo_url || undefined} />
                                        <AvatarFallback className="bg-vetgreen-100 text-vetgreen-700">
                                            {record.patient?.name ? getInitials(record.patient.name) : '?'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-semibold truncate">{record.patient?.name}</h3>
                                            {record.is_finalized ? (
                                                <Badge variant="success" className="text-[10px]">Finalizado</Badge>
                                            ) : (
                                                <Badge variant="warning" className="text-[10px]">En progreso</Badge>
                                            )}
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {record.patient?.species} {record.patient?.breed && `• ${record.patient.breed}`}
                                            {record.patient?.date_of_birth && ` • ${calcAge(record.patient.date_of_birth)}`}
                                        </p>
                                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {formatDateTime(record.created_at)}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <User className="h-3 w-3" />
                                                Dr. {record.doctor?.full_name}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {record.is_finalized ? (
                                            <Button variant="ghost" size="icon-sm">
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                        ) : (
                                            <Button variant="ghost" size="icon-sm">
                                                <FileText className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </div>

                                {/* SOAP summary preview */}
                                {record.subjective && (
                                    <div className="mt-3 p-3 rounded-lg bg-muted/50 text-sm">
                                        <span className="font-medium text-vetgreen-600">S: </span>
                                        <span className="text-muted-foreground line-clamp-2">{record.subjective}</span>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
