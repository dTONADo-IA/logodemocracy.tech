---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Créer avec l'IA : du texte au projet (2/4)"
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

# Créer avec l'IA : du texte au projet — partie 2 sur 4

*Suite de : « Créer avec l'IA : du texte au projet (1/4) ».*

## Les codes dialoguent entre eux

Une application se compose rarement d'un seul fichier.

Il existe normalement différents composants.

Par exemple :

```text
frontend
   ↓
API
   ↓
backend
   ↓
base de données
```

Chaque composant réalise une tâche.

Mais il doit aussi communiquer avec les autres.

Le frontend peut envoyer :

```json
{
  "text": "Hola"
}
```

Le backend peut répondre :

```json
{
  "response": "Bonjour. Comment puis-je t'aider ?"
}
```

Pour que cela fonctionne, les deux composants doivent respecter certaines règles.

Ici apparaît un concept que nous développerons en profondeur dans « Développer avec une équipe d'intelligences artificielles » : le contrat.

Le contrat définit comment dialoguent les différentes parties du système.

## Le contrat comme langue commune

Imaginons qu'une IA développe le frontend et qu'une autre développe le backend.

Si elles n'ont pas d'accord, l'une peut construire :

`POST /api/message`

tandis que l'autre attend :

`POST /api/chat`

L'une peut envoyer :

```json
{
  "text": "..."
}
```

et l'autre attendre :

```json
{
  "message": "..."
}
```

Le code peut être parfaitement écrit des deux côtés.

Mais le système ne fonctionnera pas.

Le problème est qu'elles ne parlent pas la même langue.

C'est pourquoi nous devons documenter :

- les noms ;
- les formats ;
- les endpoints ;
- les paramètres ;
- les réponses ;
- les erreurs ;
- les versions.

Le contrat permet à différentes parties de se développer de façon relativement indépendante et de dialoguer malgré tout.

## Construire par blocs

Une recommandation fondamentale quand nous travaillons avec l'IA est d'éviter de construire sans nécessité des fichiers gigantesques ou d'énormes blocs de code.

Il est préférable de construire des composants relativement petits.

Par exemple :

```text
autenticacion.js
usuarios.js
documentos.js
chat.js
api.js
```

au lieu de concentrer toute la logique dans un seul fichier gigantesque.

Cela présente plusieurs avantages.

Un petit bloc :

- est plus facile à comprendre ;
- est plus facile à tester ;
- est plus facile à modifier ;
- est plus facile à expliquer ;
- est plus facile à relire par une IA ;
- permet de localiser les erreurs avec plus de précision.

La modularité ne profite pas seulement au programmeur.

Elle profite aussi à l'intelligence artificielle qui collabore avec nous.

## La règle du petit changement

Quand nous développons avec l'IA, une pratique particulièrement utile consiste à réaliser de petits changements.

Au lieu de demander :

> « Réécris toute l'application et ajoute l'authentification, les paiements, les profils, l'intelligence artificielle et un panneau d'administration. »

nous pouvons diviser :

1. Créer l'authentification.
2. Tester l'authentification.
3. Intégrer les profils.
4. Tester les profils.
5. Créer le panneau.
6. Tester le panneau.

Chaque modification produit un nouvel état du système.

Si quelque chose cesse de fonctionner, nous savons à peu près où chercher.

Cela permet aussi d'utiliser Git pour conserver l'histoire.

## Un code court et facile à relire

Le code ne devrait pas être inutilement long.

Quand un bloc contient trop de responsabilités, il devient difficile de savoir ce qu'il fait.

Par exemple, une fonction qui :

- interroge une base de données ;
- valide l'utilisateur ;
- transforme des données ;
- génère une réponse ;
- consigne les erreurs ;
- envoie un e-mail ;

peut fonctionner.

Mais elle peut aussi être difficile à comprendre et à modifier.

Il est préférable de séparer les responsabilités quand cela a du sens :

```text
validarUsuario()
      ↓
obtenerDatos()
      ↓
transformarDatos()
      ↓
generarRespuesta()
```

Cela permet de relire chaque pièce individuellement.

La question n'est pas :

> « Combien de code puis-je écrire ? »

Mais :

> « Comment puis-je construire quelque chose d'assez petit pour le comprendre et le maintenir ? »

## Les commentaires expliquent le code

Les commentaires remplissent une fonction particulièrement importante quand nous travaillons avec l'IA.

Nous pouvons écrire :

```js
// On vérifie que l'utilisateur a une session active
// avant d'autoriser l'accès au document.
if (user.isAuthenticated) {
    openDocument();
}
```

Le commentaire ne change pas le fonctionnement du programme.

Mais il explique l'intention.

C'est particulièrement utile quand une IA relit le code des semaines plus tard.

Elle peut observer :

`if (user.isAuthenticated)`

et comprendre ce que cela fait.

Mais le commentaire peut expliquer :

pourquoi cette condition est nécessaire.

C'est pourquoi il est recommandé d'utiliser les commentaires pour expliquer :

- l'intention ;
- les décisions ;
- les contraintes ;
- les comportements non évidents ;
- les raisons de conserver une certaine logique.

Il n'est pas nécessaire de commenter chaque ligne.

Un bon commentaire explique ce qui n'est pas évident à la seule lecture du code.

## Un code qui peut se lire

Une application ne doit pas seulement pouvoir s'exécuter.

Elle devrait aussi pouvoir être comprise.

C'est pourquoi il importe :

- d'utiliser des noms clairs ;
- de séparer les responsabilités ;
- d'éviter les fonctions inutilement longues ;
- de maintenir des structures cohérentes ;
- de commenter les décisions importantes ;
- de documenter les contrats.

Par exemple :

`const usuarioActual = obtenerUsuarioActual();`

est plus compréhensible que :

`const x = getData();`

Le code devient ainsi une forme de communication entre les personnes et les machines.

Et, dans un projet assisté par l'IA, également entre différentes intelligences artificielles.

## La mémoire externe du projet

Comme nous l'avons vu précédemment, une IA peut perdre le contexte.

C'est pourquoi le projet a besoin d'une mémoire en dehors de la conversation.

Nous pouvons utiliser :

```text
/docs
    arquitectura.md
    contrato.md
    decisiones.md
    instrucciones.md
    modulo-usuarios.md
```

Ces documents permettent de reconstruire le contexte.

Nous pouvons dire à une nouvelle IA :

> « Lis d'abord arquitectura.md et contrato.md. Consulte ensuite modulo-usuarios.md. Ne modifie rien pour l'instant. Explique-moi comment tu comprends le système. »

C'est très différent de commencer une conversation à partir de zéro.

La documentation devient une sorte de mémoire externe partagée.

## Un document pour chaque décision importante

Tout n'a pas besoin d'être documenté.

Mais certaines décisions devraient être consignées.

Par exemple :

```text
Décision :

Le frontend n'accédera pas directement à la base de données.

Motif :

Toute opération passera par le backend afin de centraliser
l'authentification et le contrôle des permissions.
```

Cela peut éviter qu'une IA propose plus tard une solution incompatible.

La documentation permet de dire :

> « Nous ne partons pas de zéro. Une décision existe déjà. »

## Le projet comme conversation cumulative

Nous pouvons concevoir le développement assisté par l'IA comme une conversation qui s'accumule sur différents supports.

Une partie se trouve dans la conversation avec l'IA ; une autre dans les fichiers ; une autre dans Git ; une autre dans les contrats ; une autre dans la documentation ; une autre dans les tests.

Nous n'avons pas besoin de nous fier à une seule conversation pour conserver toute l'histoire.

La conversation peut changer.

La documentation demeure.

*À suivre dans : « Créer avec l'IA : du texte au projet (3/4) ».*

</div>
