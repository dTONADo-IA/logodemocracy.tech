---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Développer avec une équipe d'intelligences artificielles (3/4)"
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

# Développer avec une équipe d'intelligences artificielles — partie 3 sur 4

*Suite de : « Développer avec une équipe d'intelligences artificielles (2/4) ».*

## L'IA a besoin de contexte, mais le contexte doit être organisé

Il ne s'agit pas simplement de fournir à l'IA d'énormes quantités d'informations.

Plus de contexte ne signifie pas toujours un meilleur contexte.

Un projet peut contenir des milliers de lignes de code.

Tout fournir sans discernement peut compliquer la tâche.

Nous devons sélectionner :

- ce qu'elle doit savoir ;
- ce qu'elle n'a pas besoin de savoir ;
- quel fichier elle doit modifier ;
- quel contrat elle doit respecter ;
- quel comportement ne doit pas changer.

C'est pourquoi nous pouvons penser le contexte comme un outil de conception.

La question n'est pas :

> « Comment lui donner toute l'information ? »

Mais :

> « Quelle est l'information minimale nécessaire pour qu'elle puisse prendre une bonne décision ? »

## Le protocole de collaboration

Nous pouvons transformer tout cela en une procédure.

1. **Définir l'objectif.** L'humaniste explique ce qu'il veut obtenir.
2. **Consulter le chef de projet.** L'IA analyse le problème et propose une solution.
3. **Établir ou mettre à jour le contrat.** On définit les règles que les différentes parties devront respecter.
4. **Préparer le contexte.** On fournit à l'IA :
    - objectif ;
    - architecture pertinente ;
    - contrat ;
    - fichiers nécessaires ;
    - contraintes ;
    - décisions antérieures.
5. **Générer des instructions techniques.** Le chef de projet produit des instructions concrètes pour le développeur.
6. **Implémenter.** Le développeur modifie le code.
7. **Auditer.** Une autre IA révise l'implémentation.
8. **Évaluer la suffisance.** Une IA indépendante détermine si les observations relevées exigent une action immédiate.
9. **Tester.** Le système est exécuté.
10. **Documenter.** Les décisions importantes sont intégrées aux documents du projet.
11. **Continuer.** Le projet avance vers le problème suivant.

Nous pouvons le représenter ainsi :

```text
intention humaine
       ↓
chef de projet
       ↓
contrat + instructions
       ↓
développeur
       ↓
code
       ↓
auditeur
       ↓
évaluateur de suffisance
       ↓
test
       ↓
documentation
       ↓
nouveau contexte
       ↓
cycle suivant
```

## L'humaniste comme directeur du système

Cette méthodologie change profondément le rôle de l'utilisateur.

L'humaniste ne devient pas nécessairement le programmeur principal.

Il peut devenir le directeur du processus de construction.

Sa responsabilité consiste à garder présentes des questions comme :

- Qu'essayons-nous de résoudre ?
- Pourquoi le faisons-nous ?
- Quelle partie du système modifions-nous ?
- Quel contrat devons-nous respecter ?
- Qu'est-ce qui pourrait se casser ?
- Comment savons-nous que cela fonctionne ?
- Quel est le problème suivant ?

L'IA apporte des capacités techniques.

L'humain apporte :

- un but ;
- du discernement ;
- du contexte ;
- des priorités ;
- des valeurs ;
- des décisions.

La collaboration fonctionne lorsque ces capacités se complètent.

## Vérifier ne signifie pas se méfier de tout

Auditer une intelligence artificielle ne signifie pas supposer que tout ce qu'elle produit est mauvais.

Cela signifie reconnaître qu'elle peut se tromper.

Une IA peut :

- mal interpréter une instruction ;
- inventer une fonction ;
- utiliser une API de façon incorrecte ;
- modifier le mauvais fichier ;
- casser une dépendance ;
- oublier une contrainte ;
- tenir pour acquise une décision que nous n'avons jamais prise.

C'est pourquoi nous avons besoin de vérification.

Mais nous ne devons pas non plus tomber dans l'extrême inverse :

réviser sans fin chaque détail jusqu'à empêcher le projet d'avancer.

L'audit doit être subordonné à l'objectif.

## Le critère de suffisance

Une question particulièrement utile pendant le développement est :

> « Que devons-nous démontrer avant de continuer ? »

Supposons que nous soyons en train de construire une fonction.

Nous pouvons établir :

Critères pour continuer :

- ✓ la fonction remplit l'objectif ;
- ✓ elle ne casse pas les fonctions existantes ;
- ✓ elle respecte le contrat ;
- ✓ elle passe les tests ;
- ✓ elle n'introduit pas de problème de sécurité évident.

Si ces conditions sont remplies, nous pouvons continuer.

Il sera toujours possible de trouver une amélioration supplémentaire.

Mais améliorer n'est pas la même chose que devoir corriger.

Le développement exige d'apprendre à distinguer les deux cas.

## Des intelligences différentes, des perspectives différentes

L'un des avantages d'utiliser plusieurs IA est que nous pouvons leur demander d'observer le même problème depuis des perspectives différentes.

Par exemple :

- **IA architecte :** « Cette solution est-elle cohérente avec l'architecture ? »
- **IA développeuse :** « Comment implémentons-nous cette solution ? »
- **IA auditrice :** « Quels problèmes présente cette implémentation ? »
- **IA de sécurité :** « Quelles vulnérabilités pourrait-elle introduire ? »
- **IA d'expérience utilisateur :** « Quels problèmes l'utilisateur pourrait-il rencontrer ? »
- **IA de suffisance :** « L'un de ces problèmes empêche-t-il de continuer ? »

Nous n'avons pas besoin de les utiliser toutes à chaque fois.

L'important est de comprendre le principe :

une même solution peut être évaluée selon différents critères.

## L'intelligence artificielle comme équipe

Cela permet d'imaginer une nouvelle forme de développement.

Au lieu de :

humain → IA → code

nous pouvons construire :

```text
                  ┌── IA architecte
                  │
humain → objectif ├── IA développeuse
                  │
                  ├── IA auditrice
                  │
                  └── IA évaluatrice
```

L'humaniste coordonne.

Les intelligences artificielles remplissent différentes fonctions.

Les contrats maintiennent la cohérence.

Les documents maintiennent la mémoire.

Les tests permettent de vérifier le résultat.

La combinaison produit un système de travail.

## L'erreur la plus dangereuse : oublier comment on en est arrivé là

Lorsque nous travaillons de manière itérative avec l'IA, un phénomène étrange peut apparaître.

L'IA modifie quelque chose.

Puis une autre IA modifie autre chose.

Puis nous demandons une nouvelle fonction.

Puis une erreur apparaît.

Et personne ne se rappelle exactement pourquoi telle partie du système fonctionne de cette manière.

Il est donc important de conserver les décisions pertinentes.

Un document de décisions peut consigner :

```text
Décision #07

Date :
2026-03-12

Problème :
L'application avait besoin de savoir quel document envoyer à l'assistant.

Décision :
Utiliser par défaut le document que l'utilisateur a ouvert.

Motif :
Éviter que l'utilisateur ait à le sélectionner de nouveau.

Ne pas modifier :
La sélection manuelle, qui est conservée pour d'autres flux.
```

Cela peut sembler bureaucratique.

Mais lorsque le projet grandit, cela devient de la mémoire.

## La documentation comme pont entre intelligences

Quand une nouvelle IA rejoint le projet, nous n'avons pas besoin de lui raconter toute l'histoire de façon improvisée.

Nous pouvons lui fournir :

1. arquitectura.md
2. contrato.md
3. decisiones.md
4. module pertinent
5. tâche en cours

La documentation devient alors un pont entre différents agents.

Une intelligence artificielle peut terminer une tâche.

Une autre peut la poursuivre.

Le projet garde sa continuité même si l'agent change.

C'est particulièrement important lorsque nous travaillons avec des services gratuits ou des sessions dont le contexte est limité.

*Suite dans : « Développer avec une équipe d'intelligences artificielles (4/4) ».*

</div>
