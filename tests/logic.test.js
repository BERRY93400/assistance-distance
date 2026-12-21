import test from 'node:test';
import assert from 'node:assert/strict';
import { SessionState, generateSessionCode, isValidSessionCode, encodeSignal, decodeSignal,
  sanitizeMessage, sanitizeName, DeviceRegistry, PairingCode, analyzeEvents, buildReport,
  summarizeDiagnostics } from '../logic.js';
globalThis.btoa = s => Buffer.from(s, 'binary').toString('base64');
globalThis.atob = s => Buffer.from(s, 'base64').toString('binary');

test('code session 6 chiffres', () => {
  assert.equal(isValidSessionCode(generateSessionCode(() => 0.5)), true);
  assert.equal(isValidSessionCode('12345'), false);
});
test('pas de partage sans consentement explicite + permissions', () => {
  const s = new SessionState('owner');
  assert.equal(s.canShareScreen(), false);
  assert.throws(() => s.giveConsent(false), /explicite/);
  s.giveConsent(true, { screen: true, audio: true, video: false });
  assert.equal(s.canShareScreen(), true);
  assert.equal(s.canUse('video'), false);
  s.revokePermission('screen');
  assert.equal(s.canShareScreen(), false);
});
test('aidant ne consent pas à la place du propriétaire', () => {
  assert.throws(() => new SessionState('helper').giveConsent(true), /propriétaire/);
});
test('connexion sans consentement interdite, déconnexion révoque tout', () => {
  const s = new SessionState('owner');
  assert.throws(() => s.connected(), /consentement/);
  s.giveConsent(true, { screen: true, audio: true, video: true });
  s.connected(); s.disconnect();
  assert.equal(s.consent, false);
  assert.deepEqual(s.permissions, { screen: false, audio: false, video: false });
});
test('historique sans contenu privé', () => {
  const s = new SessionState('owner'); s.giveConsent(true);
  for (const h of s.history) assert.deepEqual(Object.keys(h).sort(), ['at', 'event']);
});
test('signal aller-retour et rejet invalide', () => {
  const c = encodeSignal({ type: 'offer', sdp: 'v=0' });
  assert.deepEqual(decodeSignal(c), { type: 'offer', sdp: 'v=0' });
  assert.throws(() => decodeSignal(encodeSignal({ type: 'hack', sdp: 'x' })), /invalide/);
});
test('messages et noms bornés/nettoyés', () => {
  assert.equal(sanitizeMessage('x'.repeat(999)).length, 500);
  assert.equal(sanitizeName('<script>Tel</script>'), 'scriptTel/script');
});
test('registre multi-appareils: association, statut, révocation, désassociation', () => {
  const r = new DeviceRegistry();
  const d = r.pair('Android famille', '123456');
  assert.equal(r.list().length, 1);
  r.setStatus(d.id, 'connecté'); assert.equal(d.status, 'connecté');
  r.revoke(d.id);
  assert.equal(d.status, 'révoqué');
  assert.deepEqual(d.permissions, { screen: false, audio: false, video: false });
  assert.throws(() => r.pair('', '123456'), /Nom/);
  assert.throws(() => r.pair('X', 'abc'), /invalide/);
  assert.equal(r.remove(d.id), true);
  assert.ok(r.audit.length >= 4);
});
test('code temporaire expire et usage unique', () => {
  const p = new PairingCode('654321', 1000, 0);
  assert.equal(p.isValid(500), true);
  assert.equal(p.consume(500), true);
  assert.throws(() => p.consume(600), /expiré/);
  assert.equal(new PairingCode('111111', 1000, 0).isValid(2000), false);
});
test('IA locale règles: connexion inconnue = alerte haute', () => {
  const a = analyzeEvents([{ event: 'connexion-inconnue' }]);
  assert.equal(a.alerts[0].level, 'haute');
  assert.match(a.note, /règles transparentes/);
});
test('IA locale: aucune anomalie si événements normaux', () => {
  const a = analyzeEvents([{ event: 'demande' }, { event: 'consentement' }, { event: 'connecté' }]);
  assert.equal(a.alerts[0].code, 'aucune-anomalie');
});
test('rapport sans données privées, score sécurité borné', () => {
  const r = new DeviceRegistry(); r.pair('iPhone', '222222');
  const rep = buildReport(r, []);
  assert.equal(rep.devices[0].name, 'iPhone');
  assert.ok(rep.securityScore >= 0 && rep.securityScore <= 100);
  assert.equal(JSON.stringify(rep).includes('222222'), false);
});
test('diagnostic autorisé sans identifiant ni localisation', () => {
  const d = summarizeDiagnostics({ batteryLevel: 0.5, charging: true, online: true, platform: 'iPhone' });
  assert.equal(d.batterie, '50 %');
  assert.equal('localisation' in d, false);
});
