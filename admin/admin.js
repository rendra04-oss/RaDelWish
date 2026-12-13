const cfg = window.PA_NET || {};
const $ = id => document.getElementById(id);
const loginCard = $('login-card'), dashboard = $('dashboard');
let firebaseToken = '', userEmail = '';

function showMessage(id, text, good = false) {
  const el = $(id); if (el) { el.textContent = text || ''; el.style.color = good ? '#8ee5bd' : '#ffb6a8'; }
}
async function exchangeGoogleCredential(credential) {
  if (!cfg.apiKey) throw new Error('API key Firebase belum diatur pada js/config.js.');
  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(cfg.apiKey)}`;
  const body = {
    postBody: `id_token=${encodeURIComponent(credential)}&providerId=google.com`,
    requestUri: location.origin, returnIdpCredential: true, returnSecureToken: true
  };
  const response = await fetch(endpoint, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || 'Login Firebase gagal.');
  if (!data.idToken || !data.email) throw new Error('Firebase tidak mengembalikan sesi akun.');
  firebaseToken = data.idToken; userEmail = data.email;
  loginCard.hidden = true; dashboard.hidden = false;
  $('signed-email').textContent = userEmail;
  await loadDashboard();
}
async function callAdmin(method='GET', room='') {
  const url = new URL('../.netlify/functions/admin-api', location.href);
  if (room) url.searchParams.set('room', room);
  const response = await fetch(url, { method, headers:{ authorization:`Bearer ${firebaseToken}`, accept:'application/json' } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Permintaan gagal (HTTP ${response.status}).`);
  return data;
}
function renderRooms(rooms) {
  const box = $('rooms'); box.replaceChildren();
  if (!rooms.length) { const empty=document.createElement('div'); empty.className='empty'; empty.textContent='Belum ada Voice Room aktif.'; box.appendChild(empty); return; }
  rooms.forEach(room => {
    const row=document.createElement('div'); row.className='room';
    const info=document.createElement('div');
    const name=document.createElement('b'); name.textContent=room.id;
    const detail=document.createElement('small'); detail.textContent=`${room.participants} pemain terhubung`;
    info.append(name,detail);
    const close=document.createElement('button'); close.className='btn danger'; close.textContent='Tutup room';
    close.onclick=async()=>{ if(!confirm(`Tutup room "${room.id}"? Semua pemain di dalamnya akan terputus.`)) return; close.disabled=true; try { const result=await callAdmin('DELETE',room.id); showMessage('dashboard-message',result.message,true); await loadDashboard(); } catch(e){showMessage('dashboard-message',e.message);} finally{close.disabled=false;} };
    row.append(info,close); box.appendChild(row);
  });
}
async function loadDashboard() {
  $('service-status').textContent='Memeriksa…';
  try {
    const data=await callAdmin();
    $('room-total').textContent=data.voice.roomCount;
    $('member-total').textContent=data.voice.participantCount;
    $('service-status').textContent='Online';
    renderRooms(data.rooms || []);
    showMessage('dashboard-message',`Terverifikasi sebagai admin: ${data.admin}`,true);
  } catch(e) {
    $('service-status').textContent='Gangguan';
    renderRooms([]);
    showMessage('dashboard-message',e.message);
  }
}
function logout() {
  firebaseToken=''; userEmail=''; dashboard.hidden=true; loginCard.hidden=false;
  showMessage('login-message','');
}
$('refresh').addEventListener('click',loadDashboard);
$('logout').addEventListener('click',logout);

function initGoogle() {
  if (!cfg.googleClientId) {
    showMessage('login-message','Web Client ID Google belum diisi di js/config.js.');
    return;
  }
  const start = () => {
    if (!window.google?.accounts?.id) { setTimeout(start,150); return; }
    google.accounts.id.initialize({
      client_id:cfg.googleClientId,
      auto_select:false,
      ux_mode:'popup',
      callback: async response => {
        showMessage('login-message','Memeriksa akun…',true);
        try { await exchangeGoogleCredential(response.credential); }
        catch(e) { showMessage('login-message',e.message); }
      }
    });
    google.accounts.id.renderButton($('google-button'),{theme:'filled_black',size:'large',shape:'pill',text:'signin_with',width:260});
  };
  start();
}
initGoogle();
