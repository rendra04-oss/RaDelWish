import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { RoomServiceClient } from 'livekit-server-sdk';

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  body: JSON.stringify(body)
});

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON belum diatur.');
  let serviceAccount;
  try { serviceAccount = JSON.parse(raw); } catch { throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON bukan JSON yang valid.'); }
  return initializeApp({
    credential: cert(serviceAccount),
    databaseURL: process.env.FIREBASE_DATABASE_URL || 'https://radelwish-mania-default-rtdb.asia-southeast1.firebasedatabase.app'
  });
}

async function requireAdmin(event) {
  const header = event.headers?.authorization || event.headers?.Authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw Object.assign(new Error('Silakan login ulang.'), { statusCode: 401 });
  const app = getAdminApp();
  const decoded = await getAuth(app).verifyIdToken(match[1]);
  const email = String(decoded.email || '').trim().toLowerCase();
  const allow = String(process.env.ADMIN_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!decoded.email_verified || !email || !allow.includes(email)) {
    throw Object.assign(new Error('Akun ini belum terdaftar sebagai admin.'), { statusCode: 403 });
  }
  return { email, uid: decoded.uid };
}

function getVoiceService() {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) throw new Error('Server Voice belum dikonfigurasi di Netlify.');
  const host = LIVEKIT_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
  return new RoomServiceClient(host, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
}

export const handler = async (event) => {
  try {
    const admin = await requireAdmin(event);
    const method = event.httpMethod;
    if (method === 'GET') {
      const rooms = await getVoiceService().listRooms();
      return json(200, {
        ok: true,
        admin: admin.email,
        voice: { online: true, roomCount: rooms.length, participantCount: rooms.reduce((n, r) => n + (r.numParticipants || 0), 0) },
        rooms: rooms.map(r => ({ id: r.name, participants: r.numParticipants || 0, createdAt: r.creationTime || null }))
      });
    }
    if (method === 'DELETE') {
      const room = String(event.queryStringParameters?.room || '').trim();
      if (!room || room.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(room)) return json(400, { error: 'ID room tidak valid.' });
      await getVoiceService().deleteRoom(room);
      return json(200, { ok: true, message: `Room ${room} berhasil ditutup.` });
    }
    return json(405, { error: 'Method tidak diizinkan.' });
  } catch (error) {
    const status = error.statusCode || 500;
    if (status >= 500) console.error('admin-api error', error);
    return json(status, { error: status === 500 ? error.message || 'Terjadi kesalahan server.' : error.message });
  }
};
