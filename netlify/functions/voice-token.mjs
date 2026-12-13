import { AccessToken } from 'livekit-server-sdk';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type'
};

const json = (statusCode, body) => ({
  statusCode,
  headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body)
});

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method tidak diizinkan.' });
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return json(503, { error: 'Server Voice belum dikonfigurasi. Admin perlu mengisi kredensial LiveKit.' });
  let input;
  try { input = JSON.parse(event.body || '{}'); } catch { return json(400, { error: 'Data permintaan tidak valid.' }); }
  const room = String(input.room || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  const nickname = String(input.nickname || 'Pemancing').trim().replace(/[<>\u0000-\u001f]/g, '').slice(0, 24) || 'Pemancing';
  if (!room) return json(400, { error: 'Nama room wajib diisi.' });
  try {
    const identity = `rw-${crypto.randomUUID()}`;
    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name: nickname, ttl: '2h' });
    token.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true });
    return json(200, { token: await token.toJwt(), url: LIVEKIT_URL, identity, room, nickname });
  } catch (error) {
    console.error('voice-token error', error);
    return json(500, { error: 'Gagal membuat token Voice Room.' });
  }
};
