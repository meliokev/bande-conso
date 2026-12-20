# panneau-contexte

Mod Claude Code : ouvre un panneau « Activité » à côté de la conversation, avec une carte **Contexte** comme celle de Claude Desktop :

- le pourcentage de contexte utilisé et les tokens utilisés / maximum (ex. `10 % utilisé — 99.8k / 1M`) ;
- une barre colorée, une couleur par catégorie ;
- le détail par catégorie : Messages, MCP tools, System tools, System prompt, Skills, MCP server instructions, Custom agents, Memory files, Autocompact buffer, Free space ;
- les outils chargés à la demande (« deferred »), puis le nombre d'outils MCP.

La carte se met à jour après chaque tour. Le comptage est l'estimation locale de `/context` : aucun appel réseau, aucun coût.
Le panneau s'ouvre tout seul au début de chaque session ; la commande `/contexte` le rouvre.

## Installation (toutes les sessions)

Dans un terminal Claude Code :

```
/plugin install panneau-contexte --marketplace meliokev/bande-conso
```

Répondre `y` pour ajouter la marketplace, puis choisir la portée « user » pour l'avoir dans toutes les sessions.

Dans l'app de bureau : bouton + à côté de la zone de saisie → Plugins → Add marketplace `meliokev/bande-conso` → Add plugin.
