# SENTINEL X — Dossier de commercialisation (préparation, 2026-12-21)

> **État réel : préparation seulement.** Base locale PWA testée automatiquement 13/13,
> rien publié, rien vendu, aucun client, aucun revenu, non testé sur vrais téléphones.
> Ce dossier ne présente pas une entreprise opérationnelle. Aucune dépense, publication
> ou vente sans autorisation explicite de Broklin. Aucun revenu promis.

## 1. Produit vendable (périmètre honnête)
Assistance mobile à distance **avec consentement explicite du propriétaire** :
partage d'écran/audio/vidéo quand le système l'autorise, guidage visuel,
annotations, diagnostic autorisé, journal d'audit sans contenu, révocation immédiate.
Limites à afficher dans toute offre : pas de contrôle tactile Android depuis un
navigateur iPhone sans app native Android + accessibilité du propriétaire ; iOS
interdit le contrôle à distance ; pas d'accès permanent sans geste du propriétaire ;
pas de surveillance cachée, jamais.

Positionnement : « aider un proche ou un client, en toute transparence » —
familles, indépendants, petites équipes support. Différenciation : consentement
visible, indicateur permanent, aucun enregistrement par défaut, audit transparent.

## 2. Architecture multi-clients évolutive (future, non construite)
```
PWA iPhone/Android ──HTTPS/WSS── Signalisation (codes temporaires, présence)
        │                              │
        └── WebRTC P2P chiffré DTLS-SRTP (média direct, TURN en relais si bloqué)
                                       │
API comptes/licences ── Base de données (tenants isolés) ── Facturation (webhooks)
```
- **Multi-tenant** : chaque client = tenant isolé ; données séparées par tenant,
  jamais de lecture croisée ; rôles : propriétaire du compte, administrateur,
  technicien/aidant, appareil supervisé, lecture seule (audit).
- **Comptes** : e-mail + passkey/WebAuthn prioritaire, MFA, sessions révocables,
  journal de connexion ; aucun mot de passe en clair, hachage fort si mot de passe.
- **Licences/abonnements** : droits calculés côté serveur (plan, sièges, appareils,
  sessions simultanées, rétention d'audit) ; essai limité dans le temps, jamais
  de carte exigée pour l'essai gratuit si Broklin le décide.
- **Facturation automatisable** : prestataire de paiement (à choisir, ex. Stripe)
  uniquement après validation ; webhooks signés, factures, TVA/OSS selon pays,
  remboursements et résiliation en libre-service ; aucun encaissement avant
  structure légale + compte de paiement au nom de Broklin.
- **Signalisation** : serveur léger WebSocket, codes temporaires usage unique,
  expiration courte, anti-abus (rate-limit, blocage d'IP abusive) ; le média reste
  P2P chiffré, le serveur ne voit ni écran ni audio.
- **TURN** : relais chiffré pour réseaux restrictifs ; coût proportionnel au trafic,
  à activer seulement avec budget validé (voir §6).
- **App native Android (option pro)** : assistance avec accessibilité activée par
  le propriétaire, Play Protect/conformité Google ; iOS : partage d'écran via
  ReplayKit dans une app native, jamais de contrôle.
- **Évolutivité** : stateless API, files pour e-mails/webhooks, sauvegardes chiffrées,
  supervision, environnements dev/test/prod séparés, secrets hors dépôt.

## 3. Offres et modèle économique (hypothèses à valider, rien promis)
| Offre | Cible | Limites proposées | Mensuel | Annuel (2 mois offerts) |
|---|---|---|---|---|
| Gratuit | découverte/famille | 2 appareils, sessions 15 min, audit 7 jours | 0 € | 0 € |
| Individuel | particulier | 5 appareils, sessions 60 min, audit 90 jours | 4,99 € | 49,90 € |
| Pro | indépendant/support | 25 appareils, 3 techniciens, audit 1 an, rapports | 14,99 €/technicien | 149,90 €/technicien |
| Entreprise | PME | appareils/sièges sur devis, SSO, rétention longue, SLA | dès 49 € | dès 490 € |

Scénarios arithmétiques étiquetés (pas des prévisions) : 100 clients Individuel =
499 €/mois de CA brut avant frais ; 1 000 clients mixtes à 9 € moyen = 9 000 €/mois ;
10 000 à 9 € = 90 000 €/mois. À déduire : TVA, frais de paiement (~1,5-3 % + fixe),
hébergement/TURN, support, taxes, remboursements. CA ≠ marge ≠ bénéfice net.
Validation prix obligatoire : entretiens utilisateurs + test de page d'offre avant
tout développement payant. Concurrence établie (AnyDesk, TeamViewer…) : ne pas
promettre de parité fonctionnelle.

## 4. Conformité
- **RGPD** : base légale consentement pour le partage ; minimisation (audit sans
  contenu) ; registre des traitements ; DPA avec sous-traitants ; hébergement UE
  prioritaire ; durée de conservation par plan ; droits accès/rectification/
  effacement/portabilité ; procédure suppression compte + données sous 30 jours ;
  notification de violation 72 h ; analyse d'impact (DPIA) avant lancement pro.
- **Consentement** : explicite, granulaire (écran/audio/vidéo séparés), révocable
  immédiatement, indicateur permanent, aucun accès caché caméra/micro.
- **Sécurité** : chiffrement transport + P2P, passkeys/MFA, révocation de sessions
  et d'appareils, journal d'audit, tests d'intrusion avant offre entreprise,
  politique de divulgation responsable, sauvegardes chiffrées testées.
- **Apple/Google** : pas de contournement des protections ; accessibilité Android
  uniquement pour assistance déclarée et consentie (politique Google stricte,
  revue possible) ; iOS pas de contrôle, ReplayKit seulement ; achats intégrés
  selon règles des stores si app native vendue via stores (commission à intégrer).
- **Documents** : brouillons `CGU-BROUILLON.md` et `CONFIDENTIALITE-BROUILLON.md`
  joints — **à valider par un juriste avant toute vente**, mentions légales,
  droit de rétractation consommateurs, TVA/OSS, accessibilité.

## 5. Plan de lancement international (étapes, portes d'autorisation)
1. **Validation** (0 €) : tests vrais téléphones iPhone/Android, 10 entretiens,
   page de présentation sans vente, liste d'attente.
2. **Bêta fermée gratuite** : hébergement HTTPS + signalisation minimale,
   consentement + audit, retours mesurés ; porte : accord Broklin avant publication.
3. **Pilote Pro** : 5-10 indépendants, prix test, support manuel, mesures
   (sessions réussies, échecs réseau/TURN, satisfaction).
4. **Lancement payant** : structure légale, paiement, CGU validées, RGPD complet,
   support et statut de service ; porte : accord Broklin avant première vente.
5. **International** : EN d'abord, puis ES/AR ; prix localisés, TVA/OSS,
   support fuseaux horaires, conformité par pays avant ouverture.
Chaque étape : critères de passage mesurés, arrêt si consentement/sécurité non prouvés.

## 6. Risques et coûts futurs (à budgéter avant engagement)
- **TURN/bande passante** : poste variable principal si beaucoup de sessions vidéo ;
  estimer par session-heure relayée, plafonds par plan.
- **Signalisation/hébergement/base de données** : faible au départ, croît avec tenants.
- **Support** : temps humain, premier coût caché ; FAQ + diagnostic automatique d'abord.
- **Conformité/juridique** : juriste, DPIA, éventuel DPO, audits sécurité entreprise.
- **Stores** : comptes développeur payants Apple/Google + commissions si IAP.
- **Risques** : abus (arnaques d'assistance) → anti-abus, avertissements, blocages ;
  rejet store accessibilité ; concurrence géante ; échecs réseau sans TURN ;
  responsabilité en cas d'incident → assurance RC pro à étudier avant vente.
Aucun de ces coûts n'est engagé : budget actuel 0 €, décision Broklin à chaque porte.

## 7. Prochaine décision (une seule)
Valider le périmètre bêta gratuite et les tests sur vrais téléphones, ou mettre
SENTINEL X en pause. Rien n'est publié, vendu ni dépensé à ce stade.
