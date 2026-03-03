'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Building2, Upload, Save, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { createClient } from '@/lib/supabase/client';

export default function ConfiguracionPage() {
    const [tab, setTab] = useState('clinica');
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState({
        clinic_name: '',
        tax_id: '',
        address: '',
        phone: '',
        email: '',
        website: '',
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const supabase = createClient();
                const { data } = await supabase.from('clinic_config').select('*').limit(1).single();
                if (data) {
                    setConfig({
                        clinic_name: data.clinic_name || '',
                        tax_id: data.tax_id || '',
                        address: data.address || '',
                        phone: data.phone || '',
                        email: data.email || '',
                        website: data.website || '',
                    });
                }
            } catch { /* use defaults */ }
        };
        fetchData();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            const supabase = createClient();
            await supabase.from('clinic_config').upsert({ id: '1', ...config, updated_at: new Date().toISOString() });
        } catch { /* handle error */ }
        setSaving(false);
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
                <p className="text-muted-foreground">Configuración global de la clínica y catálogos</p>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="clinica"><Building2 className="h-4 w-4 mr-1" />Clínica</TabsTrigger>
                    <TabsTrigger value="servicios">Servicios</TabsTrigger>
                    <TabsTrigger value="razas">Razas</TabsTrigger>
                    <TabsTrigger value="vacunas">Vacunas</TabsTrigger>
                    <TabsTrigger value="diagnosticos">Diagnósticos</TabsTrigger>
                </TabsList>

                <TabsContent value="clinica">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Datos de la Clínica</CardTitle>
                            <CardDescription>Información que aparece en facturas, recetas y documentos PDF</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Nombre de la Clínica</Label>
                                    <Input value={config.clinic_name} onChange={(e) => setConfig({ ...config, clinic_name: e.target.value })} placeholder="Clínica Veterinaria" />
                                </div>
                                <div className="space-y-2">
                                    <Label>RFC / NIT</Label>
                                    <Input value={config.tax_id} onChange={(e) => setConfig({ ...config, tax_id: e.target.value })} placeholder="RFC000000XXX" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Dirección</Label>
                                    <Input value={config.address} onChange={(e) => setConfig({ ...config, address: e.target.value })} placeholder="Calle, Número, Colonia" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Teléfono</Label>
                                    <Input value={config.phone} onChange={(e) => setConfig({ ...config, phone: e.target.value })} placeholder="+52 55 1234 5678" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Correo Electrónico</Label>
                                    <Input value={config.email} onChange={(e) => setConfig({ ...config, email: e.target.value })} placeholder="contacto@clinica.com" type="email" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Sitio Web</Label>
                                    <Input value={config.website} onChange={(e) => setConfig({ ...config, website: e.target.value })} placeholder="https://clinica.com" />
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <Label>Logo de la Clínica</Label>
                                <div className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors">
                                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                                    <p className="text-sm text-muted-foreground">Arrastra o haz clic para subir el logo</p>
                                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG — máx. 2MB</p>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <Button onClick={handleSave} disabled={saving} className="gradient-primary">
                                    {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                                    Guardar Cambios
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {['servicios', 'razas', 'vacunas', 'diagnosticos'].map(t => (
                    <TabsContent key={t} value={t}>
                        <Card><CardContent className="py-16 text-center">
                            <Settings className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                            <p className="text-lg font-medium text-muted-foreground capitalize">Catálogo de {t}</p>
                            <p className="text-sm text-muted-foreground mt-1">Gestión del catálogo de {t} del sistema</p>
                        </CardContent></Card>
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
}
