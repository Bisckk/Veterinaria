/**
 * VetCare Pro — Setup profiles table and seed user profiles
 * Run AFTER seed-users.mjs if schema.sql hasn't been deployed yet.
 *
 * Usage: node scripts/setup-profiles.mjs
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

config({ path: resolve(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error('❌ Missing SUPABASE_URL or SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
});

const PROFILES_SQL = `
-- Create profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'auxiliar',
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT DEFAULT '',
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop policies if they exist (to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can read active profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Create policies
CREATE POLICY "Users can read active profiles"
    ON profiles FOR SELECT
    USING (is_active = true AND deleted_at IS NULL);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (id = auth.uid());
`;

async function main() {
    console.log('');
    console.log('🔧 Verificando tabla profiles...');

    // Try to create the profiles table using raw SQL via rpc
    // Since Supabase doesn't allow raw SQL via client, we'll try to
    // check if profiles exists first, then insert data

    // Check if profiles table exists by trying to select from it
    const { error: checkErr } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);

    if (checkErr && checkErr.message.includes('does not exist')) {
        console.log('❌ La tabla "profiles" NO existe en Supabase.');
        console.log('');
        console.log('📋 Necesitas ejecutar el schema SQL en el SQL Editor de Supabase:');
        console.log('   1. Ve a https://supabase.com/dashboard/project/rqddwynykowpvxtszykl/sql');
        console.log('   2. Copia y pega el contenido de supabase/schema.sql');
        console.log('   3. Ejecuta el SQL');
        console.log('   4. Luego vuelve a ejecutar: node scripts/setup-profiles.mjs');
        console.log('');

        // Print a minimal version for quick setup
        console.log('   O usa este SQL mínimo para crear solo la tabla profiles:');
        console.log('');
        console.log('─────────── COPIAR DESDE AQUÍ ───────────');
        console.log(PROFILES_SQL);
        console.log('─────────── COPIAR HASTA AQUÍ ───────────');
        console.log('');
        return;
    }

    if (checkErr && !checkErr.message.includes('does not exist')) {
        console.log(`⚠️  Error checking profiles: ${checkErr.message}`);
        // Table might exist but RLS blocks it. Let's try to insert.
    }

    console.log('✅ Tabla profiles accesible. Insertando perfiles...');
    console.log('');

    // Get all auth users
    const { data: authData, error: authErr } = await supabase.auth.admin.listUsers();
    if (authErr) {
        console.error(`❌ Error listing users: ${authErr.message}`);
        return;
    }

    const roleMap = {
        'admin@anisanar.com': { role: 'jefe', full_name: 'Administrador General' },
        'rece@anisanar.com': { role: 'recepcionista', full_name: 'Recepcionista AniSanar' },
        'medico@anisanar.com': { role: 'medico', full_name: 'Dr. Médico Veterinario' },
        'aux@anisanar.com': { role: 'auxiliar', full_name: 'Auxiliar Veterinario' },
    };

    for (const user of authData.users) {
        const mapping = roleMap[user.email];
        if (!mapping) continue;

        console.log(`  📧 ${user.email} → ${mapping.role}`);

        const { error } = await supabase.from('profiles').upsert(
            {
                id: user.id,
                role: mapping.role,
                full_name: mapping.full_name,
                email: user.email,
                is_active: true,
            },
            { onConflict: 'id' }
        );

        if (error) {
            console.log(`     ❌ Error: ${error.message}`);
        } else {
            console.log(`     ✅ Perfil creado/actualizado`);
        }
    }

    console.log('');
    console.log('✅ ¡Todo listo! Los usuarios pueden iniciar sesión.');
    console.log('');
}

main().catch(console.error);
