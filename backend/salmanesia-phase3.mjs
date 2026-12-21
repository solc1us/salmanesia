// Node 22.12+ / 24. Run from backend/ with the local NestJS server already running.
// node --env-file=.env ./salmanesia-phase3.mjs
// node --env-file=.env ./salmanesia-phase3.mjs --dev-write
// The second mode is for a confirmed dummy development database only. It calls Groq,
// creates/reuses one attendee and deletes only the temporary event it created.
// The attendee remains because the API does not provide account deletion.
import { randomUUID } from 'node:crypto';

const env = process.env;
const port = Number(env.PORT || 3000);
const write = process.argv.includes('--dev-write');
if (!Number.isInteger(port) || port < 1 || port > 65535 ||
    process.argv.slice(2).some(arg => arg !== '--dev-write')) {
  console.error('Cek PORT dan argumen. Satu-satunya opsi adalah --dev-write.');
  process.exit(2);
}
const base = 'http://127.0.0.1:' + port + '/api';
let passed = 0, failed = 0, blocked = 0, review = 0;
const routes = new Set();
function report(status, label) {
  if (status === 'PASS') passed++;
  if (status === 'FAIL') failed++;
  if (status === 'BLOCKED') blocked++;
  if (status === 'REVIEW') review++;
  console.log(status.padEnd(8), label);
}
async function request(method, path, expected, token, body, check = () => true, note = '') {
  const label = method + ' ' + path + (note ? ' | ' + note : '');
  try {
    const response = await fetch(base + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    routes.add(method + ' ' + path.replace(/^\/events\/[^/]+/, '/events/:id'));
    const raw = await response.text();
    const allowed = [expected].flat();
    if (!allowed.includes(response.status)) {
      report('FAIL', label + ' | HTTP ' + response.status + ', target ' + allowed.join('/'));
      return;
    }
    let data;
    try {
      data = raw ? JSON.parse(raw) : null;
      if (response.status === 204 ? raw.length > 0 : !check(data, response.status)) throw Error();
    } catch {
      report('FAIL', label + ' | HTTP ' + response.status + ', isi respons tidak sesuai');
      return;
    }
    report('PASS', label + ' | HTTP ' + response.status);
    return { data, status: response.status };
  } catch {
    report('BLOCKED', label + ' | Tidak dapat menghubungi server lokal atau timeout');
  }
}
const get = (path, token, check, note) => request('GET', path, 200, token, undefined, check, note);
const safe = u => u && typeof u.id === 'string' && !('passwordHash' in u) && !('password' in u);
const statsOK = s => ['totalEvents','totalRegistrations','totalCheckedIn'].every(k => Number.isInteger(s[k]));
async function login(username, password, role) {
  const auth = await request('POST', '/auth/login', 200, null, {username, password},
    s => safe(s.user) && s.user.username === username && s.user.role === role &&
      typeof s.accessToken === 'string' && !!s.accessToken, role);
  if (!auth) return;
  const token = auth.data.accessToken;
  const me = await get('/auth/me', token, u => safe(u) && u.role === role && u.id === auth.data.user.id, role);
  return me && token;
}
async function main() {
  console.log('Salmanesia Phase 3 |', base, write ? '| DEV WRITE + GROQ' : '| TANPA PERUBAHAN DATA');
  const health = await get('/health', null, x => x.status === 'ok');
  if (!health) return report('BLOCKED', 'Periksa proses NestJS, PORT dan koneksi database.');
  await get('/events', null, rows => Array.isArray(rows) &&
    rows.every(x => !('registrations' in x) && !('ticketId' in x) && !('participantEmail' in x)));
  await request('GET', '/auth/me', 401);
  const ap = env.PHASE3_ADMIN_PASSWORD || env.SEED_ADMIN_PASSWORD;
  const up = env.PHASE3_USER_PASSWORD || env.SEED_USER_PASSWORD;
  if (!ap || !up) return report('BLOCKED', 'Isi password akun demo yang aktif di environment lokal.');
  const admin = await login(env.PHASE3_ADMIN_USERNAME || 'admin', ap, 'ADMIN');
  const attendee = await login(env.PHASE3_USER || 'budi', up, 'USER');
  if (!admin || !attendee) return report('BLOCKED', 'Pastikan akun demo dan password cocok. Jangan reset database.');
  await request('GET', '/admin/stats', 403, attendee);
  await get('/admin/stats', admin, statsOK);
  await get('/me/tickets', attendee, Array.isArray);
  if (!write) return console.log('Uji lengkap belum dijalankan. Pastikan target adalah DB dummy development sebelum --dev-write.');
  const username = 'salmanesia_phase3_test';
  const password = env.PHASE3_TEST_PASSWORD || up;
  if (username === (env.PHASE3_USER || 'budi')) return report('BLOCKED', 'Dua peserta harus berbeda.');
  const account = { name: 'Peserta Uji Phase 3', username, password, email: username + '@example.com' };
  const created = await request('POST', '/auth/register', [201,409], null, account,
    (u, status) => status === 409 || (safe(u) && u.role === 'USER' && u.username === username));
  if (!created) return report('BLOCKED', 'Registrasi peserta uji gagal.');
  if (created.status === 409) console.log('Akun uji sudah ada. Run ini tidak membuktikan registrasi baru 201.');
  await request('POST', '/auth/register', 409, null, account, undefined, 'duplikat akun');
  const other = await login(username, password, 'USER');
  if (!other) return report('BLOCKED', 'Periksa kredensial peserta uji kedua.');
  const title = 'Salmanesia Uji ' + randomUUID().slice(0, 12);
  const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jakarta'}).format(Date.now() + 86400000);
  const input = { title, date, startTime:'10:00', category:'Workshop', description:'Pengujian integrasi API.',
    city:'Bandung', location:'Ruang Merak', capacity:2 };
  console.log('Event sementara:', title);
  const event = await request('POST', '/events', 201, admin, input,
    e => typeof e.id === 'string' && /^[A-Za-z0-9_-]+$/.test(e.id) && e.title === title);
  if (!event) return report('BLOCKED', 'Cek apakah event sementara tersimpan. Tidak ada penghapusan otomatis tanpa ID yang terverifikasi.');
  const id = event.data.id, path = '/events/' + id;
  let confirmed = false;
  try {
    confirmed = !!(await get(path, null, e => e.id === id && e.title === title));
    if (!confirmed) return report('BLOCKED', 'Identitas event tidak bisa diverifikasi.');
    const updated = await request('PATCH', path, 200, admin, {capacity:1}, e => e.capacity === 1);
    if (!updated) return report('BLOCKED', 'Kapasitas event uji belum sesuai.');
    await get('/events', null, rows => rows.some(e => e.id === id && e.remainingCapacity === 1), 'event muncul di daftar');
    const before = await get('/admin/stats', admin, statsOK, 'sebelum pendaftaran');
    const reg = await request('POST', path + '/register', 201, attendee, undefined,
      r => r.eventId === id && !!r.ticketId && r.checkedInAt === null);
    if (!reg) return report('BLOCKED', 'Tiket uji belum tersedia.');
    const ticketId = reg.data.ticketId;
    await request('POST', path + '/register', 409, attendee, undefined, undefined, 'registrasi ulang');
    await request('POST', path + '/register', 409, other, undefined, undefined, 'kapasitas penuh');
    await get(path, null, e => e.registeredCount === 1 && e.remainingCapacity === 0, 'kursi habis');
    await get('/me/tickets', attendee, rows => rows.some(t => t.ticketId === ticketId && t.event.id === id && t.checkedInAt === null), 'tiket sendiri');
    await get('/me/tickets', other, rows => !rows.some(t => t.eventId === id || t.ticketId === ticketId), 'isolasi tiket');
    await get(path + '/participants', admin, rows => rows.length === 1 && rows[0].ticketId === ticketId);
    await request('GET', path + '/participants', 403, attendee);
    await request('POST', path + '/check-in', 200, admin, {ticketId}, r => !!r.checkedInAt && r.ticketId === ticketId);
    await request('POST', path + '/check-in', 409, admin, {ticketId}, undefined, 'check-in ulang');
    await get('/me/tickets', attendee, rows => rows.some(t => t.ticketId === ticketId && !!t.checkedInAt), 'status hadir');
    const after = await get('/admin/stats', admin, statsOK, 'sesudah check-in');
    if (before && after) {
      const delta = ['totalRegistrations','totalCheckedIn'].map(k => after.data[k] - before.data[k]);
      report(delta.every(x => x === 1) ? 'PASS' : 'REVIEW', 'Perubahan registrasi dan hadir = ' + delta.join(', ') + ' | target +1, +1. Cek aktivitas tim jika berbeda.');
    }
    const chat = await request('POST', '/chat', 200, attendee,
      {message:'Untuk event "' + title + '", sebutkan lokasi, jam mulai dan sisa kursi saja.'},
      r => typeof r.reply === 'string' && !!r.reply.trim());
    if (chat) {
      const answer = chat.data.reply;
      const matches = /ruang merak/i.test(answer) && /10[.:]00/.test(answer) && /\b(0|nol|penuh|habis)\b|tidak (ada|tersedia)/i.test(answer);
      report(matches ? 'PASS' : 'REVIEW', 'Kata kunci AI | target Ruang Merak, 10.00 WIB, 0 kursi. Baca maknanya secara manual.');
      console.log('Jawaban AI (tinjau lokal):', JSON.stringify(answer.slice(0,500)));
    }
  } finally {
    const same = confirmed && await get(path, null, e => e.id === id && e.title === title, 'cek identitas sebelum pembersihan');
    const removed = same && await request('DELETE', path, 204, admin);
    if (removed) {
      await request('GET', path, 404);
      await get('/me/tickets', attendee, rows => !rows.some(t => t.eventId === id), 'tiket ikut terhapus');
    } else report('REVIEW', 'Periksa event sementara secara manual: ' + title + ' / ' + id);
  }
}
try { await main(); } catch { report('BLOCKED', 'Kesalahan lokal. Periksa konfigurasi dan event uji jika sudah dibuat.'); }
console.log('Endpoint mendapat respons: ' + routes.size + '/15 | pemeriksaan PASS ' + passed + ', FAIL ' + failed + ', BLOCKED ' + blocked + ', REVIEW ' + review);
if (failed || blocked || review || (write && routes.size !== 15)) process.exitCode = 1;
