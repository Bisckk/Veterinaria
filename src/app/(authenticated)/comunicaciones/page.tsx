'use client';

import React, { useState } from 'react';
import { Mail, Send, Plus, FileText, Users, Search, Syringe, CalendarDays, DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';

export default function ComunicacionesPage() {
    const [tab, setTab] = useState('enviar');

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Comunicaciones</h1>
                    <p className="text-muted-foreground">Envío de correos, recordatorios y campañas</p>
                </div>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="enviar"><Send className="h-4 w-4 mr-1" />Enviar</TabsTrigger>
                    <TabsTrigger value="plantillas"><FileText className="h-4 w-4 mr-1" />Plantillas</TabsTrigger>
                    <TabsTrigger value="historial"><Mail className="h-4 w-4 mr-1" />Historial</TabsTrigger>
                </TabsList>

                <TabsContent value="enviar">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Compose form */}
                        <Card className="lg:col-span-2">
                            <CardHeader>
                                <CardTitle className="text-base">Nuevo Mensaje</CardTitle>
                                <CardDescription>Enviar correo a tutores seleccionados</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Destinatarios</Label>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input placeholder="Buscar tutores o seleccionar segmento..." className="pl-10" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Asunto</Label>
                                    <Input placeholder="Asunto del correo" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Mensaje</Label>
                                    <textarea
                                        className="flex min-h-[200px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                        placeholder="Escribe el contenido del mensaje..."
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Button variant="outline">Vista previa</Button>
                                    <Button className="gradient-primary">
                                        <Send className="h-4 w-4 mr-2" />
                                        Enviar
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Segments */}
                        <div className="space-y-3">
                            <h3 className="text-sm font-semibold text-muted-foreground">Segmentos Rápidos</h3>
                            {[
                                { icon: Syringe, label: 'Vacunas vencidas', color: 'text-vetred-600', count: 0 },
                                { icon: CalendarDays, label: 'Citas próximas (24-48h)', color: 'text-vetblue-600', count: 0 },
                                { icon: DollarSign, label: 'Saldos pendientes', color: 'text-vetorange-600', count: 0 },
                            ].map((seg) => (
                                <Card key={seg.label} className="cursor-pointer hover:shadow-md transition-all">
                                    <CardContent className="p-3 flex items-center gap-3">
                                        <seg.icon className={`h-5 w-5 ${seg.color}`} />
                                        <div className="flex-1">
                                            <p className="text-sm font-medium">{seg.label}</p>
                                        </div>
                                        <Badge variant="secondary">{seg.count}</Badge>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="plantillas">
                    <Card><CardContent className="py-16 text-center">
                        <FileText className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                        <p className="text-lg font-medium text-muted-foreground">Plantillas de Mensaje</p>
                        <p className="text-sm text-muted-foreground mt-1">Plantillas predefinidas para recordatorios, confirmaciones y campañas</p>
                    </CardContent></Card>
                </TabsContent>

                <TabsContent value="historial">
                    <Card><CardContent className="py-16 text-center">
                        <Mail className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                        <p className="text-lg font-medium text-muted-foreground">Historial de Envíos</p>
                        <p className="text-sm text-muted-foreground mt-1">Registro de todos los correos enviados</p>
                    </CardContent></Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
