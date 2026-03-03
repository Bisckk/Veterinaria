-- ============================================================
-- VetCare Pro — Complete Database Schema
-- PostgreSQL 15 on Supabase
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enums ────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('jefe', 'medico', 'recepcionista', 'auxiliar');
CREATE TYPE appointment_status AS ENUM ('pendiente', 'confirmada', 'en_espera', 'en_consulta', 'finalizada', 'cancelada', 'no_asistio');
CREATE TYPE alert_type AS ENUM ('alergia', 'cronica', 'medicacion');
CREATE TYPE vaccine_status AS ENUM ('vigente', 'por_vencer', 'vencida');
CREATE TYPE product_category AS ENUM ('medicamento', 'vacuna', 'insumo', 'equipo');
CREATE TYPE movement_type AS ENUM ('entrada_compra', 'salida_venta', 'salida_consumo', 'ajuste', 'vaccine_application', 'medication_application');
CREATE TYPE invoice_status AS ENUM ('borrador', 'pendiente', 'pagada', 'parcial', 'cancelada');
CREATE TYPE payment_method AS ENUM ('efectivo', 'tarjeta', 'transferencia');
CREATE TYPE surgery_phase AS ENUM ('preoperatorio', 'intraoperatorio', 'postoperatorio');
CREATE TYPE risk_classification AS ENUM ('bajo', 'moderado', 'alto', 'critico');
CREATE TYPE audit_action AS ENUM ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'ACCESS');
CREATE TYPE lab_status AS ENUM ('solicitado', 'en_proceso', 'completado');
CREATE TYPE template_type AS ENUM ('general', 'vacunacion', 'cirugia', 'desparasitacion', 'seguimiento', 'personalizada');
CREATE TYPE message_template_type AS ENUM ('vacuna_recordatorio', 'cita_confirmacion', 'post_consulta', 'campana', 'personalizado');
CREATE TYPE message_status AS ENUM ('enviado', 'fallido', 'pendiente');
CREATE TYPE notification_type AS ENUM ('cita', 'paciente', 'inventario', 'factura', 'resultado', 'tarea', 'sistema');
CREATE TYPE species_type AS ENUM ('perro', 'gato', 'otro');
CREATE TYPE sex_type AS ENUM ('macho', 'hembra');

-- ── 1. Profiles ──────────────────────────────────────────────
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'auxiliar',
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ── 2. Owners (Tutores) ─────────────────────────────────────
CREATE TABLE owners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    primary_phone TEXT NOT NULL,
    secondary_phone TEXT,
    email TEXT,
    address TEXT,
    billing_info JSONB,
    photo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_owners_full_name ON owners(full_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_owners_phone ON owners(primary_phone) WHERE deleted_at IS NULL;

-- ── 3. Patients (Pacientes) ──────────────────────────────────
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES owners(id),
    name TEXT NOT NULL,
    species species_type NOT NULL DEFAULT 'perro',
    breed TEXT NOT NULL DEFAULT '',
    date_of_birth DATE NOT NULL,
    sex sex_type NOT NULL DEFAULT 'macho',
    coat_color TEXT,
    microchip_number TEXT,
    photo_url TEXT,
    is_neutered BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_patients_owner ON patients(owner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_patients_name ON patients(name) WHERE deleted_at IS NULL;

-- ── 4. Patient Weights ───────────────────────────────────────
CREATE TABLE patient_weights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    weight_kg NUMERIC(6,2) NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    recorded_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_patient_weights_patient ON patient_weights(patient_id);

-- ── 5. Patient Alerts ────────────────────────────────────────
CREATE TABLE patient_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    alert_type alert_type NOT NULL,
    description TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_patient_alerts_patient ON patient_alerts(patient_id) WHERE is_active = true AND deleted_at IS NULL;

-- ── 6. Vaccinations ─────────────────────────────────────────
CREATE TABLE vaccinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    vaccine_name TEXT NOT NULL,
    manufacturer TEXT,
    batch_number TEXT,
    administered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    next_dose_at DATE,
    administered_by UUID NOT NULL REFERENCES profiles(id),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_vaccinations_patient ON vaccinations(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_vaccinations_next_dose ON vaccinations(next_dose_at) WHERE next_dose_at IS NOT NULL AND deleted_at IS NULL;

-- ── 7. Appointments ──────────────────────────────────────────
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    owner_id UUID NOT NULL REFERENCES owners(id),
    doctor_id UUID NOT NULL REFERENCES profiles(id),
    auxiliar_id UUID REFERENCES profiles(id),
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 30,
    status appointment_status NOT NULL DEFAULT 'pendiente',
    chief_complaint TEXT NOT NULL DEFAULT '',
    notes TEXT,
    delegation_notes TEXT,
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_appointments_scheduled ON appointments(scheduled_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id, scheduled_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_patient ON appointments(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_status ON appointments(status) WHERE deleted_at IS NULL;

-- ── 8. Medical Records ───────────────────────────────────────
CREATE TABLE medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    appointment_id UUID REFERENCES appointments(id),
    created_by UUID NOT NULL REFERENCES profiles(id),
    template_id UUID,
    subjective TEXT NOT NULL DEFAULT '',
    objective_exam JSONB,
    body_diagram JSONB,
    body_condition_score INTEGER CHECK (body_condition_score BETWEEN 1 AND 9),
    assessment TEXT,
    plan TEXT,
    is_finalized BOOLEAN NOT NULL DEFAULT false,
    finalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_medical_records_patient ON medical_records(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_medical_records_doctor ON medical_records(created_by) WHERE deleted_at IS NULL;

-- ── 9. Vital Signs ──────────────────────────────────────────
CREATE TABLE vital_signs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES medical_records(id),
    weight_kg NUMERIC(6,2),
    temperature_c NUMERIC(4,1),
    heart_rate INTEGER,
    respiratory_rate INTEGER,
    recorded_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 10. Diagnoses ────────────────────────────────────────────
CREATE TABLE diagnoses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES medical_records(id),
    icd_code TEXT,
    description TEXT NOT NULL,
    is_presumptive BOOLEAN NOT NULL DEFAULT false,
    is_differential BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_diagnoses_record ON diagnoses(record_id);

-- ── 11. Prescriptions ────────────────────────────────────────
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES medical_records(id),
    product_id UUID,
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    route TEXT NOT NULL,
    frequency TEXT NOT NULL,
    duration TEXT NOT NULL,
    instructions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_prescriptions_record ON prescriptions(record_id);

-- ── 12. Lab Orders ───────────────────────────────────────────
CREATE TABLE lab_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES medical_records(id),
    exam_type TEXT NOT NULL,
    description TEXT NOT NULL,
    status lab_status NOT NULL DEFAULT 'solicitado',
    results TEXT,
    result_file_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 13. Medical Attachments ──────────────────────────────────
CREATE TABLE medical_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES medical_records(id),
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    description TEXT,
    uploaded_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 14. Record Templates ─────────────────────────────────────
CREATE TABLE record_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    template_type template_type NOT NULL DEFAULT 'general',
    subjective_template TEXT,
    objective_template JSONB,
    assessment_template TEXT,
    plan_template TEXT,
    is_global BOOLEAN NOT NULL DEFAULT false,
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Add FK from medical_records to record_templates
ALTER TABLE medical_records ADD CONSTRAINT fk_medical_records_template FOREIGN KEY (template_id) REFERENCES record_templates(id);

-- ── 15. Suppliers ────────────────────────────────────────────
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    contact_name TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ── 16. Products ─────────────────────────────────────────────
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category product_category NOT NULL DEFAULT 'insumo',
    unit_of_measure TEXT NOT NULL DEFAULT 'unidad',
    minimum_stock INTEGER NOT NULL DEFAULT 0,
    current_stock INTEGER NOT NULL DEFAULT 0,
    cost_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    sale_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    supplier_id UUID REFERENCES suppliers(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_products_name ON products(name) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_low_stock ON products(current_stock) WHERE current_stock <= 0 AND deleted_at IS NULL;

-- Add FK from prescriptions to products
ALTER TABLE prescriptions ADD CONSTRAINT fk_prescriptions_product FOREIGN KEY (product_id) REFERENCES products(id);

-- ── 17. Inventory Batches ────────────────────────────────────
CREATE TABLE inventory_batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id),
    supplier_ref TEXT,
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE,
    lot_number TEXT,
    quantity_received INTEGER NOT NULL,
    quantity_remaining INTEGER NOT NULL,
    unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inventory_batches_product ON inventory_batches(product_id);
CREATE INDEX idx_inventory_batches_expiry ON inventory_batches(expiry_date) WHERE expiry_date IS NOT NULL;

-- ── 18. Inventory Movements ──────────────────────────────────
CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id),
    batch_id UUID REFERENCES inventory_batches(id),
    movement_type movement_type NOT NULL,
    quantity INTEGER NOT NULL,
    reference_id UUID,
    reference_type TEXT,
    notes TEXT,
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inventory_movements_product ON inventory_movements(product_id);

-- ── 19. Service Catalog ──────────────────────────────────────
CREATE TABLE service_catalog (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12,2) NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ── 20. Invoices ─────────────────────────────────────────────
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES owners(id),
    patient_id UUID REFERENCES patients(id),
    appointment_id UUID REFERENCES appointments(id),
    record_id UUID REFERENCES medical_records(id),
    status invoice_status NOT NULL DEFAULT 'borrador',
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    notes TEXT,
    pdf_url TEXT,
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_invoices_owner ON invoices(owner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_invoices_status ON invoices(status) WHERE deleted_at IS NULL;

-- ── 21. Invoice Items ────────────────────────────────────────
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id),
    service_id UUID REFERENCES service_catalog(id),
    product_id UUID REFERENCES products(id),
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    total NUMERIC(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 22. Payments ─────────────────────────────────────────────
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID REFERENCES invoices(id),
    owner_id UUID NOT NULL REFERENCES owners(id),
    amount NUMERIC(12,2) NOT NULL,
    payment_method payment_method NOT NULL DEFAULT 'efectivo',
    reference_number TEXT,
    notes TEXT,
    received_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_invoice ON payments(invoice_id);
CREATE INDEX idx_payments_owner ON payments(owner_id);

-- ── 23. Owner Balance (View) ─────────────────────────────────
CREATE VIEW owner_balance AS
SELECT
    o.id AS owner_id,
    o.full_name,
    COALESCE(SUM(i.total - i.paid_amount), 0) AS balance
FROM owners o
LEFT JOIN invoices i ON i.owner_id = o.id AND i.status IN ('pendiente', 'parcial') AND i.deleted_at IS NULL
WHERE o.deleted_at IS NULL
GROUP BY o.id, o.full_name;

-- ── 24. Surgeries ────────────────────────────────────────────
CREATE TABLE surgeries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    surgeon_id UUID NOT NULL REFERENCES profiles(id),
    surgery_type TEXT NOT NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    status surgery_phase NOT NULL DEFAULT 'preoperatorio',
    anesthesia_protocol JSONB,
    presurgical_results TEXT,
    patient_weight NUMERIC(6,2),
    risk_classification risk_classification NOT NULL DEFAULT 'bajo',
    procedure_description TEXT,
    intraop_findings TEXT,
    surgical_technique TEXT,
    duration_minutes INTEGER,
    complications TEXT,
    recovery_notes TEXT,
    pain_level INTEGER CHECK (pain_level BETWEEN 0 AND 10),
    postop_instructions TEXT,
    discharge_criteria TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_surgeries_patient ON surgeries(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_surgeries_surgeon ON surgeries(surgeon_id) WHERE deleted_at IS NULL;

-- ── 25. Anesthesia Logs ──────────────────────────────────────
CREATE TABLE anesthesia_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    surgery_id UUID NOT NULL REFERENCES surgeries(id),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    temperature NUMERIC(4,1),
    heart_rate INTEGER,
    respiratory_rate INTEGER,
    blood_pressure TEXT,
    spo2 INTEGER,
    notes TEXT,
    recorded_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_anesthesia_logs_surgery ON anesthesia_logs(surgery_id);

-- ── 26. Audit Log ────────────────────────────────────────────
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id),
    user_role TEXT NOT NULL,
    action audit_action NOT NULL,
    table_name TEXT NOT NULL,
    record_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON audit_log(user_id);
CREATE INDEX idx_audit_log_table ON audit_log(table_name, created_at);
CREATE INDEX idx_audit_log_created ON audit_log(created_at DESC);

-- ── 27. Message Templates ────────────────────────────────────
CREATE TABLE message_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    template_type message_template_type NOT NULL DEFAULT 'personalizado',
    variables TEXT[] DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ── 28. Message Log ──────────────────────────────────────────
CREATE TABLE message_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID REFERENCES message_templates(id),
    recipient_email TEXT NOT NULL,
    recipient_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status message_status NOT NULL DEFAULT 'pendiente',
    sent_by UUID NOT NULL REFERENCES profiles(id),
    sent_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 29. Notifications ────────────────────────────────────────
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type notification_type NOT NULL DEFAULT 'sistema',
    link TEXT,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read) WHERE is_read = false;

-- ── 30. Clinic Config ────────────────────────────────────────
CREATE TABLE clinic_config (
    id TEXT PRIMARY KEY DEFAULT '1',
    clinic_name TEXT NOT NULL DEFAULT 'Clínica Veterinaria',
    logo_url TEXT,
    tax_id TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO clinic_config (id, clinic_name) VALUES ('1', 'Clínica Veterinaria')
ON CONFLICT (id) DO NOTHING;

-- ── Trigger: update updated_at ───────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN
        SELECT table_name FROM information_schema.columns
        WHERE column_name = 'updated_at'
        AND table_schema = 'public'
        AND table_name NOT IN ('owner_balance')
    LOOP
        EXECUTE format(
            'CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at()',
            t
        );
    END LOOP;
END
$$;

-- ── Trigger: create profile on user signup ───────────────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'auxiliar')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ── Trigger: audit log on changes ────────────────────────────
CREATE OR REPLACE FUNCTION log_audit()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (user_id, user_role, action, table_name, record_id, old_data)
        VALUES (
            COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'),
            COALESCE((SELECT role::TEXT FROM profiles WHERE id = auth.uid()), 'system'),
            'DELETE',
            TG_TABLE_NAME,
            OLD.id,
            to_jsonb(OLD)
        );
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_log (user_id, user_role, action, table_name, record_id, old_data, new_data)
        VALUES (
            COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'),
            COALESCE((SELECT role::TEXT FROM profiles WHERE id = auth.uid()), 'system'),
            'UPDATE',
            TG_TABLE_NAME,
            NEW.id,
            to_jsonb(OLD),
            to_jsonb(NEW)
        );
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO audit_log (user_id, user_role, action, table_name, record_id, new_data)
        VALUES (
            COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'),
            COALESCE((SELECT role::TEXT FROM profiles WHERE id = auth.uid()), 'system'),
            'INSERT',
            TG_TABLE_NAME,
            NEW.id,
            to_jsonb(NEW)
        );
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit trigger to critical tables
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN VALUES
        ('appointments'), ('medical_records'), ('patients'), ('owners'),
        ('prescriptions'), ('invoices'), ('payments'), ('surgeries'),
        ('products'), ('inventory_movements'), ('vaccinations')
    LOOP
        EXECUTE format(
            'CREATE TRIGGER audit_%I AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION log_audit()',
            t, t
        );
    END LOOP;
END
$$;

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE vital_signs ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnoses ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE record_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE surgeries ENABLE ROW LEVEL SECURITY;
ALTER TABLE anesthesia_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE clinic_config ENABLE ROW LEVEL SECURITY;

-- ── Helper: check user role ──────────────────────────────────
CREATE OR REPLACE FUNCTION user_role()
RETURNS user_role AS $$
    SELECT role FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'jefe' AND is_active = true)
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── Profiles policies ────────────────────────────────────────
CREATE POLICY "All active users can read profiles"
    ON profiles FOR SELECT
    USING (is_active = true AND deleted_at IS NULL);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (id = auth.uid());

CREATE POLICY "Jefe can update any profile"
    ON profiles FOR UPDATE
    USING (is_admin());

CREATE POLICY "Jefe can insert profiles"
    ON profiles FOR INSERT
    WITH CHECK (is_admin());

-- ── Owners policies ──────────────────────────────────────────
CREATE POLICY "All users can read owners"
    ON owners FOR SELECT
    USING (deleted_at IS NULL);

CREATE POLICY "Jefe and recepcionista can insert owners"
    ON owners FOR INSERT
    WITH CHECK (user_role() IN ('jefe', 'recepcionista'));

CREATE POLICY "Jefe and recepcionista can update owners"
    ON owners FOR UPDATE
    USING (user_role() IN ('jefe', 'recepcionista'));

-- ── Patients policies ────────────────────────────────────────
CREATE POLICY "All users can read patients"
    ON patients FOR SELECT
    USING (deleted_at IS NULL);

CREATE POLICY "Jefe and recepcionista can insert patients"
    ON patients FOR INSERT
    WITH CHECK (user_role() IN ('jefe', 'recepcionista'));

CREATE POLICY "Jefe, recepcionista, medico can update patients"
    ON patients FOR UPDATE
    USING (user_role() IN ('jefe', 'recepcionista', 'medico'));

-- ── Appointments policies ────────────────────────────────────
CREATE POLICY "All users can read appointments"
    ON appointments FOR SELECT
    USING (deleted_at IS NULL);

CREATE POLICY "Jefe and recepcionista can insert appointments"
    ON appointments FOR INSERT
    WITH CHECK (user_role() IN ('jefe', 'recepcionista'));

CREATE POLICY "Jefe, recepcionista, medico can update appointments"
    ON appointments FOR UPDATE
    USING (user_role() IN ('jefe', 'recepcionista', 'medico'));

-- ── Medical Records policies ─────────────────────────────────
CREATE POLICY "All users can read medical records"
    ON medical_records FOR SELECT
    USING (deleted_at IS NULL);

CREATE POLICY "Jefe and medico can insert records"
    ON medical_records FOR INSERT
    WITH CHECK (user_role() IN ('jefe', 'medico'));

CREATE POLICY "Creator and jefe can update records"
    ON medical_records FOR UPDATE
    USING (user_role() = 'jefe' OR created_by = auth.uid());

-- ── Products policies ────────────────────────────────────────
CREATE POLICY "All users can read products"
    ON products FOR SELECT
    USING (deleted_at IS NULL);

CREATE POLICY "Jefe can manage products"
    ON products FOR ALL
    USING (is_admin());

CREATE POLICY "Recepcionista can insert products"
    ON products FOR INSERT
    WITH CHECK (user_role() = 'recepcionista');

-- ── Invoices policies ────────────────────────────────────────
CREATE POLICY "Jefe and recepcionista can read invoices"
    ON invoices FOR SELECT
    USING (user_role() IN ('jefe', 'recepcionista') AND deleted_at IS NULL);

CREATE POLICY "Jefe and recepcionista can manage invoices"
    ON invoices FOR ALL
    USING (user_role() IN ('jefe', 'recepcionista'));

-- ── Payments policies ────────────────────────────────────────
CREATE POLICY "Jefe and recepcionista can read payments"
    ON payments FOR SELECT
    USING (user_role() IN ('jefe', 'recepcionista'));

CREATE POLICY "Jefe and recepcionista can insert payments"
    ON payments FOR INSERT
    WITH CHECK (user_role() IN ('jefe', 'recepcionista'));

-- ── Surgeries policies ───────────────────────────────────────
CREATE POLICY "All users can read surgeries"
    ON surgeries FOR SELECT
    USING (deleted_at IS NULL);

CREATE POLICY "Jefe and medico can manage surgeries"
    ON surgeries FOR ALL
    USING (user_role() IN ('jefe', 'medico'));

-- ── Audit Log policies ──────────────────────────────────────
CREATE POLICY "Only jefe can read audit log"
    ON audit_log FOR SELECT
    USING (is_admin());

-- ── Notifications policies ──────────────────────────────────
CREATE POLICY "Users can read own notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
    ON notifications FOR UPDATE
    USING (user_id = auth.uid());

-- ── Clinic Config policies ───────────────────────────────────
CREATE POLICY "All users can read config"
    ON clinic_config FOR SELECT
    USING (true);

CREATE POLICY "Only jefe can update config"
    ON clinic_config FOR UPDATE
    USING (is_admin());

-- ── Generic SELECT policies for remaining tables ─────────────
CREATE POLICY "All users can read patient weights" ON patient_weights FOR SELECT USING (true);
CREATE POLICY "All users can insert patient weights" ON patient_weights FOR INSERT WITH CHECK (true);
CREATE POLICY "All users can read patient alerts" ON patient_alerts FOR SELECT USING (true);
CREATE POLICY "Jefe, medico can manage patient alerts" ON patient_alerts FOR ALL USING (user_role() IN ('jefe', 'medico'));
CREATE POLICY "All users can read vaccinations" ON vaccinations FOR SELECT USING (true);
CREATE POLICY "Jefe, medico, auxiliar can insert vaccinations" ON vaccinations FOR INSERT WITH CHECK (user_role() IN ('jefe', 'medico', 'auxiliar'));
CREATE POLICY "All users can read vital signs" ON vital_signs FOR SELECT USING (true);
CREATE POLICY "All can insert vital signs" ON vital_signs FOR INSERT WITH CHECK (true);
CREATE POLICY "All users can read diagnoses" ON diagnoses FOR SELECT USING (true);
CREATE POLICY "Jefe, medico can insert diagnoses" ON diagnoses FOR INSERT WITH CHECK (user_role() IN ('jefe', 'medico'));
CREATE POLICY "All users can read prescriptions" ON prescriptions FOR SELECT USING (true);
CREATE POLICY "Jefe, medico can insert prescriptions" ON prescriptions FOR INSERT WITH CHECK (user_role() IN ('jefe', 'medico'));
CREATE POLICY "All users can read lab orders" ON lab_orders FOR SELECT USING (true);
CREATE POLICY "Jefe, medico can manage lab orders" ON lab_orders FOR ALL USING (user_role() IN ('jefe', 'medico'));
CREATE POLICY "All users can read attachments" ON medical_attachments FOR SELECT USING (true);
CREATE POLICY "All can insert attachments" ON medical_attachments FOR INSERT WITH CHECK (true);
CREATE POLICY "All users can read templates" ON record_templates FOR SELECT USING (true);
CREATE POLICY "Jefe, medico can manage templates" ON record_templates FOR ALL USING (user_role() IN ('jefe', 'medico'));
CREATE POLICY "All users can read suppliers" ON suppliers FOR SELECT USING (true);
CREATE POLICY "Jefe can manage suppliers" ON suppliers FOR ALL USING (is_admin());
CREATE POLICY "All users can read batches" ON inventory_batches FOR SELECT USING (true);
CREATE POLICY "Jefe, recepcionista can manage batches" ON inventory_batches FOR ALL USING (user_role() IN ('jefe', 'recepcionista'));
CREATE POLICY "All users can read movements" ON inventory_movements FOR SELECT USING (true);
CREATE POLICY "All can insert movements" ON inventory_movements FOR INSERT WITH CHECK (true);
CREATE POLICY "All users can read service catalog" ON service_catalog FOR SELECT USING (true);
CREATE POLICY "Jefe can manage service catalog" ON service_catalog FOR ALL USING (is_admin());
CREATE POLICY "All users can read invoice items" ON invoice_items FOR SELECT USING (true);
CREATE POLICY "Jefe, recepcionista can manage invoice items" ON invoice_items FOR ALL USING (user_role() IN ('jefe', 'recepcionista'));
CREATE POLICY "All users can read anesthesia logs" ON anesthesia_logs FOR SELECT USING (true);
CREATE POLICY "Jefe, medico can manage anesthesia logs" ON anesthesia_logs FOR ALL USING (user_role() IN ('jefe', 'medico'));
CREATE POLICY "All users can read message templates" ON message_templates FOR SELECT USING (true);
CREATE POLICY "Jefe can manage message templates" ON message_templates FOR ALL USING (is_admin());
CREATE POLICY "Jefe, recepcionista can read message log" ON message_log FOR SELECT USING (user_role() IN ('jefe', 'recepcionista'));
CREATE POLICY "Jefe, recepcionista can insert message log" ON message_log FOR INSERT WITH CHECK (user_role() IN ('jefe', 'recepcionista'));

-- ── Realtime ─────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE patients;
ALTER PUBLICATION supabase_realtime ADD TABLE medical_records;

-- ============================================================
-- Schema complete — 30 tables, 1 view, 25+ indexes, RLS on all
-- ============================================================
