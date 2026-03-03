/**
 * VetCare Pro — Deploy core schema via Supabase SQL API
 * Creates essential tables and inserts seed profiles.
 *
 * Usage: node scripts/deploy-schema.mjs
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

config({ path: resolve(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error('❌ Missing env vars');
    process.exit(1);
}

// Execute SQL against Supabase's pg-meta API
async function execSQL(sql, label) {
    console.log(`  ⏳ ${label}...`);
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'apikey': SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
            'Prefer': 'return=representation',
        },
        body: JSON.stringify({}),
    });

    // The above won't work for raw SQL. Use the pg-meta endpoint instead.
    // Supabase exposes a SQL endpoint at /pg/sql for service_role
    const sqlRes = await fetch(`${SUPABASE_URL}/pg/query`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'apikey': SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({ query: sql }),
    });

    if (!sqlRes.ok) {
        const text = await sqlRes.text();
        // Try alternative endpoint
        const altRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SERVICE_ROLE_KEY,
                'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({ query: sql }),
        });

        if (!altRes.ok) {
            console.log(`     ❌ Failed (${sqlRes.status}). You may need to run the SQL manually.`);
            return false;
        }
    }

    console.log(`     ✅ ${label} completado`);
    return true;
}

// Use the Supabase Management API to execute SQL
async function execSQLViaManagement(sql, label) {
    console.log(`  ⏳ ${label}...`);

    // Try the /sql endpoint available in newer Supabase versions
    const endpoints = [
        { url: `${SUPABASE_URL}/rest/v1/rpc/exec_sql`, body: { sql_query: sql } },
    ];

    for (const ep of endpoints) {
        try {
            const res = await fetch(ep.url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SERVICE_ROLE_KEY,
                    'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
                },
                body: JSON.stringify(ep.body),
            });

            if (res.ok) {
                console.log(`     ✅ OK`);
                return true;
            }
        } catch {
            // try next
        }
    }

    return false;
}

async function main() {
    console.log('');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║   VetCare Pro — Desplegar Schema             ║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log('');

    // The Supabase client API doesn't support raw SQL execution.
    // We need to use the SQL Editor in the Supabase Dashboard.

    console.log('⚠️  Supabase no expone un endpoint de SQL vía REST para proyectos cloud.');
    console.log('');
    console.log('📋 Para configurar la base de datos, sigue estos pasos:');
    console.log('');
    console.log('   1. Abre el SQL Editor de Supabase:');
    console.log(`      https://supabase.com/dashboard/project/rqddwynykowpvxtszykl/sql/new`);
    console.log('');
    console.log('   2. Copia y pega el contenido del archivo:');
    console.log('      supabase/schema.sql');
    console.log('');
    console.log('   3. Haz clic en "Run" para ejecutar el SQL.');
    console.log('');
    console.log('   4. Luego ejecuta este comando para crear los perfiles:');
    console.log('      node scripts/setup-profiles.mjs');
    console.log('');
    console.log('═══════════════════════════════════════════════');
    console.log('');
    console.log('   O si prefieres crear solo las tablas esenciales,');
    console.log('   pega esto en el SQL Editor:');
    console.log('');

    const minimalSQL = `
-- ═══ VetCare Pro — Schema Mínimo ═══

-- 1. Tabla de perfiles (vinculada a auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'auxiliar'
        CHECK (role IN ('jefe', 'medico', 'recepcionista', 'auxiliar')),
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT DEFAULT '',
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- 2. RLS para profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (is_active = true AND deleted_at IS NULL);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (id = auth.uid());

CREATE POLICY "Service role full access"
    ON public.profiles FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- 3. Trigger para crear perfil al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role, email)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'role', 'auxiliar'),
        NEW.email
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Trigger para auto-actualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 5. Insertar perfiles para los usuarios existentes
-- (Esto vincula los auth.users ya creados con sus perfiles)
INSERT INTO public.profiles (id, role, full_name, email, is_active)
SELECT
    au.id,
    COALESCE(au.raw_user_meta_data->>'role', 'auxiliar'),
    COALESCE(au.raw_user_meta_data->>'full_name', au.email),
    au.email,
    true
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = au.id)
ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email;
`;

    console.log(minimalSQL);
    console.log('');
    console.log('═══════════════════════════════════════════════');
}

main().catch(console.error);
