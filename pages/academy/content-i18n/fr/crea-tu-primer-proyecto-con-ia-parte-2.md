---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Créer ton premier projet avec l'intelligence artificielle (2/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- desarrollo-web
- html
- css
- javascript
- termux
- github
- render
- api
- google-cloud
- cli
- copiloto
- humanidades-digitales
---

<div align="justify">

# Créer ton premier projet avec l'intelligence artificielle — partie 2 sur 4

*Suite de : « Créer ton premier projet avec l'intelligence artificielle (1/4) ».*

## Étape 3 — Crée la structure de ta première application

### Objectif

Créer les fichiers de base d'un site web.

Nous utiliserons trois technologies :

- HTML ;
- CSS ;
- JavaScript.

Tu n'as pas besoin de les apprendre complètement avant de les utiliser.

Nous allons les apprendre tout en construisant.

### Actions

Dans le dossier du projet, crée :

```text
mi-proyecto/
├── index.html
├── style.css
└── script.js
```

Chaque fichier aura une fonction différente.

**HTML**

Définit la structure et les contenus de la page.

**CSS**

Définit la façon dont elle se présente visuellement.

**JavaScript**

Permet d'ajouter du comportement et de l'interaction.

Nous pouvons l'imaginer ainsi :

```text
HTML
↓
structure

CSS
↓
apparence

JavaScript
↓
comportement
```

### Prompt d'apprentissage

```text
Je crée mon premier site web.

Je veux utiliser trois fichiers :

index.html
style.css
script.js

Explique-moi quelle fonction remplit chacun d'eux et comment ils sont liés entre eux.

Ensuite, aide-moi à créer une version minimale de chaque fichier pour que je puisse ouvrir le site dans un navigateur.

Je veux que le code soit court, clair et facile à réviser.

Inclus de brefs commentaires dans les parties importantes du code pour expliquer ce que fait chaque bloc.

N'ajoute pas de fonctionnalités inutiles.

Je veux comprendre ce que nous construisons avant de continuer.
```

### Résultat

Tu as déjà la structure de base d'une application web.

Elle est encore très simple.

C'est exactement ce que nous voulons.

---

## Étape 4 — Fais fonctionner ta première page

### Objectif

Voir comment une idée écrite devient quelque chose de visible.

Nous allons maintenant transformer la structure initiale en une page.

### Actions

1. Ouvre `index.html`.
2. Ajoute le contenu de ton projet.
3. Relie `style.css`.
4. Relie `script.js`.
5. Ouvre la page dans un navigateur.
6. Observe le résultat.
7. Change une partie.
8. Ouvre-la à nouveau.
9. Vérifie ce qui a changé.

À ce moment, il se passe quelque chose d'important.

Le code cesse d'être un texte abstrait.

Il commence à produire un résultat.

Tu peux changer un mot et le voir apparaître.

Tu peux modifier un style et observer comment la page change.

Tu peux ajouter une interaction et vérifier comment elle répond.

### Prompt d'apprentissage

```text
Je veux transformer mon idée en une première page web fonctionnelle.

Mon projet est :

[DESCRIPTION DU PROJET]

Aide-moi à implémenter seulement une première version minimale.

Je veux travailler avec :

index.html
style.css
script.js

Donne-moi le code nécessaire pour chaque fichier séparément.

Le code doit être :

· court ;
· simple ;
· modulaire ;
· facile à lire ;
· facile à modifier ;
· facile à réviser par une autre intelligence artificielle.

Inclus de brefs commentaires pour expliquer les blocs importants.

N'ajoute pas de fonctionnalités dont je n'ai pas encore besoin.

Ensuite, explique-moi comment tester la page et ce que je devrais observer.
```

### Résultat

Ta première application fonctionne en local.

C'est un moment important :

tu n'es plus seulement en train d'utiliser la technologie. Tu construis avec elle.

---

## Étape 5 — Enregistre ta première version avec Git

### Objectif

Apprendre à conserver l'histoire de notre projet.

À partir de maintenant, nous allons partir du principe que tout changement peut produire un problème.

C'est pourquoi nous devons pouvoir revenir en arrière.

Git nous permet d'enregistrer des versions.

### Actions

1. Initialise Git dans le projet.
2. Vérifie quels fichiers il reconnaît.
3. Enregistre la première version.
4. Modifie le projet.
5. Vérifie ce qui a changé.
6. Enregistre une nouvelle version.
7. Observe la différence entre les deux.

Le principe est simple :

```text
changement
↓
vérification
↓
version
↓
nouveau changement
↓
nouvelle version
```

Cela permet d'expérimenter sans avoir l'impression que chaque modification détruit ce qui précède.

### Prompt d'apprentissage

```text
Je travaille sur mon premier projet et je veux apprendre Git à partir de zéro.

J'utilise Termux.

Je veux :

1. initialiser Git ;
2. vérifier l'état du projet ;
3. enregistrer ma première version ;
4. modifier un fichier ;
5. vérifier ce qui a changé ;
6. enregistrer une deuxième version.

Donne-moi les commandes une par une.

Explique-moi ce que signifie chaque commande et ce que je devrais observer après l'avoir exécutée.

Je ne veux pas mémoriser des commandes.

Je veux comprendre quel problème Git résout et pourquoi chaque étape est nécessaire.
```

### Résultat

Ton projet a maintenant une mémoire.

Tu peux expérimenter en sachant qu'il existe un historique des changements.

---

## Étape 6 — Envoie le projet sur GitHub

### Objectif

Enregistrer le projet dans un dépôt distant et apprendre à travailler avec lui.

Git et GitHub ne sont pas la même chose.

Git enregistre l'histoire du projet.

GitHub permet d'héberger et de partager ce dépôt.

Nous pouvons le représenter ainsi :

```text
ton appareil
↓
Git
↓
GitHub
```

### Actions

1. Crée un dépôt sur GitHub.
2. Connecte ton projet local à ce dépôt.
3. Fais le premier push.
4. Vérifie que les fichiers apparaissent sur GitHub.
5. Fais une modification en local.
6. Enregistre le changement avec Git.
7. Envoie-le à nouveau.
8. Vérifie que GitHub reflète la nouvelle version.

### Prompt d'apprentissage

```text
Je veux apprendre à utiliser GitHub pour sauvegarder mon premier projet.

J'ai un projet local dans Termux et je le gère déjà avec Git.

Je veux apprendre à :

1. créer un dépôt sur GitHub ;
2. le connecter à mon projet local ;
3. faire le premier push ;
4. vérifier que les fichiers sont bien arrivés ;
5. modifier le projet ;
6. créer une nouvelle version ;
7. l'envoyer de nouveau sur GitHub.

Explique-moi chaque étape de manière simple.

Quand j'aurai besoin d'utiliser le terminal, donne-moi la commande exacte.

Ne suppose pas que je connais GitHub.

S'il existe entre Git et GitHub une différence importante pour comprendre le processus, explique-la brièvement.
```

### Résultat

Ton projet a maintenant une copie distante et versionnée.

Cela signifie que tu peux travailler avec plus de sécurité.

---

## Étape 7 — Publie ton site avec Render

### Objectif

Transformer le projet qui fonctionne sur notre appareil en un site accessible depuis Internet.

Nous utiliserons Render comme exemple. D'autres plateformes, comme Vercel, fonctionnent selon la même logique : elles se connectent à un dépôt GitHub et publient ce qu'il contient.

Jusqu'à présent :

```text
idée
↓
code
↓
Git
↓
GitHub
```

Maintenant, nous ajoutons :

```text
GitHub
↓
Render
↓
Internet
```

### Actions

1. Crée ou ouvre un compte sur Render.
2. Connecte GitHub.
3. Sélectionne le dépôt.
4. Configure le service nécessaire.
5. Réalise le premier déploiement.
6. Attends la fin de la construction.
7. Ouvre l'URL fournie par Render.
8. Vérifie que ton site fonctionne depuis Internet.

Il existe maintenant une différence fondamentale.

Tu n'as plus seulement :

« un dossier avec des fichiers ».

Tu as :

une application que d'autres personnes peuvent visiter.

### Prompt d'apprentissage

```text
Je veux publier mon premier site web en utilisant GitHub et Render.

Actuellement, mon projet :

· fonctionne localement ;
· est enregistré avec Git ;
· est hébergé sur GitHub.

Je veux le connecter à Render et obtenir une URL publique.

Agis comme mon instructeur de déploiement.

Explique-moi :

1. ce que signifie déployer une application ;
2. quelle relation existe entre GitHub et Render ;
3. de quel type de service j'ai besoin pour mon projet ;
4. quelle configuration je dois utiliser ;
5. comment vérifier si le déploiement a fonctionné ;
6. comment interpréter les erreurs si le déploiement échoue.

Je veux avancer pas à pas.

Ne me donne pas d'instructions qui dépendent de configurations que nous n'avons pas encore vérifiées.
```

### Résultat

Ta première application est disponible sur Internet.

C'est un autre saut conceptuel :

```text
code
↓
serveur
↓
Internet
↓
utilisateur
```

---

*Suite dans : « Créer ton premier projet avec l'intelligence artificielle (3/4) ».*

</div>
