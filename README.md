# SENTINEL X — Centre de contrôle et d’assistance mobile

PWA française, mode sombre, pensée iPhone, budget 0 €, **consentement explicite obligatoire**.
Aucune surveillance clandestine, aucun contournement iOS/Android, aucune caméra/micro caché,
aucun vol de messages/photos/mots de passe/fichiers, aucun enregistrement automatique.

## Architecture
- **PWA statique** HTML/CSS/JS, aucun serveur payant, aucun compte, stockage local seulement.
- **WebRTC pair-à-pair** (DTLS-SRTP) : écran/audio/vidéo seulement si le propriétaire coche
  chaque permission et si le navigateur + le système l’autorisent ; canal de données pour
  messages, pointeur distant et annotations.
- **Signalisation manuelle par codes copiés-collés** : aucun serveur de signalisation à payer.
  Limite honnête : échange de 2 codes longs ; STUN public Google utilisé, **aucun TURN**
  (certains réseaux bloqueront la connexion directe — infrastructure supplémentaire requise).
- **Centre de contrôle local** : registre multi-appareils (noms choisis par l’utilisateur),
  codes temporaires à usage unique avec expiration, statuts, révocation, désassociation,
  score de sécurité local, journal d’audit (événement + heure, aucun contenu).
- **IA locale par règles transparentes** : analyse des seuls événements autorisés de
  l’application (connexion inconnue, permissions fréquentes, demandes sans consentement),
  alertes + actions proposées, rapport. **Pas un modèle IA entraîné, aucune donnée envoyée.**
- **Diagnostic autorisé** : batterie/charge/réseau/en ligne/plateforme/langue uniquement
  si le navigateur les expose. Jamais d’identifiant matériel, jamais de localisation.

## Installation depuis iPhone
1. Héberger en HTTPS (WebRTC exige contexte sécurisé) — **seulement après accord de Broklin**
   pour toute publication (ex. GitHub Pages). En local : `python3 -m http.server` puis localhost.
2. Safari → Partager → « Sur l’écran d’accueil ».
3. Aidant : « Je suis l’aidant » → « Créer ma demande » → envoyer le code au propriétaire.
4. Propriétaire : « Je suis le propriétaire » → coller le code → cocher consentement +
   permissions voulues → « Valider / accepter » → renvoyer le code-réponse.
5. Aidant : coller la réponse → « Valider ». Indicateur rouge visible pendant tout partage.
6. « Déconnecter immédiatement » coupe tout des deux côtés et révoque les permissions.

## Limites réelles (honnête)
- **Contrôle tactile Android depuis navigateur iPhone : impossible** sans app native Android
  + service d’accessibilité activé par le propriétaire.
- **iOS interdit le contrôle à distance de l’iPhone** ; partage d’écran Safari très limité.
- **Accès permanent sans geste du propriétaire : impossible légalement** ; Android peut
  redemander l’acceptation du partage d’écran à chaque session.
- Détection d’appareil compromis, surveillance d’événements système, authentification forte
  type passkey serveur : **infrastructure supplémentaire requise**, non incluses, non prétendues.
- **Non testé sur vrais téléphones** : tests automatisés de logique + service local seulement.

## GitHub
Dépôt `assistance-distance` inexistant au 2026-12-21 (audit précédent) : aucun push, aucune
branche, aucun `main` touché, aucune Pages publiée. Geste unique de Broklin : créer le dépôt
vide exact `assistance-distance` (sans README), le sélectionner dans l’app GitHub de Muse,
sauvegarder, dire « fait ». Ensuite seulement : push sur branche séparée, sans Pages sans accord.

## Tests
```bash
node --test tests/*.test.js
node --check app.js && node --check logic.js && node --check sw.js
```
