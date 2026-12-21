// SENTINEL X — logique pure testable, aucun réseau, aucune donnée privée.
// Réutilise et étend la base assistance-distance (consentement, codes, signalisation).
export function generateSessionCode(random = Math.random) {
  return String(Math.floor(100000 + random() * 900000));
}
export function isValidSessionCode(code) { return /^[0-9]{6}$/.test(String(code || '')); }

export class SessionState {
  constructor(role) {
    this.role = role; this.phase = 'idle'; this.consent = false; this.history = [];
    this.permissions = { screen: false, audio: false, video: false };
  }
  log(event) { this.history.push({ event, at: new Date().toISOString() }); }
  requestSession() {
    if (this.phase !== 'idle') throw new Error('Session déjà en cours');
    this.phase = 'waiting'; this.log('demande');
  }
  giveConsent(explicit, permissions = {}) {
    if (this.role !== 'owner') throw new Error('Seul le propriétaire peut consentir');
    if (explicit !== true) throw new Error('Consentement explicite requis');
    this.consent = true; this.phase = 'consent';
    this.permissions = { screen: !!permissions.screen, audio: !!permissions.audio, video: !!permissions.video };
    this.log('consentement');
  }
  canShareScreen() { return this.role === 'owner' && this.consent && this.phase === 'consent' && this.permissions.screen; }
  canUse(kind) { return this.consent && !!this.permissions[kind]; }
  revokePermission(kind) {
    if (!(kind in this.permissions)) throw new Error('Permission inconnue');
    this.permissions[kind] = false; this.log('permission-révoquée:' + kind);
  }
  connected() {
    if (this.role === 'owner' && !this.consent) throw new Error('Connexion sans consentement interdite');
    this.phase = 'connected'; this.log('connecté');
  }
  disconnect() {
    this.phase = 'ended'; this.consent = false;
    this.permissions = { screen: false, audio: false, video: false };
    this.log('déconnexion');
  }
}

export function encodeSignal(obj) { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))); }
export function decodeSignal(text) {
  const obj = JSON.parse(decodeURIComponent(escape(atob(String(text).trim()))));
  if (!obj || !['offer', 'answer'].includes(obj.type) || typeof obj.sdp !== 'string')
    throw new Error('Code de connexion invalide');
  return obj;
}
export function sanitizeMessage(text) { return String(text || '').slice(0, 500); }
export function sanitizeName(text) { return String(text || '').replace(/[<>"']/g, '').slice(0, 40).trim(); }

// --- Registre multi-appareils local (noms choisis par l'utilisateur, aucun identifiant matériel) ---
export class DeviceRegistry {
  constructor() { this.devices = new Map(); this.audit = []; }
  log(event, deviceId = null) { this.audit.push({ event, deviceId, at: new Date().toISOString() }); }
  pair(name, code, now = Date.now()) {
    const clean = sanitizeName(name);
    if (!clean) throw new Error('Nom d’appareil requis');
    if (!isValidSessionCode(code)) throw new Error('Code de jumelage invalide');
    const id = 'dev-' + code + '-' + this.devices.size;
    const device = { id, name: clean, status: 'associé', pairedAt: new Date(now).toISOString(),
      permissions: { screen: false, audio: false, video: false }, lastSeen: null };
    this.devices.set(id, device); this.log('association', id);
    return device;
  }
  setStatus(id, status) {
    const d = this.devices.get(id); if (!d) throw new Error('Appareil inconnu');
    if (!['associé', 'connecté', 'déconnecté', 'révoqué'].includes(status)) throw new Error('Statut invalide');
    d.status = status; if (status === 'connecté') d.lastSeen = new Date().toISOString();
    this.log('statut:' + status, id); return d;
  }
  revoke(id) {
    const d = this.devices.get(id); if (!d) throw new Error('Appareil inconnu');
    d.status = 'révoqué'; d.permissions = { screen: false, audio: false, video: false };
    this.log('révocation', id); return d;
  }
  remove(id) { const ok = this.devices.delete(id); if (ok) this.log('désassociation', id); return ok; }
  list() { return [...this.devices.values()]; }
  securityScore() {
    const list = this.list(); if (!list.length) return 100;
    const revoked = list.filter(d => d.status === 'révoqué').length;
    const sharing = list.filter(d => d.permissions.screen || d.permissions.video).length;
    return Math.max(0, 100 - revoked * 5 - sharing * 10);
  }
}

// --- Codes temporaires avec expiration ---
export class PairingCode {
  constructor(code, ttlMs = 10 * 60 * 1000, now = Date.now()) {
    if (!isValidSessionCode(code)) throw new Error('Code invalide');
    this.code = code; this.expiresAt = now + ttlMs; this.used = false;
  }
  isValid(now = Date.now()) { return !this.used && now < this.expiresAt; }
  consume(now = Date.now()) {
    if (!this.isValid(now)) throw new Error('Code expiré ou déjà utilisé');
    this.used = true; return true;
  }
}

// --- IA locale par règles transparentes (pas un modèle, aucune donnée envoyée) ---
export function analyzeEvents(events = []) {
  const alerts = [];
  const names = events.map(e => e.event || '');
  const count = n => names.filter(x => x === n).length;
  if (count('connexion-inconnue') > 0)
    alerts.push({ level: 'haute', code: 'connexion-inconnue',
      message: 'Connexion inconnue détectée dans les événements autorisés.',
      action: 'Vérifier l’appareil, révoquer son accès si ce n’est pas vous.' });
  if (count('permission-changée') >= 3)
    alerts.push({ level: 'moyenne', code: 'permissions-fréquentes',
      message: 'Changements de permissions fréquents.',
      action: 'Relire les autorisations écran/audio/vidéo et ne garder que le nécessaire.' });
  if (count('demande') >= 5 && count('consentement') === 0)
    alerts.push({ level: 'moyenne', code: 'demandes-sans-consentement',
      message: 'Plusieurs demandes sans consentement.',
      action: 'Ne pas accepter une demande que vous n’attendez pas.' });
  if (count('déconnexion') > 0 && count('connecté') === 0)
    alerts.push({ level: 'basse', code: 'déconnexion-sans-session',
      message: 'Déconnexion sans session connectée (peut être normal).',
      action: 'Aucune action si vous venez de fermer l’application.' });
  if (!alerts.length)
    alerts.push({ level: 'info', code: 'aucune-anomalie',
      message: 'Aucune anomalie dans les événements autorisés analysés.',
      action: 'Continuer à n’accepter que les demandes attendues.' });
  return { generatedAt: new Date().toISOString(), eventCount: events.length, alerts,
    note: 'Analyse locale par règles transparentes, pas un modèle IA entraîné, aucune donnée envoyée.' };
}

export function buildReport(registry, events = []) {
  const analysis = analyzeEvents(events);
  return {
    title: 'Rapport SENTINEL X',
    generatedAt: new Date().toISOString(),
    devices: registry.list().map(d => ({ name: d.name, status: d.status, permissions: { ...d.permissions } })),
    securityScore: registry.securityScore(),
    auditCount: registry.audit.length,
    analysis,
  };
}

// --- Diagnostic autorisé: uniquement ce que le navigateur expose avec permission ---
export function summarizeDiagnostics(raw = {}) {
  const out = {};
  if (typeof raw.batteryLevel === 'number') out.batterie = Math.round(raw.batteryLevel * 100) + ' %';
  if (typeof raw.charging === 'boolean') out.charge = raw.charging ? 'en charge' : 'sur batterie';
  if (raw.networkType) out.réseau = String(raw.networkType).slice(0, 20);
  if (typeof raw.online === 'boolean') out.enLigne = raw.online ? 'oui' : 'non';
  if (raw.platform) out.plateforme = String(raw.platform).slice(0, 40);
  if (raw.language) out.langue = String(raw.language).slice(0, 10);
  return out; // jamais d'identifiant matériel, jamais de localisation
}
