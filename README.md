# Notre 2026 🥟

Récap façon « story » de notre année (messages, reels, emojis, photos…).

**Vie privée** : les stats sont calculées en local (`npm run data`) dans `data/recap.local.json` (**jamais commité**), puis chiffrées (`npm run encrypt`, PBKDF2-SHA256 600k + AES-256-GCM) dans `data/recap.enc.json`. Le site ne contient que ce chiffré ; la phrase secrète le déchiffre dans le navigateur.

## Mettre à jour
1. `npm run data` → relire / éditer `data/recap.local.json` (`featured`, `quote`, `letter`).
2. Aperçu local : `npm run serve` puis http://localhost:8083/?local
3. `npm run encrypt` (phrase secrète) → commit **uniquement** `data/recap.enc.json`.
4. Indice affiché sur l'écran d'accueil : `data/hint.txt`.
5. Incrémenter `VERSION` dans `sw.js`.
