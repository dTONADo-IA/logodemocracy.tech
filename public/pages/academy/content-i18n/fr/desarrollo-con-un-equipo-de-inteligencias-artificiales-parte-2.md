---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Développer avec une équipe d'intelligences artificielles (2/4)"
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

# Développer avec une équipe d'intelligences artificielles — partie 2 sur 4

*Suite de : « Développer avec une équipe d'intelligences artificielles (1/4) ».*

## Le contrat entre intelligences

Lorsque plusieurs intelligences artificielles travaillent sur un même projet, un problème fondamental apparaît :

elles ont besoin de partager certaines règles.

Une IA peut recevoir une instruction.

Une autre peut en recevoir une différente.

Une troisième peut interpréter le projet autrement.

Si chacune comprend le système d'une manière différente, elles peuvent commencer à produire du code incompatible.

C'est ici qu'apparaît le concept de contrat.

Un contrat est un ensemble d'accords qui établit comment doivent se comporter les différentes parties d'un système.

Il peut préciser :

- des noms ;
- des structures ;
- des formats ;
- des entrées ;
- des sorties ;
- des responsabilités ;
- des versions ;
- des interfaces ;
- des règles qui ne doivent pas être modifiées.

Par exemple :

Le frontend enverra :

```json
{
  "text": "...",
  "userId": "..."
}
```

Le backend répondra :

```json
{
  "summary": "...",
  "level": "low"
}
```

Tant que toutes les parties respectent cet accord, elles peuvent communiquer.

Si une intelligence change :

`summary`

en :

`resumen`

sans mettre à jour le reste du système, une autre partie peut cesser de fonctionner.

Le problème n'est pas nécessairement dans le code.

Il est dans la rupture du contrat.

## Le contrat permet aux codes de dialoguer

Nous pouvons penser le contrat comme une langue commune.

Imaginons deux personnes qui doivent travailler ensemble, mais dont chacune utilise des mots différents pour désigner les mêmes choses.

La coordination devient difficile.

Dans le logiciel, il se passe quelque chose de semblable.

Un module peut dire :

`userId`

et un autre attendre :

`user_id`

Un module peut renvoyer :

`report`

et un autre attendre :

`result`

Un contrat établit :

> « Voici comment nous allons communiquer. »

C'est pourquoi, lorsque nous travaillons avec plusieurs intelligences artificielles, le contrat n'est pas seulement une question technique.

C'est aussi un outil cognitif.

Il permet de maintenir une représentation commune du système.

## Le contrat comme mémoire externe

Une autre difficulté fondamentale de l'intelligence artificielle apparaît ici.

Les intelligences artificielles ont des limites quant au contexte qu'elles peuvent garder disponible pendant une interaction.

Une conversation peut grandir.

Un projet peut contenir des centaines de fichiers.

Une session peut se terminer.

Une nouvelle IA peut commencer à travailler sans connaître les décisions antérieures.

Quand le contexte manque, un risque apparaît :

l'IA peut commencer à remplir les vides par des suppositions.

Elle peut inventer :

- noms de fichiers ;
- structures ;
- fonctions ;
- endpoints ;
- comportements ;
- décisions architecturales.

Pas nécessairement parce qu'elle essaie de nous tromper.

Simplement, elle ne dispose pas des informations nécessaires.

C'est pourquoi nous pouvons utiliser des documents externes comme une forme de mémoire du projet.

Parmi eux, le contrat occupe une place centrale.

## La mémoire de travail et le contexte

Nous pouvons imaginer qu'une IA travaille avec une certaine quantité d'informations disponible à chaque moment.

Si nous lui montrons :

- l'objectif ;
- l'architecture ;
- le contrat ;
- les fichiers pertinents ;
- les décisions antérieures ;

sa capacité à travailler de façon cohérente augmente.

Si nous supprimons ce contexte, il devient plus probable qu'elle doive inférer des choses que nous avions déjà décidées.

Une règle pratique est donc :

Si une décision est importante, ne compte pas sur l'IA pour s'en souvenir indéfiniment.

Écris-la.

Si une règle est importante :

fais-en un document.

Si une structure doit être maintenue :

fais-en un contrat.

Si une fonction a une intention précise :

documente cette intention.

La documentation devient ainsi une sorte de mémoire externe du projet.

## Les documents font aussi partie du système

Lorsque nous développons un projet avec l'intelligence artificielle, les documents ne sont pas nécessairement accessoires.

Ils peuvent devenir une partie de l'infrastructure cognitive du développement.

Nous pouvons avoir, par exemple :

```text
/docs
   ├── arquitectura.md
   ├── contrato.md
   ├── decisiones.md
   ├── modulos.md
   ├── api.md
   └── instrucciones.md
```

Chaque document peut répondre à une question différente.

- **Architecture :** Comment le système est-il construit ?
- **Contrat :** Comment ses composants doivent-ils communiquer ?
- **Décisions :** Pourquoi telle décision a-t-elle été prise ?
- **Modules :** Quelle est la responsabilité de chaque partie ?
- **API :** Quelles entrées et sorties existent ?
- **Instructions :** Que doit faire la prochaine personne ou IA ?

Cela permet à une nouvelle intelligence artificielle de rejoindre le projet sans avoir à reconstruire toute son histoire à partir de zéro.

## Documenter l'intention du code

Il existe une autre forme de documentation particulièrement importante.

Nous ne devons pas seulement expliquer :

> « Que fait ce code ? »

Nous devons aussi expliquer :

> « Pourquoi ce code existe-t-il ? »

Ces deux questions ne sont pas identiques.

Par exemple :

```js
if (user.isAuthenticated) {
    ...
}
```

Nous pouvons documenter que ce code :

> « vérifie si l'utilisateur est authentifié. »

Mais il peut aussi être important de documenter :

> « Cette validation existe parce que certaines fonctions doivent être disponibles uniquement pour les utilisateurs authentifiés. »

La deuxième explication contient l'intention.

C'est important parce qu'une IA peut observer le code et conclure qu'une partie semble inutile.

Elle peut alors la supprimer.

Mais si elle connaît l'intention, elle peut comprendre que cette partie remplit une fonction délibérée.

## Le code peut survivre ; l'intention peut disparaître

Les projets évoluent.

Une personne écrit du code.

Puis une autre personne le modifie.

Puis une IA le révise.

Puis une autre IA le refactorise.

Avec le temps, il peut se produire quelque chose de dangereux :

le code demeure, mais personne ne se rappelle pourquoi il a été conçu de cette manière.

Il est donc utile de conserver trois niveaux :

```text
Que fait-il ?
      ↓
Comment le fait-il ?
      ↓
Pourquoi le fait-il ?
```

Le premier niveau décrit le comportement.

Le deuxième explique l'implémentation.

Le troisième conserve l'intention.

Les trois sont utiles pour travailler avec l'intelligence artificielle.

## La documentation réduit les hallucinations

Quand une IA ne connaît pas quelque chose, elle peut essayer de l'inférer.

Si nous lui fournissons des informations explicites, nous réduisons le besoin d'inférence.

Par exemple, au lieu de dire :

> « Modifie le système d'authentification. »

nous pouvons lui fournir :

```text
Contrat d'authentification v1.2

1. L'utilisateur est identifié au moyen de userId.
2. Le frontend ne stocke jamais le mot de passe.
3. Le backend valide la session.
4. L'endpoint /api/auth renvoie...
5. Ne pas modifier ces noms sans mettre à jour le contrat.
```

L'IA a alors moins d'espace pour inventer.

Cela n'élimine pas complètement les erreurs.

Mais cela change les conditions dans lesquelles elle travaille.

La documentation agit comme une contrainte sur l'espace des interprétations possibles.

*Suite dans : « Développer avec une équipe d'intelligences artificielles (3/4) ».*

</div>
