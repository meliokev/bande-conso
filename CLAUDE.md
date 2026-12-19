# bande-conso

Plugin (mod) Claude Code : une bande au-dessus de la case de saisie avec des ronds colorés
pour le contexte, le quota de la session de 5 h et le quota de la semaine.

**Dépôt public** : rien de personnel ni de secret dans le code, les commits ou les issues.

## Structure
- `.claude-plugin/plugin.json` : nom, version, description du plugin
- `.claude-plugin/marketplace.json` : permet l'installation avec `--marketplace meliokev/bande-conso`
- `hooks/hooks.json` : déclare le module chargé (`register.tsx`)
- `hooks/register.tsx` : lecture de la consommation et affichage de la bande
- `hooks/band.test.tsx` : test d'affichage sur chaque surface (terminal, desktop, vscode, mobile)
- `types/index.d.ts` : type `Conso`

## Règles
- Seuils de couleur : vert sous 60 %, orange jusqu'à 84 %, rouge à partir de 85 %. Les garder identiques dans `register.tsx` et le README.
- Pour toute modification du plugin, utiliser le skill `plugin-authoring`.
- Mettre à jour le test quand l'affichage change, et monter la version dans `plugin.json` à chaque changement publié.
