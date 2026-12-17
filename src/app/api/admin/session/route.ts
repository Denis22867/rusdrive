import { NextResponse } from 'next/server';
import { authenticated, configured, endpoint } from '@/lib/server/security';
export const dynamic = 'force-dynamic';
export async function GET() { return endpoint(async () => NextResponse.json({ authenticated: await authenticated(), configured: configured() }, { headers: { 'Cache-Control': 'no-store' } })); }
