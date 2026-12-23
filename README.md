# bande-conso

Un panneau « Conso » dans la colonne de droite de Claude Code (onglet à côté de Environnement et Modifications ; commande `/conso` pour le rouvrir) : de petits ronds colorés avec le pourcentage utilisé du contexte (avec le détail en tokens), du quota de la session de 5 h et du quota de la semaine. Vert sous 60 %, orange jusqu'à 84 %, rouge à partir de 85 %. Mise à jour toutes les 5 secondes, après chaque outil et à chaque fin de réponse.

## Installation

À l'invite d'une session Claude Code :

```
/plugin install bande-conso --marketplace meliokev/bande-conso
```

Répondre `y` pour ajouter la marketplace, puis choisir la portée (utilisateur pour toutes les sessions).

Depuis un terminal :

```bash
claude plugin install bande-conso --marketplace meliokev/bande-conso
```
