---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Développer avec une équipe d'intelligences artificielles (1/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- agentes
- roles
- arquitectura-de-colaboracion
- contratos
- auditoria
- humanidades-digitales
---

<div align="justify">

# Développer avec une équipe d'intelligences artificielles

## Question centrale

Comment pouvons-nous utiliser plusieurs intelligences artificielles pour développer des logiciels alors que nous ne possédons pas nous-mêmes toutes les connaissances techniques nécessaires ?

## Idée centrale

L'une des plus grandes possibilités que l'intelligence artificielle offre à un humaniste ne consiste pas simplement à lui demander d'écrire du code.

Elle consiste à pouvoir construire un **système de collaboration entre différentes intelligences artificielles**, en leur attribuant des fonctions, des responsabilités et des critères distincts.

Une intelligence artificielle peut jouer le rôle de :

- chef de projet ;
- architecte ;
- développeur ;
- auditeur ;
- relecteur ;
- spécialiste ;
- testeur ;
- rédacteur de documentation.

L'humaniste peut alors occuper une position différente.

Il n'a pas besoin de savoir réaliser personnellement chacune des tâches.

Il a besoin d'apprendre à :

- définir ce qu'il veut construire ;
- diviser le problème ;
- attribuer des responsabilités ;
- établir des accords ;
- fournir du contexte ;
- examiner les résultats ;
- détecter les erreurs ;
- décider quand avancer ;
- décider quand s'arrêter.

L'intelligence artificielle peut compenser une partie du déficit technique de l'utilisateur.

Mais pour que cette compensation fonctionne, nous devons construire une **structure de collaboration**.

L'idée fondamentale peut se résumer ainsi :

> Tu n'as pas besoin qu'une seule intelligence artificielle sache tout faire. Tu as besoin d'apprendre à organiser différentes intelligences artificielles autour d'un problème.

## Le problème de l'humaniste face au développement

Une personne issue des sciences humaines peut avoir une idée parfaitement claire de ce qu'elle veut construire.

Elle peut comprendre :

- le problème ;
- les utilisateurs ;
- les objectifs ;
- l'expérience qu'elle veut produire ;
- les questions auxquelles elle doit répondre ;
- les conséquences qu'elle veut provoquer.

Mais elle peut ne pas connaître :

- l'architecture nécessaire ;
- les langages de programmation ;
- les API ;
- les bases de données ;
- les protocoles ;
- les serveurs ;
- les systèmes d'authentification ;
- les outils de déploiement.

Traditionnellement, cet écart obligeait à faire appel à un spécialiste.

L'intelligence artificielle modifie en partie cette situation.

Nous pouvons maintenant dire :

> « J'ai cette idée et j'ai besoin de la transformer en un système fonctionnel. Aide-moi à découvrir de quelles connaissances techniques j'ai besoin. »

L'IA peut transformer une intention humaine en une série de problèmes techniques.

Et elle peut ensuite nous aider à les résoudre.

Cela ne supprime pas la nécessité d'apprendre.

Cela change ce que nous avons besoin d'apprendre.

## Le chef de projet et le développeur

L'une des méthodologies les plus utiles consiste à séparer les fonctions.

Nous pouvons demander à une intelligence artificielle d'assumer le rôle de **chef de projet**.

À une autre, nous pouvons attribuer le rôle de **développeur**.

Le processus peut fonctionner ainsi :

```text
Humaniste
    ↓
Définit l'objectif
    ↓
IA — Chef de projet
    ↓
Conçoit la solution
    ↓
Produit des instructions techniques
    ↓
IA — Développeur
    ↓
Implémente le code
    ↓
IA — Chef de projet
    ↓
Révise l'implémentation
```

Cela résout un problème important.

L'humaniste peut ne pas savoir écrire directement :

> « Modifie cet endpoint, change ce middleware et ajoute cette validation... »

Mais il peut très bien expliquer :

> « Je veux que, lorsque l'utilisateur appuie sur ce bouton, le document qu'il est en train de consulter soit envoyé automatiquement au tuteur. »

Le chef de projet peut transformer cette intention en instructions techniques.

Ensuite, le développeur peut mettre en œuvre ces instructions.

L'utilisateur n'a pas besoin de connaître au préalable tous les détails techniques.

Il doit être capable de décrire clairement le résultat qu'il veut obtenir et d'évaluer si le résultat y parvient effectivement.

## La séparation des rôles

La séparation des rôles présente un avantage fondamental.

Elle réduit le risque qu'une même intelligence artificielle :

- conçoive une solution ;
- écrive le code ;
- évalue son propre code ;
- déclare que tout est correct.

Une IA qui révise sa propre solution peut avoir tendance à la juger raisonnable : on a observé que les modèles de langage peuvent préférer les textes qu'ils génèrent eux-mêmes à ceux écrits par d'autres (Panickssery, Bowman et Feng, 2024).

Séparer les fonctions permet d'introduire une certaine distance critique.

Cette distance a une limite. Si le chef de projet, le développeur et l'auditeur sont le même modèle avec des instructions différentes, ils partagent leurs biais et leurs angles morts, et séparer les rôles n'équivaut pas à disposer de perspectives indépendantes. Il convient de varier le modèle ou le contexte que reçoit chaque rôle et, surtout, de confronter le tout à des tests exécutés dans le monde réel. Ce principe est développé dans « L'algorithme du facteur ».

Par exemple :

### IA 1 — Chef de projet

Sa responsabilité est de :

- comprendre l'objectif ;
- analyser le problème ;
- définir l'architecture ;
- établir quels fichiers doivent être modifiés ;
- produire des instructions techniques ;
- examiner le résultat.

### IA 2 — Développeur

Sa responsabilité est de :

- interpréter les instructions ;
- modifier les fichiers ;
- produire du code ;
- expliquer les changements effectués ;
- signaler les problèmes éventuels.

### IA 3 — Auditeur

Sa responsabilité est différente.

Il ne doit pas essayer de construire la solution.

Il doit demander :

- les instructions ont-elles été correctement interprétées ?
- le code remplit-il l'objectif ?
- y a-t-il des erreurs ?
- une fonctionnalité existante a-t-elle été cassée ?
- les contrats ont-ils été respectés ?
- a-t-on introduit une complexité inutile ?
- le résultat est-il suffisamment bon pour continuer ?

## Toutes les IA ne doivent pas rechercher la perfection

Une question particulièrement importante apparaît ici.

Une intelligence artificielle peut être extrêmement exigeante lorsqu'elle révise du code.

Elle peut trouver :

- de petites incohérences ;
- des améliorations possibles ;
- des refactorisations ;
- des alternatives architecturales ;
- des problèmes hypothétiques ;
- des cas extrêmes.

Toutes ces observations peuvent être techniquement intéressantes.

Mais cela ne signifie pas qu'elles soient toutes importantes.

Il y a une différence entre :

> « Le code pourrait être amélioré. »

et :

> « Le code ne remplit pas sa fonction. »

Dans un projet réel, chercher en permanence la solution parfaite peut empêcher d'avancer.

C'est pourquoi il peut être utile d'intégrer une troisième intelligence artificielle dont la fonction soit précisément d'évaluer le critère de suffisance.

Nous pouvons lui demander :

> « Ce problème empêche-t-il de continuer, ou est-ce simplement une amélioration possible ? »

Nous avons ainsi trois perspectives :

```text
Chef de projet
      ↓
que devons-nous construire ?

Développeur
      ↓
comment pouvons-nous l'implémenter ?

Auditeur
      ↓
est-ce que cela fonctionne et répond au besoin ?

Évaluateur de suffisance
      ↓
devons-nous le corriger maintenant ou pouvons-nous continuer ?
```

La question n'est pas toujours :

> « Est-ce parfait ? »

Cela peut être :

> « Est-ce suffisamment bon pour l'étape suivante ? »

*Suite dans : « Développer avec une équipe d'intelligences artificielles (2/4) ».*

</div>
