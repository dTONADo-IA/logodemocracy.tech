---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Créer avec l'IA : du texte au projet (3/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- programacion
- codigo
- algoritmos
- proyectos
- colaboracion
- documentacion
- humanidades-digitales
---

<div align="justify">

# Créer avec l'IA : du texte au projet — partie 3 sur 4

*Suite de : « Créer avec l'IA : du texte au projet (2/4) ».*

## Tester avant de continuer

Une erreur courante consiste à construire beaucoup de choses avant de vérifier si les premières fonctionnent.

Mieux vaut utiliser des cycles courts :

```text
construire
   ↓
tester
   ↓
observer
   ↓
corriger
   ↓
tester à nouveau
```

Par exemple :

> « D'abord, faisons fonctionner le bouton. »

Ensuite :

> « Maintenant, faisons-lui envoyer les données. »

Ensuite :

> « Maintenant, affichons la réponse. »

Ensuite :

> « Maintenant, ajoutons la gestion des erreurs. »

Chaque étape ajoute de la complexité de façon maîtrisée.

## Les erreurs font partie du développement

Quand apparaît :

`404`

cela ne signifie pas simplement :

> « Quelque chose s'est mal passé. »

Cela signifie que nous avons une information.

Nous pouvons demander :

> « Que signifie ce 404 dans ce contexte ? »

Si apparaît :

`500`

nous pouvons demander :

> « Quelle partie du serveur a produit cette erreur ? »

Si apparaît :

`SyntaxError`

nous pouvons demander :

> « Quelle partie du code a un problème de syntaxe ? »

L'IA peut nous aider à interpréter ces messages.

Mais nous devons apprendre à fournir le contexte adéquat :

1. ce que nous essayions de faire ;
2. quelle commande nous avons exécutée ;
3. ce qui s'est passé ;
4. quelle erreur est apparue ;
5. quel code est concerné.

La qualité de l'aide dépend en grande partie de la qualité du contexte.

## Demander du code à une IA de façon utile

Une demande vague peut produire une réponse vague.

Au lieu de :

> « Fais-moi une application. »

nous pouvons dire :

> « Je veux construire une application web simple. L'utilisateur doit pouvoir charger un document, l'envoyer à un backend et recevoir une réponse générée par un modèle d'IA. Je veux d'abord définir l'architecture. N'écris pas encore de code. »

Ensuite :

> « Maintenant, propose la structure des fichiers. »

Ensuite :

> « Maintenant, définis le contrat entre frontend et backend. »

Ensuite :

> « Maintenant, génère seulement le fichier app.js. »

Ensuite :

> « Explique-moi ce que fait chaque bloc avant de continuer. »

L'IA cesse d'être seulement un générateur.

Elle devient une partenaire de construction.

## Le prompt comme instruction de travail

À ce stade, nous pouvons mieux comprendre ce qu'est un bon prompt.

Ce n'est pas nécessairement une phrase ingénieuse.

Ce peut être un document de travail.

Par exemple :

```text
RÔLE :
Agis en tant que développeur frontend.

OBJECTIF :
Implémenter le bouton "Approfondir".

CONTEXTE :
Le document actif est déjà chargé dans l'application.

CONTRAT :
Le backend reçoit { text, userId }.

RESTRICTIONS :
Ne pas modifier le système de sélection de fichiers.

TÂCHE :
Modifier uniquement archive.js.

RÉSULTAT ATTENDU :
Au clic sur "Approfondir", utiliser automatiquement
le document actuellement chargé.

AVANT D'ÉCRIRE :
Explique ce que tu vas modifier.
```

Ce type d'instruction réduit l'ambiguïté.

L'IA reçoit :

- un rôle ;
- un objectif ;
- un contexte ;
- un contrat ;
- des contraintes ;
- une tâche ;
- un résultat attendu.

Cela ressemble beaucoup plus à un ordre de travail qu'à une question.

## Du grand projet à l'étape suivante

Un projet peut être énorme.

Mais l'action suivante peut être petite.

Nous pouvons avoir pour objectif :

> « Construire une plateforme éducative. »

Mais l'étape suivante peut être :

> « Créer une page qui affiche le titre du cours. »

Ensuite :

> « Ajouter une liste de documents. »

Ensuite :

> « Permettre d'ouvrir un document. »

Ensuite :

> « Ajouter le bouton Approfondir. »

Ensuite :

> « Relier le bouton au backend. »

Le développement apparaît comme une succession de petites étapes.

Cela réduit la sensation d'être face à une montagne infranchissable.

## L'IA peut construire, mais c'est à nous de conduire

Une IA peut écrire des centaines de lignes de code en quelques secondes.

Cela ne signifie pas que nous devions les lui demander.

Parfois, la meilleure instruction est :

> « N'écris pas encore. Aide-moi à réfléchir. »

Ensuite :

> « Maintenant, propose une solution. »

Ensuite :

> « Maintenant, divise-la en tâches. »

Ensuite :

> « Mettons en œuvre seulement la première. »

Cet ordre est important.

La vitesse de génération de l'IA peut être bien supérieure à notre capacité à comprendre ce qui est généré.

C'est pourquoi nous devons contrôler la vitesse du processus.

## La taille de notre compréhension

Il existe une règle pédagogique importante :

Nous ne devrions pas avancer beaucoup plus vite que ce que nous pouvons comprendre.

Si une IA génère 2 000 lignes de code et que nous ne savons pas ce qu'elles font, nous avons produit du code, mais nous n'avons pas nécessairement appris.

En revanche, si elle génère 50 lignes, que nous les relisons, que nous les exécutons, que nous comprenons leur fonction et que nous en ajoutons ensuite 50 autres, notre connaissance grandit avec le projet.

L'objectif n'est pas seulement de terminer.

C'est d'apprendre à construire.

## Une méthodologie pratique

Nous pouvons résumer le processus de création avec l'IA en dix étapes :

1. **Exprimer.** Décris l'idée en langage humain.
2. **Délimiter.** Définis quel problème concret tu veux résoudre.
3. **Décomposer.** Divise le problème en petites fonctionnalités.
4. **Concevoir.** Demande à l'IA de proposer une architecture.
5. **Établir le contrat.** Définis comment communiqueront les différents composants.
6. **Documenter.** Consigne l'architecture, les décisions et les intentions importantes.
7. **Mettre en œuvre.** Construis une petite pièce.
8. **Tester.** Vérifie qu'elle fonctionne réellement.
9. **Auditer.** Demande à une autre IA d'examiner le résultat.
10. **Intégrer.** Incorpore la pièce au système et continue.

Nous pouvons le représenter ainsi :

```text
idée
 ↓
problème
 ↓
fonctionnalité
 ↓
architecture
 ↓
contrat
 ↓
documentation
 ↓
code
 ↓
test
 ↓
audit
 ↓
intégration
 ↓
fonctionnalité suivante
```

## Un exemple complet

Imaginons que nous voulions construire une petite application permettant de dialoguer avec un document.

Nous commençons par une idée :

> « Je veux pouvoir poser des questions sur un document. »

Nous la convertissons en fonctionnalités :

1. charger un document ;
2. afficher le document ;
3. écrire une question ;
4. envoyer la question ;
5. recevoir la réponse ;
6. afficher la réponse.

Ensuite, nous définissons les composants :

```text
navigateur
    ↓
frontend
    ↓
backend
    ↓
modèle d'IA
```

Nous définissons un contrat :

```json
{
  "document": "...",
  "question": "..."
}
```

et une réponse :

```json
{
  "answer": "..."
}
```

Ensuite, nous créons la structure :

```text
document-chat/
├── index.html
├── styles.css
├── app.js
├── server.js
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Nous construisons d'abord l'interface.

Nous la testons.

Ensuite, nous construisons le backend.

Nous le testons.

Ensuite, nous relions les deux.

Nous testons à nouveau.

Enfin, nous connectons le modèle d'IA.

Chaque étape produit quelque chose d'observable.

C'est ainsi qu'une idée finit par devenir un système.

*À suivre dans : « Créer avec l'IA : du texte au projet (4/4) ».*

</div>
