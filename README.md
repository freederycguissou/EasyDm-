# EasyDM V1.2 — version corrigée

EasyDM est une application web mobile qui aide à comprendre un message et à préparer cinq réponses possibles avec une explication pour chacune.

## Organisation du projet

- `index.html` : page principale
- `style.css` : styles de l'interface, chargé directement par `index.html`
- `app.js` : interactions de l'interface, chargé directement par `index.html`
- `manifest.webmanifest`, `icon.svg`, `sw.js` : installation PWA et cache hors ligne de l'interface
- `api/reply.js` : fonction serveur Vercel qui appelle Gemini

Les fichiers sont directement à la racine de cette archive : après extraction, ouvre ce dossier comme racine du projet dans Acode ou importe exactement ce dossier dans Vercel.

**Important :** l'aperçu local d'Acode sert à vérifier l'interface. Il ne lance pas `api/reply.js` et ne peut donc pas appeler Gemini. Pour générer des réponses, utilise le site déployé sur Vercel.

## Déploiement nécessaire pour utiliser Gemini

L'aperçu local Acode peut afficher l'interface, mais il ne lance pas la fonction serveur `api/reply.js`. Pour générer les réponses, le projet doit être déployé sur Vercel.

1. Dépose le dossier complet sur un dépôt Git privé ou importe-le dans Vercel.
2. Dans les paramètres du projet Vercel, ajoute les variables d'environnement :
   - `GEMINI_API_KEY` : ta nouvelle clé Gemini
   - `GEMINI_MODEL` : `gemini-3.8-flash`
3. Redéploie le projet après avoir ajouté les variables.
4. Ouvre l'adresse Vercel du projet et teste une demande.

Ne mets jamais la clé Gemini dans `app.js`, `index.html`, ni dans un dépôt public. Si une ancienne clé a été partagée dans une conversation, révoque-la et crée-en une nouvelle.

## Développement

Avec Node.js 20+ et Vercel CLI installés :

```bash
npm install -g vercel
vercel dev
```

## Fonctionnalités

- Message saisi manuellement ou capture d'écran
- Choix du destinataire
- De 1 à 3 tons
- Intention facultative
- Cinq propositions distinctes avec explications
- Copie d'une proposition
- Tutoriel interactif
- Interface responsive et installable comme PWA

L'application ne transmet aucun message à la place de l'utilisateur. Les propositions doivent être relues avant utilisation.
