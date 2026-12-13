import { RoomServiceClient } from 'livekit-server-sdk';
const json = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
export const handler = async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method tidak diizinkan.' });
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return json(503, { error: 'Server Voice belum dikonfigurasi.' });
  try {
    const service = new RoomServiceClient(LIVEKIT_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:'), LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
    const rooms = await service.listRooms();
    return json(200, { rooms: rooms.map(r => ({ id: r.name, name: r.name, participants: r.numParticipants || 0 })) });
  } catch (error) {
    console.error('voice-rooms error', error);
    return json(500, { error: 'Tidak dapat memuat daftar room.' });
  }
};
