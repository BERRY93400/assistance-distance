import { SessionState, DeviceRegistry, PairingCode, generateSessionCode, encodeSignal,
  decodeSignal, sanitizeMessage, analyzeEvents, buildReport, summarizeDiagnostics } from './logic.js';

const $ = id => document.getElementById(id);
const registry = new DeviceRegistry();
let role = 'helper';
let session = new SessionState(role);
let pc = null, dc = null, localStream = null;
const events = [];
const logEvent = e => { events.push({ event: e, at: new Date().toISOString() }); renderAudit(); };

function renderDashboard() {
  $('deviceCount').textContent = registry.list().length;
  $('securityScore').textContent = registry.securityScore();
  $('sessionStatus').textContent = session.phase;
  $('deviceList').innerHTML = registry.list().map(d =>
    `<li><strong>${d.name}</strong> — ${d.status}
     <button data-revoke="${d.id}">Révoquer</button>
     <button data-remove="${d.id}">Désassocier</button></li>`).join('');
  document.querySelectorAll('[data-revoke]').forEach(b => b.onclick = () => { registry.revoke(b.dataset.revoke); logEvent('révocation'); renderDashboard(); });
  document.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => { registry.remove(b.dataset.remove); logEvent('désassociation'); renderDashboard(); });
}
function renderAudit() {
  $('auditLog').innerHTML = [...registry.audit, ...events].slice(-30)
    .map(e => `<li>${e.at} — ${e.event}</li>`).join('');
}
async function renderDiagnostics() {
  const raw = { online: navigator.onLine, platform: navigator.platform, language: navigator.language,
    networkType: navigator.connection?.effectiveType };
  try { const b = await navigator.getBattery?.(); if (b) { raw.batteryLevel = b.level; raw.charging = b.charging; } } catch {}
  const d = summarizeDiagnostics(raw);
  $('diagnostics').textContent = 'Diagnostic autorisé : ' +
    (Object.entries(d).map(([k, v]) => `${k} ${v}`).join(' · ') || 'non exposé par ce navigateur');
}

$('pairBtn').onclick = () => {
  try {
    const code = generateSessionCode();
    const pairing = new PairingCode(code);
    pairing.consume();
    registry.pair($('deviceName').value, code);
    $('pairCode').textContent = `Code temporaire utilisé pour l’association : ${code} (expire, usage unique)`;
    logEvent('association'); renderDashboard();
  } catch (e) { $('pairCode').textContent = e.message; }
};
$('roleHelper').onclick = () => { role = 'helper'; session = new SessionState(role); $('consentBox').classList.add('hidden'); renderDashboard(); };
$('roleOwner').onclick = () => { role = 'owner'; session = new SessionState(role); $('consentBox').classList.remove('hidden'); renderDashboard(); };

function newPeer() {
  pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  pc.ontrack = e => { $('remoteVideo').srcObject = e.streams[0]; $('shareIndicator').classList.remove('hidden'); };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'connected') { try { session.connected(); } catch {} logEvent('connecté'); renderDashboard(); }
    if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) stopAll(false);
  };
  return pc;
}
function wireData(channel) {
  dc = channel;
  dc.onmessage = e => {
    try {
      const m = JSON.parse(e.data);
      if (m.type === 'chat') $('chatLog').innerHTML += `<li>${sanitizeMessage(m.text)}</li>`;
      if (m.type === 'pointer') movePointer(m.x, m.y);
      if (m.type === 'annotation') drawAnnotation(m.x, m.y);
      if (m.type === 'disconnect') stopAll(false);
    } catch {}
  };
}
function waitIce() {
  return new Promise(resolve => {
    if (pc.iceGatheringState === 'complete') return resolve();
    pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') resolve(); };
    setTimeout(resolve, 3000);
  });
}
async function addLocalMedia() {
  // Uniquement les permissions explicitement cochées par le propriétaire.
  if (session.canUse('screen') && navigator.mediaDevices?.getDisplayMedia) {
    try { localStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: session.canUse('audio') }); }
    catch { logEvent('permission-changée'); }
  }
  if (!localStream && (session.canUse('audio') || session.canUse('video'))) {
    try { localStream = await navigator.mediaDevices.getUserMedia({ audio: session.canUse('audio'), video: session.canUse('video') }); }
    catch { logEvent('permission-changée'); }
  }
  localStream?.getTracks().forEach(t => { pc.addTrack(t, localStream); t.onended = () => stopAll(false); });
  if (localStream) $('shareIndicator').classList.remove('hidden');
}
$('createOffer').onclick = async () => {
  session.requestSession(); logEvent('demande');
  newPeer(); wireData(pc.createDataChannel('sentinel'));
  const offer = await pc.createOffer(); await pc.setLocalDescription(offer); await waitIce();
  $('signalOut').value = encodeSignal({ type: 'offer', sdp: pc.localDescription.sdp });
  renderDashboard();
};
$('acceptSignal').onclick = async () => {
  const signal = decodeSignal($('signalIn').value);
  if (role === 'owner') {
    session.giveConsent($('consentCheck').checked,
      { screen: $('permScreen').checked, audio: $('permAudio').checked, video: $('permVideo').checked });
    logEvent('consentement');
    newPeer(); pc.ondatachannel = e => wireData(e.channel);
    await addLocalMedia();
    await pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
    const answer = await pc.createAnswer(); await pc.setLocalDescription(answer); await waitIce();
    $('signalOut').value = encodeSignal({ type: 'answer', sdp: pc.localDescription.sdp });
  } else {
    await pc.setRemoteDescription({ type: 'answer', sdp: signal.sdp });
  }
  renderDashboard();
};
$('sendChat').onclick = () => {
  const text = sanitizeMessage($('chatInput').value);
  if (dc?.readyState === 'open') dc.send(JSON.stringify({ type: 'chat', text }));
  $('chatLog').innerHTML += `<li>Vous : ${text}</li>`; $('chatInput').value = '';
};
function movePointer(x, y) {
  const p = $('pointer'); p.classList.remove('hidden');
  p.style.left = (x * 100) + '%'; p.style.top = (y * 100) + '%';
}
function drawAnnotation(x, y) {
  const c = $('annotations'), ctx = c.getContext('2d');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x * c.width, y * c.height, 18, 0, Math.PI * 2); ctx.stroke();
}
$('stage').addEventListener('click', e => {
  const r = $('stage').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  movePointer(x, y); drawAnnotation(x, y);
  if (dc?.readyState === 'open') {
    dc.send(JSON.stringify({ type: 'pointer', x, y }));
    dc.send(JSON.stringify({ type: 'annotation', x, y }));
  }
});
function stopAll(notify = true) {
  try { if (notify && dc?.readyState === 'open') dc.send(JSON.stringify({ type: 'disconnect' })); } catch {}
  localStream?.getTracks().forEach(t => t.stop()); localStream = null;
  pc?.close(); pc = null; dc = null;
  $('remoteVideo').srcObject = null;
  $('shareIndicator').classList.add('hidden');
  if (session.phase !== 'ended') { session.disconnect(); logEvent('déconnexion'); }
  renderDashboard();
}
$('disconnectBtn').onclick = () => stopAll(true);
$('analyzeBtn').onclick = () => {
  const a = analyzeEvents(events);
  $('alertCount').textContent = a.alerts.filter(x => x.level !== 'info').length;
  $('reportOut').textContent = JSON.stringify(a, null, 2);
};
$('reportBtn').onclick = () => {
  $('reportOut').textContent = JSON.stringify(buildReport(registry, events), null, 2);
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
renderDashboard(); renderDiagnostics(); renderAudit();
