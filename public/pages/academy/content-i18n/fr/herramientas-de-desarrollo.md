---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Outils de développement (1/3)"
tags:
- alfabetizacion-digital
- desarrollo
- terminal
- termux
- github
- render
- cli
- herramientas
- humanidades-digitales
---

<div align="justify">

# Outils de développement

## Question centrale

Quels outils un humaniste doit-il comprendre pour passer de l'utilisation de la technologie à la construction avec elle ?

## Idée centrale

Développer des logiciels ne consiste pas seulement à apprendre à programmer.

Avant d'écrire du code, nous devons apprendre à travailler avec les outils qui permettent de créer, de modifier, de tester, d'organiser et de publier ce code.

- Un terminal.
- Un éditeur de texte.
- Un dépôt.
- Un système de gestion de versions.
- Un serveur.
- Une plateforme de déploiement.
- Un navigateur.
- Un compte dans le cloud.
- Une interface en ligne de commande.

Au début, ces outils peuvent sembler sans lien entre eux.

Mais ils forment un système.

Comprendre ce système permet à une personne qui ne vient pas de l'ingénierie de commencer à construire de la technologie progressivement.

La question n'est pas :

> « Est-ce que je sais programmer ? »

La question initiale est :

> « Est-ce que je sais travailler avec les outils qui permettent à une idée de devenir quelque chose qui fonctionne ? »

## L'ordinateur comme outil de travail

Quand nous utilisons un ordinateur, nous pensons normalement aux applications que nous voyons.

- Un navigateur.
- Un traitement de texte.
- Une application de messagerie.
- Une plateforme de vidéos.

Mais sous ces interfaces, il existe une autre couche.

- Des fichiers.
- Des dossiers.
- Des processus.
- Des programmes.
- Des serveurs.
- Des réseaux.
- Des systèmes d'exploitation.
- Des configurations.

Pendant longtemps, ces couches sont restées cachées à l'utilisateur.

Cela a rendu l'utilisation des ordinateurs plus simple.

Mais cela a aussi eu une conséquence :

beaucoup de personnes ont appris à utiliser la technologie sans apprendre comment fonctionne la technologie qu'elles utilisaient.

La culture numérique pour les humanistes cherche à traverser partiellement cette couche.

Non pour transformer tout le monde en ingénieurs.

Mais pour donner à chacun une compréhension suffisante pour pouvoir construire.

## Le terminal

L'un des premiers outils qui peut paraître étrange est le terminal.

Au lieu de cliquer sur des icônes, nous écrivons des instructions.

Par exemple :

`pwd`

nous pouvons demander à l'ordinateur de nous dire où nous sommes.

Avec :

`ls`

nous pouvons observer quels fichiers existent à cet endroit.

Avec :

`cd proyecto`

nous pouvons entrer dans un dossier.

Le terminal semble moins convivial qu'une interface graphique.

Mais il a une caractéristique puissante :

il permet de dialoguer directement avec le système au moyen d'instructions précises.

### Le terminal n'est pas de la programmation

Il est important de distinguer les deux.

Utiliser un terminal ne signifie pas nécessairement programmer.

Nous pouvons utiliser des commandes pour :

- nous déplacer entre les dossiers ;
- créer des fichiers ;
- les copier ;
- les supprimer ;
- installer des outils ;
- exécuter des programmes ;
- consulter des informations ;
- démarrer des serveurs ;
- nous connecter à des services externes.

Le terminal est, en un certain sens, une interface de contrôle.

Apprendre à l'utiliser permet de comprendre que l'ordinateur n'est pas seulement une collection de fenêtres.

C'est un système qui peut recevoir des instructions.

## Termux : emporter le terminal sur le téléphone

Sur Android, il existe un outil particulièrement intéressant pour cet apprentissage :

Termux.

Termux permet d'utiliser un environnement de terminal directement depuis un appareil Android.

Une précaution pratique : il vaut mieux l'installer depuis F-Droid ou depuis GitHub, qui sont les sources recommandées par le projet lui-même. La version de Google Play a des limitations, et elle ne peut pas être mélangée avec celle de F-Droid parce qu'elles sont signées avec des clés différentes.

Cela a une conséquence pédagogique importante.

Le développement n'est plus nécessairement associé à un ordinateur traditionnel.

Nous pouvons commencer à expérimenter avec :

- des fichiers ;
- des commandes ;
- des programmes ;
- des serveurs ;
- Git ;
- du code ;
- des automatisations.

Même depuis un téléphone ou une tablette.

L'objectif n'est pas de transformer l'appareil mobile en station professionnelle d'ingénierie.

L'objectif est de comprendre quelque chose de plus fondamental :

nous pouvons interagir directement avec le système qui exécute nos outils.

## Les fichiers sont le matériau de construction

Avant de penser à de grands programmes, nous devons comprendre quelque chose de beaucoup plus simple :

un projet est composé de fichiers.

Un fichier peut contenir :

- du texte ;
- du code ;
- une configuration ;
- des données ;
- des instructions ;
- de la documentation.

Un dossier permet d'organiser ces fichiers.

Par exemple :

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
└── README.md
```

Cela peut sembler trivial.

Mais comprendre cette structure est fondamental.

Un projet logiciel n'apparaît pas comme par magie dans une application.

Il est composé de pièces que nous pouvons observer, modifier et réorganiser.

## L'éditeur de code

Nous avons aussi besoin d'un outil pour travailler avec ces fichiers.

- Ce peut être un éditeur graphique.
- Ce peut être un éditeur dans le terminal.
- Ce peut être une application mobile.

L'important n'est pas de commencer par l'outil le plus sophistiqué.

L'important est de pouvoir faire quelque chose de beaucoup plus élémentaire :

ouvrir un fichier, le comprendre, le modifier et l'enregistrer.

Quand une personne commence à faire cela, un changement important se produit.

Le logiciel cesse d'être quelque chose qu'elle ne fait que consommer.

Il commence à devenir quelque chose qu'elle peut modifier.

## Git : se souvenir des changements

À mesure que nos projets grandissent, un problème apparaît.

Que se passe-t-il si nous modifions quelque chose et que cela cesse ensuite de fonctionner ?

Que se passait-il avant ?

Quel fichier avons-nous changé ?

Quelle partie avons-nous supprimée ?

Comment revenir en arrière ?

C'est ici qu'apparaît Git.

Git permet d'enregistrer l'histoire d'un projet.

Nous pouvons l'imaginer comme une mémoire du développement.

Au lieu d'avoir seulement :

`proyecto-final/`

nous pouvons avoir une histoire de la façon dont nous en sommes arrivés là.

Cela permet d'expérimenter avec plus de sécurité.

Nous pouvons changer. Tester. Nous tromper. Revenir en arrière. Essayer à nouveau.

Git transforme le développement en un processus beaucoup plus réversible.

## GitHub : conserver et partager le projet

Git et GitHub ne sont pas exactement la même chose.

Git est un outil de gestion de versions.

GitHub est une plateforme qui permet d'héberger des dépôts Git et de collaborer autour d'eux.

Un projet peut se trouver sur notre appareil et aussi dans un dépôt distant.

Par exemple :

```text
 appareil
     ↓
    Git
     ↓
  GitHub
```

Cela permet de disposer d'une copie distante du projet et facilite le travail avec d'autres personnes ou avec différents appareils.

Cela change aussi notre relation au code.

Le projet cesse d'être simplement un dossier perdu dans notre ordinateur.

Il peut devenir un objet identifiable, versionné et partageable.

*À suivre dans : « Outils de développement (2/3) ».*

</div>
