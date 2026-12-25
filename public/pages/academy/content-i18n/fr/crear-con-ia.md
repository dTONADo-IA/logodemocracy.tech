---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Créer avec l'IA : du texte au projet (1/4)"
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

# Créer avec l'IA : du texte au projet

## Question centrale

Comment pouvons-nous transformer une idée exprimée en langage humain en un projet technologique réel à l'aide de l'intelligence artificielle ?

## Idée centrale

Créer avec l'intelligence artificielle ne consiste pas simplement à demander à une IA d'écrire du code.

Entre une idée et une application qui fonctionne, il existe une chaîne de transformations.

Une personne peut commencer par dire :

> « Je veux créer un outil qui aide les gens à apprendre. »

Mais une application a besoin de quelque chose de beaucoup plus concret.

Elle a besoin :

- d'objectifs ;
- de fonctionnalités ;
- de données ;
- de fichiers ;
- d'algorithmes ;
- de code ;
- d'interfaces ;
- de services ;
- de tests ;
- de documentation ;
- d'infrastructure.

L'intelligence artificielle peut nous aider à parcourir ce chemin.

Mais pour cela, nous devons apprendre à transformer progressivement une idée abstraite en instructions concrètes, puis en code et enfin en un système qu'un ordinateur puisse exécuter.

Nous pouvons représenter le processus ainsi :

```text
idée
  ↓
problème
  ↓
fonctionnalités
  ↓
conception
  ↓
algorithmes
  ↓
code
  ↓
test
  ↓
correction
  ↓
intégration
  ↓
application
```

L'idée fondamentale est simple :

Créer avec l'IA signifie apprendre à traduire progressivement une intention humaine en un système qu'une machine puisse exécuter.

## De l'idée au problème

L'une des premières difficultés du développement est que nous commençons normalement par une idée trop grande.

Par exemple :

> « Je veux créer une plateforme éducative avec l'intelligence artificielle. »

Ce n'est pas encore une spécification technique.

Nous devons commencer à demander :

- Quel problème voulons-nous résoudre ?
- Pour qui ?
- Que devrait pouvoir faire l'utilisateur ?
- Que devrait-il se passer quand l'utilisateur effectue une action donnée ?
- De quelles informations le système a-t-il besoin ?
- Quel résultat espérons-nous obtenir ?

L'IA peut nous aider à transformer une idée générale en questions plus concrètes.

Par exemple :

```text
Idée :
créer une plateforme éducative.

Problème :
les utilisateurs ont besoin d'apprendre des concepts
complexes de manière personnalisée.

Fonction :
l'utilisateur peut sélectionner un document.

Action :
le système analyse le document.

Résultat :
le tuteur génère une question adaptée
au niveau de l'utilisateur.
```

L'idée commence à devenir un comportement.

## Une application est un ensemble de comportements

Quand nous utilisons une application, nous voyons normalement une interface.

- Un bouton.
- Un écran.
- Un formulaire.
- Un menu.

Mais derrière chaque élément, il existe un comportement.

Si nous appuyons sur :

`[Enviar]`

beaucoup de choses peuvent se passer.

Le navigateur peut :

- recueillir les données ;
- les transformer ;
- les envoyer au serveur ;
- attendre une réponse ;
- recevoir des informations ;
- les traiter ;
- les montrer à l'utilisateur.

C'est pourquoi une application peut se comprendre comme un ensemble de comportements coordonnés.

Nous pouvons commencer par penser :

> « Que devrait-il se passer ? »

avant de penser :

> « Quel code dois-je écrire ? »

Cette différence est fondamentale.

## Qu'est-ce qu'un algorithme ?

Avant le code apparaît un autre concept important :

l'algorithme.

Un algorithme est une séquence définie d'étapes pour résoudre un problème ou produire un résultat.

Nous n'avons pas besoin de commencer par des mathématiques complexes.

Nous pouvons penser à une recette.

Par exemple :

1. Recevoir un nombre.
2. Vérifier s'il est supérieur à 10.
3. S'il est supérieur à 10, afficher "haut".
4. Sinon, afficher "bas".

Cela décrit déjà un algorithme.

L'algorithme exprime la logique.

Le code exprime cette logique dans un langage que l'ordinateur peut exécuter.

C'est pourquoi nous pouvons distinguer :

```text
problème
   ↓
algorithme
   ↓
code
   ↓
exécution
```

L'intelligence artificielle peut nous aider à passer d'un niveau au suivant.

## L'algorithme n'est pas le code

Cette distinction est particulièrement importante pour un humaniste.

Nous pouvons expliquer une solution sans savoir la programmer.

Par exemple :

> « J'ai besoin que le système reçoive une liste de documents, les trie par date et affiche d'abord les plus récents. »

Cela contient une logique.

L'IA peut nous aider à la convertir en algorithme :

1. Recevoir les documents.
2. Obtenir la date de chaque document.
3. Comparer les dates.
4. Trier par ordre décroissant.
5. Afficher les documents.

Elle peut ensuite convertir cet algorithme en code.

Par exemple :

```js
documents.sort((a, b) => b.date - a.date);
```

Le code est la mise en œuvre concrète d'une logique.

Comprendre cette différence permet de dialoguer avec une IA avant même de savoir programmer.

## Le code est une façon de donner des instructions

Nous pouvons considérer le code comme un langage au moyen duquel nous exprimons des instructions qu'un ordinateur peut exécuter.

Par exemple :

```js
const nombre = "Ana";
console.log(nombre);
```

Ici, nous disons à peu près :

> « Enregistre le texte "Ana" dans une variable appelée nombre, puis affiche-le. »

Le code n'est pas de la magie.

C'est une façon structurée d'exprimer des opérations.

Cette idée est importante parce qu'elle permet de changer notre relation psychologique à la programmation.

Nous n'avons pas besoin de commencer en pensant :

> « Je dois apprendre une langue complètement inconnue. »

Nous pouvons commencer en pensant :

> « Je dois apprendre à exprimer certaines instructions de façon que l'ordinateur puisse les exécuter. »

L'intelligence artificielle peut nous aider dans cette traduction.

## Parler avec l'IA avant d'écrire du code

L'une des meilleures pratiques pour commencer un développement consiste à ne pas demander immédiatement :

> « Écris le code. »

Il est préférable de commencer par demander :

> « Aide-moi à concevoir la solution. »

Nous pouvons demander à l'IA de nous aider à identifier :

- le problème ;
- les fonctionnalités ;
- les composants ;
- les données nécessaires ;
- les algorithmes ;
- les fichiers ;
- les dépendances ;
- les tests.

Cela permet de construire d'abord une carte.

Ensuite, nous pouvons demander :

> « Maintenant, transforme cette solution en instructions techniques. »

Et seulement après :

> « Mets en œuvre ces instructions. »

Le processus devient :

```text
idée
 ↓
conversation
 ↓
conception
 ↓
instructions
 ↓
code
```

Cela réduit considérablement la possibilité de construire quelque chose dont nous ne savons pas pourquoi il existe.

## Du texte aux fichiers

Une idée commence par être du texte.

Mais un projet a besoin d'une structure.

Par exemple :

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
├── README.md
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Chaque fichier remplit une fonction.

Nous pouvons demander à une IA :

> « À partir de cette spécification, propose une structure initiale de fichiers. »

L'IA peut nous aider à concevoir cette structure.

Ensuite, nous pouvons construire chaque pièce progressivement.

Ceci est important :

Nous n'avons pas besoin de construire tout le projet d'un seul coup.

Nous pouvons le construire pièce par pièce.

*À suivre dans : « Créer avec l'IA : du texte au projet (2/4) ».*

</div>
