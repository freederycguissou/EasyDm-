# EasyDM V3 — NEXEURA GUISSOULabs

EasyDM aide à comprendre un message et à préparer cinq réponses possibles. Les propositions restent des brouillons : l’utilisateur choisit, relit et envoie lui-même.

## Nouveautés V3
- Signature d’écriture : profil et exemples enregistrés localement sur l’appareil.
- Choix de langue et de mélange linguistique, sans inventer d’expressions locales.
- Cinq propositions distinctes et bouton « Reformuler ».
- Centre de confidentialité pour effacer les préférences locales.
- Capture d’écran, copie des réponses, tutoriel et PWA conservés.
- Styles Mystérieux, Aura_B et Sombre préservés.

## Déploiement Vercel
1. Remplace les fichiers du dépôt par le contenu de cette archive.
2. Dans Vercel → Settings → Environment Variables, configure `GEMINI_API_KEY` et `GEMINI_MODEL` (valeur par défaut : `gemini-3.8-flash`, à adapter à un modèle disponible dans ton compte).
3. Redéploie le projet.
4. Ouvre le site Vercel. Le cache PWA a été versionné en V3. Si nécessaire, efface les données du site dans le navigateur.

Ne place jamais la clé Gemini dans les fichiers publics. Le profil est stocké dans le navigateur ; le message et l’image sélectionnés sont transmis au serveur pour la génération. Évite de partager des données sensibles ou des conversations privées sans autorisation.

L’aperçu statique Acode affiche l’interface mais ne lance pas la fonction API. Pour générer les réponses, utilise le site déployé sur Vercel.
