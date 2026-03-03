/**
 * VetCare Pro — Seed Script
 * Creates test users for each role using Supabase Auth API.
 *
 * Usage:
 *   node scripts/seed-users.mjs
 *
 * Requires: SUPABASE_SERVICE_ROLE_KEY in .env.local (or set in environment)
 * If service_role is not available, falls back to signUp (requires email confirmation disabled).
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.local
config({ path: resolve(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY) {
    console.error('❌ Missing SUPABASE_URL or ANON_KEY in .env.local');
    process.exit(1);
}

const USERS = [
    {
        email: 'admin@anisanar.com',
        password: 'Prueba.',
        full_name: 'Administrador General',
        role: 'jefe',
    },
    {
        email: 'rece@anisanar.com',
        password: 'Prueba.',
        full_name: 'Recepcionista AniSanar',
        role: 'recepcionista',
    },
    {
        email: 'medico@anisanar.com',
        password: 'Prueba.',
        full_name: 'Dr. Médico Veterinario',
        role: 'medico',
    },
    {
        email: 'aux@anisanar.com',
        password: 'Prueba.',
        full_name: 'Auxiliar Veterinario',
        role: 'auxiliar',
    },
];

async function seedWithAdmin() {
    console.log('🔑 Using Service Role Key (Admin API)...\n');
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
    });

    for (const user of USERS) {
        console.log(`  📧 Creating ${user.email} (${user.role})...`);

        // First check if the user already exists
        const { data: existingUsers } = await supabase.auth.admin.listUsers();
        const existing = existingUsers?.users?.find((u) => u.email === user.email);

        if (existing) {
            console.log(`     ⚠️  Ya existe — actualizando rol...`);
            // Update the profile to ensure correct role
            const { error: updateErr } = await supabase
                .from('profiles')
                .upsert({
                    id: existing.id,
                    full_name: user.full_name,
                    role: user.role,
                    is_active: true,
                    email: user.email,
                }, { onConflict: 'id' });

            if (updateErr) {
                console.log(`     ❌ Error actualizando perfil: ${updateErr.message}`);
            } else {
                console.log(`     ✅ Perfil actualizado correctamente`);
            }
            continue;
        }

        const { data, error } = await supabase.auth.admin.createUser({
            email: user.email,
            password: user.password,
            email_confirm: true, // Skip email confirmation
            user_metadata: {
                full_name: user.full_name,
                role: user.role,
            },
        });

        if (error) {
            console.log(`     ❌ Error: ${error.message}`);
            continue;
        }

        console.log(`     ✅ Usuario creado: ${data.user.id}`);

        // Ensure profile has correct data (the trigger should handle this,
        // but let's make sure)
        const { error: profileErr } = await supabase
            .from('profiles')
            .upsert({
                id: data.user.id,
                full_name: user.full_name,
                role: user.role,
                is_active: true,
                email: user.email,
            }, { onConflict: 'id' });

        if (profileErr) {
            console.log(`     ⚠️  Profile upsert warning: ${profileErr.message}`);
        }
    }
}

async function seedWithSignUp() {
    console.log('📝 Using SignUp API (anon key)...');
    console.log('   ⚠️  Requiere que "Confirm email" esté deshabilitado en Supabase Dashboard.\n');

    const supabase = createClient(SUPABASE_URL, ANON_KEY);

    for (const user of USERS) {
        console.log(`  📧 Registrando ${user.email} (${user.role})...`);

        const { data, error } = await supabase.auth.signUp({
            email: user.email,
            password: user.password,
            options: {
                data: {
                    full_name: user.full_name,
                    role: user.role,
                },
            },
        });

        if (error) {
            console.log(`     ❌ Error: ${error.message}`);
            continue;
        }

        if (data.user?.identities?.length === 0) {
            console.log(`     ⚠️  Ya existe (signUp returned empty identities)`);
            continue;
        }

        console.log(`     ✅ Usuario registrado: ${data.user?.id}`);
    }
}

async function main() {
    console.log('');
    console.log('╔══════════════════════════════════════════╗');
    console.log('║   VetCare Pro — Seed de Usuarios        ║');
    console.log('╚══════════════════════════════════════════╝');
    console.log('');
    console.log(`🌐 Supabase URL: ${SUPABASE_URL}`);
    console.log('');

    const hasServiceRole = SERVICE_ROLE_KEY && SERVICE_ROLE_KEY !== 'placeholder_service_role_key';

    if (hasServiceRole) {
        await seedWithAdmin();
    } else {
        console.log('⚠️  No se encontró SUPABASE_SERVICE_ROLE_KEY válida.');
        console.log('   Intentando con SignUp (anon key)...\n');
        await seedWithSignUp();
    }

    console.log('');
    console.log('╔══════════════════════════════════════════╗');
    console.log('║   Seed completado                       ║');
    console.log('╠══════════════════════════════════════════╣');
    console.log('║   admin@anisanar.com  → Jefe            ║');
    console.log('║   rece@anisanar.com   → Recepcionista   ║');
    console.log('║   medico@anisanar.com → Médico          ║');
    console.log('║   aux@anisanar.com    → Auxiliar        ║');
    console.log('║   Password: Prueba.                     ║');
    console.log('╚══════════════════════════════════════════╝');
    console.log('');
}

main().catch(console.error);
