# SENTINEL X — futurs tests iPhone et Android

Non testé sur vrais téléphones à ce jour. À tester seulement après hébergement HTTPS autorisé par Broklin (aucune publication sans son accord).

## Préparation
- iPhone Safari + Android Chrome, même Wi-Fi puis réseaux différents.
- Aucun compte réel, aucun mot de passe, aucune donnée privée pendant les tests.

## Scénarios
1. Ouvrir la PWA, installer sur écran d'accueil (iPhone : Partager → Sur l'écran d'accueil).
2. Créer un code temporaire, vérifier expiration et usage unique.
3. Propriétaire refuse : aucune connexion, événement dans l'audit.
4. Propriétaire accepte écran seul, puis audio seul, puis vidéo : permissions séparées.
5. Indicateur de partage visible, arrêt immédiat des deux côtés.
6. Messages, pointeur, annotations pendant la session.
7. Déconnexion, révocation, désassociation : reconnexion impossible sans nouveau code.
8. Diagnostic autorisé : batterie/réseau/version si le navigateur les expose.
9. Écran verrouillé, app en arrière-plan, perte réseau : session coupée proprement, aucun accès caché.
10. Vérifier qu'aucun enregistrement, message, photo ou fichier n'est récupéré.

## Limites attendues
- iOS interdit le contrôle à distance de l'iPhone ; partage d'écran Safari très limité.
- Contrôle tactile Android impossible depuis le navigateur iPhone sans app native Android + accessibilité acceptée par le propriétaire.
- Accès permanent sans geste du propriétaire impossible légalement.
