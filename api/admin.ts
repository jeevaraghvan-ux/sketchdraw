import crypto from 'node:crypto';

const DEFAULT_PASSCODE_SHA256 =
  '44c8ec21349d246f1a54a7fdfc939afa2dec4c71c05a56df4860a029835c81d8';

interface AdminAuthUser {
  id: string;
  email?: string;
  created_at?: string;
  confirmed_at?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown>;
}

interface ProfileRow {
  id: string;
  username?: string;
  avatar?: string;
  streak?: number;
  best_streak?: number;
  total_drawings?: number;
}

interface PadRow {
  id: string;
  user_id?: string | null;
  author_name?: string;
  title?: string;
  surface?: string;
  thumbnail_data?: string | null;
  stroke_count?: number;
  created_at?: string;
  updated_at?: string;
}

function getInitials(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'A';
  const parts = cleaned.split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, Math.min(2, cleaned.length)).toUpperCase();
}

function verifyPasscode(provided: string | null): boolean {
  if (!provided) return false;
  const trimmed = provided.trim();
  const envPass = process.env.ADMIN_PASSCODE;
  if (envPass) {
    return trimmed === envPass;
  }
  const digest = crypto.createHash('sha256').update(trimmed).digest('hex');
  return digest === DEFAULT_PASSCODE_SHA256;
}

function getSupabaseConfig() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://qbrqoblmwnuhckcqhzby.supabase.co';
  const serviceKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_SECRET_KEY ||
    '';
  return { url, serviceKey };
}

export async function GET(request: Request): Promise<Response> {
  const passcode = request.headers.get('x-admin-passcode');
  if (!verifyPasscode(passcode)) {
    return Response.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  const { url: supabaseUrl, serviceKey } = getSupabaseConfig();
  if (!serviceKey) {
    return Response.json(
      {
        error:
          'Server admin key (SUPABASE_SECRET_KEY) is not set in Vercel Environment Variables yet.',
        missingSecretKey: true,
      },
      { status: 503 }
    );
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  try {
    // 1. Fetch all auth users
    const authUsers: AdminAuthUser[] = [];
    let page = 1;
    while (page <= 10) {
      const res = await fetch(
        `${supabaseUrl}/auth/v1/admin/users?page=${page}&per_page=200`,
        { headers }
      );
      if (!res.ok) {
        return Response.json(
          { error: `Failed to fetch users (${res.status})` },
          { status: 502 }
        );
      }
      const data = (await res.json()) as { users?: AdminAuthUser[] };
      const batch = Array.isArray(data.users) ? data.users : [];
      authUsers.push(...batch);
      if (batch.length < 200) break;
      page += 1;
    }

    // 2. Fetch profiles table (if present)
    const profileMap = new Map<string, ProfileRow>();
    const profRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?select=id,username,avatar,streak,best_streak,total_drawings`,
      { headers }
    );
    if (profRes.ok) {
      const rows = (await profRes.json()) as ProfileRow[];
      for (const row of rows) {
        profileMap.set(row.id, row);
      }
    }

    // 3. Fetch all pads in the world
    let pads: PadRow[] = [];
    let padsTableMissing = false;
    const padsRes = await fetch(
      `${supabaseUrl}/rest/v1/pads?select=id,user_id,author_name,title,surface,thumbnail_data,stroke_count,created_at,updated_at&order=created_at.desc&limit=200`,
      { headers }
    );
    if (padsRes.ok) {
      pads = (await padsRes.json()) as PadRow[];
    } else if (padsRes.status === 404) {
      padsTableMissing = true;
    }

    const users = authUsers.map((u) => {
      const prof = profileMap.get(u.id);
      const meta = u.user_metadata || {};
      const name =
        prof?.username ||
        (typeof meta.username === 'string' && meta.username) ||
        (typeof meta.full_name === 'string' && meta.full_name) ||
        (typeof meta.name === 'string' && meta.name) ||
        u.email?.split('@')[0] ||
        'Artist';

      const streak = Number(prof?.streak ?? meta.streak ?? 0) || 0;
      const bestStreak = Math.max(Number(prof?.best_streak ?? meta.best_streak ?? 0) || 0, streak);
      const totalDrawings = Number(prof?.total_drawings ?? meta.total_drawings ?? 0) || 0;

      return {
        id: u.id,
        email: u.email,
        name,
        avatar: prof?.avatar || getInitials(name),
        streak,
        bestStreak,
        totalDrawings,
        createdAt: u.created_at || new Date().toISOString(),
      };
    });

    const mappedPads = pads.map((p) => ({
      id: p.id,
      userId: p.user_id || null,
      authorName: p.author_name || 'Artist',
      title: p.title || 'Untitled Pad',
      surface: p.surface || 'whiteboard',
      thumbnailData: p.thumbnail_data || null,
      strokeCount: p.stroke_count ?? 1,
      createdAt: p.created_at || new Date().toISOString(),
      updatedAt: p.updated_at || p.created_at || new Date().toISOString(),
    }));

    return Response.json(
      {
        users,
        pads: mappedPads,
        padsTableMissing,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Admin request failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const passcode = request.headers.get('x-admin-passcode');
  if (!verifyPasscode(passcode)) {
    return Response.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  const { url: supabaseUrl, serviceKey } = getSupabaseConfig();
  if (!serviceKey) {
    return Response.json(
      {
        error: 'Server admin key (SUPABASE_SECRET_KEY) is not configured on Vercel.',
        missingSecretKey: true,
      },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  const id = url.searchParams.get('id');

  if (!id || !action) {
    return Response.json({ error: 'Missing action or id.' }, { status: 400 });
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  try {
    if (action === 'user') {
      const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) {
        const text = await res.text();
        return Response.json(
          { error: `Failed to remove user (${res.status}): ${text}` },
          { status: 502 }
        );
      }
      return Response.json({ deleted: true, type: 'user', id });
    }

    if (action === 'pad') {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/pads?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers,
        }
      );
      if (!res.ok) {
        const text = await res.text();
        return Response.json(
          { error: `Failed to delete pad (${res.status}): ${text}` },
          { status: 502 }
        );
      }
      return Response.json({ deleted: true, type: 'pad', id });
    }

    return Response.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Delete failed' },
      { status: 500 }
    );
  }
}
