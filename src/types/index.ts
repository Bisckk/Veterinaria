// ============================================================
// AniSanar — TypeScript Type Definitions
// All database types, enums, and shared interfaces
// ============================================================

// ── Role System ──────────────────────────────────────────────
export type UserRole = 'jefe' | 'medico' | 'recepcionista' | 'auxiliar';

export const ROLE_LABELS: Record<UserRole, string> = {
    jefe: 'Jefe',
    medico: 'Médico',
    recepcionista: 'Recepcionista',
    auxiliar: 'Auxiliar',
};

export const ROLE_COLORS: Record<UserRole, string> = {
    jefe: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    medico: 'bg-vetgreen-100 text-vetgreen-800 dark:bg-vetgreen-900/30 dark:text-vetgreen-400',
    recepcionista: 'bg-vetblue-100 text-vetblue-800 dark:bg-vetblue-900/30 dark:text-vetblue-400',
    auxiliar: 'bg-vetorange-100 text-vetorange-800 dark:bg-vetorange-900/30 dark:text-vetorange-400',
};

// ── Appointment System ───────────────────────────────────────
export type AppointmentStatus =
    | 'pendiente'
    | 'confirmada'
    | 'en_espera'
    | 'en_consulta'
    | 'finalizada'
    | 'cancelada'
    | 'no_asistio';

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
    pendiente: 'Pendiente',
    confirmada: 'Confirmada',
    en_espera: 'En espera',
    en_consulta: 'En consulta',
    finalizada: 'Finalizada',
    cancelada: 'Cancelada',
    no_asistio: 'No asistió',
};

export const APPOINTMENT_STATUS_COLORS: Record<AppointmentStatus, string> = {
    pendiente: 'status-pendiente',
    confirmada: 'status-confirmada',
    en_espera: 'status-en-espera',
    en_consulta: 'status-en-consulta',
    finalizada: 'status-finalizada',
    cancelada: 'status-cancelada',
    no_asistio: 'status-no-asistio',
};

// ── Alert Types ──────────────────────────────────────────────
export type AlertType = 'alergia' | 'cronica' | 'medicacion';

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
    alergia: 'Alergia',
    cronica: 'Condición Crónica',
    medicacion: 'Medicación Actual',
};

export const ALERT_TYPE_CLASSES: Record<AlertType, string> = {
    alergia: 'alert-alergia',
    cronica: 'alert-cronica',
    medicacion: 'alert-medicacion',
};

// ── Vaccine Status ───────────────────────────────────────────
export type VaccineStatus = 'vigente' | 'por_vencer' | 'vencida';

// ── Inventory ────────────────────────────────────────────────
export type ProductCategory = 'medicamento' | 'vacuna' | 'insumo' | 'equipo';
export type MovementType = 'entrada_compra' | 'salida_venta' | 'salida_consumo' | 'ajuste' | 'vaccine_application' | 'medication_application';

// ── Invoice ──────────────────────────────────────────────────
export type InvoiceStatus = 'borrador' | 'pendiente' | 'pagada' | 'parcial' | 'cancelada';
export type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia';

// ── Surgery ──────────────────────────────────────────────────
export type SurgeryPhase = 'preoperatorio' | 'intraoperatorio' | 'postoperatorio';
export type RiskClassification = 'bajo' | 'moderado' | 'alto' | 'critico';

// ── Audit ────────────────────────────────────────────────────
export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'ACCESS';

// ── Database Models ──────────────────────────────────────────
export interface Profile {
    id: string;
    role: UserRole;
    full_name: string;
    avatar_url: string | null;
    email: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface Owner {
    id: string;
    full_name: string;
    primary_phone: string;
    secondary_phone: string | null;
    email: string | null;
    address: string | null;
    billing_info: Record<string, unknown> | null;
    photo_url: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    patients?: Patient[];
    outstanding_balance?: number;
}

export interface Patient {
    id: string;
    owner_id: string;
    name: string;
    species: 'perro' | 'gato' | 'otro';
    breed: string;
    date_of_birth: string;
    sex: 'macho' | 'hembra';
    coat_color: string | null;
    microchip_number: string | null;
    photo_url: string | null;
    is_neutered: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    owner?: Owner;
    alerts?: PatientAlert[];
    weights?: PatientWeight[];
    vaccinations?: Vaccination[];
}

export interface PatientWeight {
    id: string;
    patient_id: string;
    weight_kg: number;
    recorded_at: string;
    recorded_by: string;
    created_at: string;
}

export interface PatientAlert {
    id: string;
    patient_id: string;
    alert_type: AlertType;
    description: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface Vaccination {
    id: string;
    patient_id: string;
    vaccine_name: string;
    manufacturer: string | null;
    batch_number: string | null;
    administered_at: string;
    next_dose_at: string | null;
    administered_by: string;
    notes: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface Appointment {
    id: string;
    patient_id: string;
    owner_id: string;
    doctor_id: string;
    auxiliar_id: string | null;
    scheduled_at: string;
    duration_minutes: number;
    status: AppointmentStatus;
    chief_complaint: string;
    notes: string | null;
    delegation_notes: string | null;
    created_by: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    patient?: Patient;
    owner?: Owner;
    doctor?: Profile;
    auxiliar?: Profile;
}

export interface MedicalRecord {
    id: string;
    patient_id: string;
    appointment_id: string | null;
    created_by: string;
    template_id: string | null;
    subjective: string;
    objective_exam: Record<string, unknown> | null;
    body_diagram: Record<string, unknown> | null;
    body_condition_score: number | null;
    assessment: string | null;
    plan: string | null;
    is_finalized: boolean;
    finalized_at: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    patient?: Patient;
    doctor?: Profile;
    vital_signs?: VitalSigns;
    diagnoses?: Diagnosis[];
    prescriptions?: Prescription[];
    attachments?: MedicalAttachment[];
}

export interface VitalSigns {
    id: string;
    record_id: string;
    weight_kg: number | null;
    temperature_c: number | null;
    heart_rate: number | null;
    respiratory_rate: number | null;
    recorded_by: string;
    created_at: string;
    updated_at: string;
}

export interface Diagnosis {
    id: string;
    record_id: string;
    icd_code: string | null;
    description: string;
    is_presumptive: boolean;
    is_differential: boolean;
    created_at: string;
}

export interface Prescription {
    id: string;
    record_id: string;
    product_id: string | null;
    medication_name: string;
    dosage: string;
    route: string;
    frequency: string;
    duration: string;
    instructions: string | null;
    created_at: string;
}

export interface LabOrder {
    id: string;
    record_id: string;
    exam_type: string;
    description: string;
    status: 'solicitado' | 'en_proceso' | 'completado';
    results: string | null;
    result_file_url: string | null;
    created_at: string;
    updated_at: string;
}

export interface MedicalAttachment {
    id: string;
    record_id: string;
    file_url: string;
    file_name: string;
    file_type: string;
    description: string | null;
    uploaded_by: string;
    created_at: string;
}

export interface RecordTemplate {
    id: string;
    name: string;
    template_type: 'general' | 'vacunacion' | 'cirugia' | 'desparasitacion' | 'seguimiento' | 'personalizada';
    subjective_template: string | null;
    objective_template: Record<string, unknown> | null;
    assessment_template: string | null;
    plan_template: string | null;
    is_global: boolean;
    created_by: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface Product {
    id: string;
    name: string;
    category: ProductCategory;
    unit_of_measure: string;
    minimum_stock: number;
    current_stock: number;
    cost_price: number;
    sale_price: number;
    supplier_id: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    supplier?: Supplier;
    batches?: InventoryBatch[];
}

export interface InventoryBatch {
    id: string;
    product_id: string;
    supplier_ref: string | null;
    purchase_date: string;
    expiry_date: string | null;
    lot_number: string | null;
    quantity_received: number;
    quantity_remaining: number;
    unit_cost: number;
    created_at: string;
    updated_at: string;
}

export interface InventoryMovement {
    id: string;
    product_id: string;
    batch_id: string | null;
    movement_type: MovementType;
    quantity: number;
    reference_id: string | null;
    reference_type: string | null;
    notes: string | null;
    created_by: string;
    created_at: string;
}

export interface Supplier {
    id: string;
    name: string;
    contact_name: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface Invoice {
    id: string;
    owner_id: string;
    patient_id: string | null;
    appointment_id: string | null;
    record_id: string | null;
    status: InvoiceStatus;
    subtotal: number;
    tax_amount: number;
    discount_amount: number;
    total: number;
    paid_amount: number;
    notes: string | null;
    pdf_url: string | null;
    created_by: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    owner?: Owner;
    patient?: Patient;
    items?: InvoiceItem[];
    payments?: Payment[];
}

export interface InvoiceItem {
    id: string;
    invoice_id: string;
    service_id: string | null;
    product_id: string | null;
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
    created_at: string;
}

export interface Payment {
    id: string;
    invoice_id: string | null;
    owner_id: string;
    amount: number;
    payment_method: PaymentMethod;
    reference_number: string | null;
    notes: string | null;
    received_by: string;
    created_at: string;
}

export interface ServiceCatalog {
    id: string;
    name: string;
    description: string | null;
    price: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface Surgery {
    id: string;
    patient_id: string;
    surgeon_id: string;
    surgery_type: string;
    scheduled_at: string;
    status: SurgeryPhase;
    anesthesia_protocol: Record<string, unknown> | null;
    presurgical_results: string | null;
    patient_weight: number | null;
    risk_classification: RiskClassification;
    procedure_description: string | null;
    intraop_findings: string | null;
    surgical_technique: string | null;
    duration_minutes: number | null;
    complications: string | null;
    recovery_notes: string | null;
    pain_level: number | null;
    postop_instructions: string | null;
    discharge_criteria: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    patient?: Patient;
    surgeon?: Profile;
}

export interface AnesthesiaLog {
    id: string;
    surgery_id: string;
    recorded_at: string;
    temperature: number | null;
    heart_rate: number | null;
    respiratory_rate: number | null;
    blood_pressure: string | null;
    spo2: number | null;
    notes: string | null;
    recorded_by: string;
    created_at: string;
}

export interface AuditLogEntry {
    id: string;
    user_id: string;
    user_role: string;
    action: AuditAction;
    table_name: string;
    record_id: string | null;
    old_data: Record<string, unknown> | null;
    new_data: Record<string, unknown> | null;
    ip_address: string | null;
    created_at: string;
    user?: Profile;
}

export interface MessageTemplate {
    id: string;
    name: string;
    subject: string;
    body: string;
    template_type: 'vacuna_recordatorio' | 'cita_confirmacion' | 'post_consulta' | 'campana' | 'personalizado';
    variables: string[];
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface MessageLog {
    id: string;
    template_id: string | null;
    recipient_email: string;
    recipient_name: string;
    subject: string;
    body: string;
    status: 'enviado' | 'fallido' | 'pendiente';
    sent_by: string;
    sent_at: string | null;
    error_message: string | null;
    created_at: string;
}

export interface ClinicConfig {
    id: string;
    clinic_name: string;
    logo_url: string | null;
    tax_id: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    updated_at: string;
}

export interface Notification {
    id: string;
    user_id: string;
    title: string;
    message: string;
    type: 'cita' | 'paciente' | 'inventario' | 'factura' | 'resultado' | 'tarea' | 'sistema';
    link: string | null;
    is_read: boolean;
    created_at: string;
}

// ── Navigation & UI ──────────────────────────────────────────
export interface NavItem {
    label: string;
    href: string;
    icon: string;
    roles: UserRole[];
    badgeKey?: string;
}

export interface DashboardWidget {
    id: string;
    title: string;
    component: string;
}

// ── Search ───────────────────────────────────────────────────
export interface SearchResult {
    id: string;
    type: 'owner' | 'patient' | 'appointment';
    title: string;
    subtitle: string;
    extra?: string;
}
