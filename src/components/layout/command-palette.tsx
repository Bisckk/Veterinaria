'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, PawPrint, User, CalendarDays } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { SearchResult } from '@/types';
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@/components/ui/dialog';

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const router = useRouter();

    // Listen for custom event to open
    useEffect(() => {
        const handler = () => setOpen(true);
        document.addEventListener('open-command-palette', handler);
        return () => document.removeEventListener('open-command-palette', handler);
    }, []);

    // Keyboard shortcut
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    // Search logic
    const performSearch = useCallback(async (searchQuery: string) => {
        if (!searchQuery || searchQuery.length < 2) {
            setResults([]);
            return;
        }

        setIsSearching(true);
        const supabase = createClient();
        const searchResults: SearchResult[] = [];

        try {
            // Search owners
            const { data: owners } = await supabase
                .from('owners')
                .select('id, full_name, primary_phone, email')
                .or(`full_name.ilike.%${searchQuery}%,primary_phone.ilike.%${searchQuery}%`)
                .is('deleted_at', null)
                .limit(5);

            if (owners) {
                owners.forEach((owner) => {
                    searchResults.push({
                        id: owner.id,
                        type: 'owner',
                        title: owner.full_name,
                        subtitle: owner.primary_phone || owner.email || '',
                        extra: 'Tutor',
                    });
                });
            }

            // Search patients
            const { data: patients } = await supabase
                .from('patients')
                .select('id, name, species, breed, owner:owners(full_name)')
                .or(`name.ilike.%${searchQuery}%,breed.ilike.%${searchQuery}%`)
                .is('deleted_at', null)
                .limit(5);

            if (patients) {
                patients.forEach((patient: Record<string, unknown>) => {
                    const ownerData = patient.owner as { full_name: string } | null;
                    searchResults.push({
                        id: patient.id as string,
                        type: 'patient',
                        title: patient.name as string,
                        subtitle: `${patient.species} — ${patient.breed}`,
                        extra: ownerData?.full_name || '',
                    });
                });
            }

            // Search appointments
            const { data: appointments } = await supabase
                .from('appointments')
                .select('id, scheduled_at, status, patient:patients(name), owner:owners(full_name)')
                .or(`chief_complaint.ilike.%${searchQuery}%`)
                .is('deleted_at', null)
                .limit(5);

            if (appointments) {
                appointments.forEach((apt: Record<string, unknown>) => {
                    const patientData = apt.patient as { name: string } | null;
                    searchResults.push({
                        id: apt.id as string,
                        type: 'appointment',
                        title: patientData?.name || 'Cita',
                        subtitle: new Date(apt.scheduled_at as string).toLocaleDateString('es-MX'),
                        extra: apt.status as string,
                    });
                });
            }
        } catch {
            // Search may fail if tables don't exist yet
        }

        setResults(searchResults);
        setIsSearching(false);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            performSearch(query);
        }, 300);
        return () => clearTimeout(timer);
    }, [query, performSearch]);

    const handleSelect = (result: SearchResult) => {
        setOpen(false);
        setQuery('');
        switch (result.type) {
            case 'owner':
                router.push(`/pacientes/tutores/${result.id}`);
                break;
            case 'patient':
                router.push(`/pacientes/${result.id}`);
                break;
            case 'appointment':
                router.push(`/agenda?cita=${result.id}`);
                break;
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'owner':
                return <User className="h-4 w-4 text-vetblue-500" />;
            case 'patient':
                return <PawPrint className="h-4 w-4 text-vetgreen-500" />;
            case 'appointment':
                return <CalendarDays className="h-4 w-4 text-vetorange-500" />;
            default:
                return null;
        }
    };

    const getCategoryLabel = (type: string) => {
        switch (type) {
            case 'owner':
                return 'Tutores';
            case 'patient':
                return 'Pacientes';
            case 'appointment':
                return 'Citas';
            default:
                return '';
        }
    };

    // Group results by type
    const grouped = results.reduce((acc, r) => {
        if (!acc[r.type]) acc[r.type] = [];
        acc[r.type].push(r);
        return acc;
    }, {} as Record<string, SearchResult[]>);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[540px] p-0 gap-0 overflow-hidden">
                <DialogTitle className="sr-only">Búsqueda global</DialogTitle>
                {/* Search input */}
                <div className="flex items-center border-b px-4">
                    <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar pacientes, tutores, citas..."
                        className="flex-1 h-12 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
                        autoFocus
                    />
                    {isSearching && (
                        <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    )}
                </div>

                {/* Results */}
                <div className="max-h-[400px] overflow-y-auto scrollbar-thin p-2">
                    {query.length < 2 ? (
                        <div className="py-12 text-center text-sm text-muted-foreground">
                            <Search className="h-10 w-10 mx-auto mb-3 opacity-20" />
                            <p>Escribe al menos 2 caracteres para buscar</p>
                        </div>
                    ) : results.length === 0 && !isSearching ? (
                        <div className="py-12 text-center text-sm text-muted-foreground">
                            <p>No se encontraron resultados para &quot;{query}&quot;</p>
                        </div>
                    ) : (
                        Object.entries(grouped).map(([type, items]) => (
                            <div key={type} className="mb-2">
                                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    {getCategoryLabel(type)}
                                </div>
                                {items.map((result) => (
                                    <button
                                        key={result.id}
                                        onClick={() => handleSelect(result)}
                                        className="flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-left hover:bg-accent transition-colors"
                                    >
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                                            {getIcon(result.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{result.title}</p>
                                            <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                                        </div>
                                        {result.extra && (
                                            <span className="text-xs text-muted-foreground">{result.extra}</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
