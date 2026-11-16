import { handle, json } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { permissionsFor } from '@/lib/policy';
export const dynamic = 'force-dynamic';
export const GET = handle(async () => { const me = await requireStaff(); return json({ me, permissions: permissionsFor(me.role) }); });
