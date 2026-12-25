---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Créer ton premier projet avec l'intelligence artificielle (1/4)"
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

# Créer ton premier projet avec l'intelligence artificielle

### Idée centrale

Tu n'as pas besoin d'apprendre d'abord tout ce qu'il faut pour développer des logiciels.

Tu peux commencer par une idée et apprendre, pas à pas, les outils dont tu as besoin pour en faire quelque chose qui fonctionne.

C'est exactement ce que propose cet exercice :

> **Construire et publier un site web en utilisant l'intelligence artificielle comme copilote.**

Au cours du processus, tu apprendras à utiliser un terminal, créer des fichiers, écrire du code, utiliser Git, enregistrer des versions sur GitHub, déployer une application sur Render, la connecter à une API d'intelligence artificielle et utiliser des services de Google Cloud.

Mais ces outils ne seront pas l'objectif principal.

L'objectif sera de **construire quelque chose**.

La technologie apparaîtra en chemin, parce que tu en as besoin pour avancer.

---

## Le défi

Imagine que tu as une idée d'outil numérique.

Cela peut être quelque chose de très simple :

- un outil éducatif ;
- une calculatrice ;
- un petit jeu ;
- un formulaire ;
- un outil pour étudier ;
- un générateur de textes ;
- une application pour résoudre un problème quotidien ;
- un outil pour organiser des informations ;
- une interface pour converser avec une intelligence artificielle.

Peu importe, au fond, quelle est l'idée.

L'important est qu'elle ait une caractéristique :

> **elle doit pouvoir devenir progressivement une application qui fonctionne.**

Nous n'allons pas commencer par apprendre la programmation.

Nous allons commencer par nous demander :

> **Qu'est-ce que je veux construire ?**

Puis nous apprendrons au fur et à mesure ce qu'il faut pour le construire.

---

## Une occasion d'expérimenter

Développer de la technologie peut entraîner des coûts.

Nous avons besoin de serveurs, de stockage, de puissance de calcul, d'API et, lorsque nous utilisons l'intelligence artificielle, d'un accès à des modèles qui exigent une infrastructure informatique.

Google Cloud dispose de programmes de crédit promotionnel pour les nouveaux utilisateurs et les projets éligibles. Lorsqu'un compte dispose de crédits, ceux-ci peuvent être utilisés pour expérimenter certains services d'infrastructure et d'intelligence artificielle sans avoir à assumer immédiatement la totalité du coût d'utilisation.

Les conditions de ces promotions peuvent changer et dépendent du compte et du programme en vigueur.

Avant de commencer, vérifie donc les conditions actuelles de ton compte.

L'idée de cet exercice est de profiter de cette occasion pour faire quelque chose de concret :

> **utiliser une infrastructure réelle pour développer et publier ta première application avec l'aide de l'intelligence artificielle.**

Il ne s'agit pas seulement d'essayer une IA.

Il s'agit de découvrir que tu peux passer de :

**une idée**

à

**un projet**

et finalement à

**une application accessible par Internet.**

---

## Comment nous allons travailler

Tout au long de l'exercice, nous utiliserons l'intelligence artificielle comme copilote.

Cela signifie que nous n'attendons pas que la personne connaisse au préalable tous les outils.

Quand quelque chose que nous ne comprenons pas apparaît, nous pouvons poser la question.

Quand une erreur apparaît, nous pouvons l'examiner.

Quand nous avons besoin d'une commande, nous pouvons la demander.

Quand nous avons besoin de comprendre un fichier, nous pouvons demander une explication.

Quand nous avons besoin d'implémenter une fonction, nous pouvons demander de l'aide.

Mais il existe une règle fondamentale :

> **L'intelligence artificielle peut nous aider à construire. Nous restons responsables de comprendre ce que nous construisons.**

C'est pourquoi nous travaillerons de manière progressive.

Chaque étape comportera :

1. un but ;
2. des actions concrètes ;
3. un résultat observable ;
4. un prompt pour travailler avec l'intelligence artificielle.

---

## Étape 1 — Décide ce que tu veux construire

### Objectif

Transformer une idée générale en une première description d'application.

Nous n'avons pas encore besoin de savoir comment la programmer.

Nous avons besoin de savoir ce que nous voulons qu'elle fasse.

### Actions

1. Choisis un problème simple que tu veux résoudre.
2. Imagine une application qui pourrait aider à le résoudre.
3. Décris ce qu'elle devrait pouvoir faire.
4. Décide qui utiliserait cette application.
5. Écris une brève description de ton idée.

Par exemple :

> Je veux créer une page qui permette à un étudiant de saisir un concept et de recevoir une explication simple accompagnée d'exemples.

Nous ne savons pas encore comment le faire.

Peu importe.

Nous avons quelque chose de bien plus important :

**une intention.**

### Prompt d'apprentissage

```text
Je veux développer mon premier projet technologique en utilisant l'intelligence artificielle comme copilote.

Mon idée est :

[ÉCRIS ICI TON IDÉE]

Agis en tant que chef de projet et aide-moi à transformer cette idée en une spécification initiale très simple.

N'écris pas encore de code.

Aide-moi à identifier :

1. quel est le problème que je veux résoudre ;
2. qui utiliserait l'application ;
3. ce qu'elle devrait pouvoir faire ;
4. quelle serait la fonctionnalité minimale qui permettrait de considérer que le projet fonctionne ;
5. ce que nous pourrions ajouter par la suite.

J'apprends le développement technologique et je ne suis pas programmeur professionnel.

Explique-moi les concepts techniques lorsqu'ils apparaissent et évite de supposer des connaissances que je n'ai pas encore.
```

### Résultat

À la fin de cette étape, tu devrais avoir une description claire de ton projet.

Tu n'as pas encore programmé.

Mais tu as déjà commencé à développer.

---

## Étape 2 — Ouvre ton espace de développement avec Termux

### Objectif

Apprendre à interagir directement avec le système au moyen d'un terminal.

Tu n'as pas besoin de mémoriser beaucoup de commandes.

Tu as besoin de commencer à comprendre ce que tu fais.

### Actions

Ouvre Termux et apprends à réaliser quelques opérations de base. Si tu ne l'as pas encore, il convient de l'installer depuis F-Droid ou GitHub, qui sont les sources recommandées par le projet lui-même ; la version de Google Play a des limitations et ne peut pas être mélangée avec celle de F-Droid.

Les opérations sont :

- vérifier où tu te trouves ;
- lister les fichiers ;
- créer un dossier ;
- entrer dans un dossier ;
- revenir au dossier précédent ;
- créer des fichiers ;
- consulter des informations.

Par exemple :

```text
pwd
```

permet de savoir où nous sommes.

```text
ls
```

permet d'observer ce qui existe à l'emplacement actuel.

```text
mkdir mi-proyecto
```

crée un dossier.

```text
cd mi-proyecto
```

y entre.

Le terminal cesse d'être un écran mystérieux.

Il commence à devenir notre espace de travail.

### Prompt d'apprentissage

```text
Je veux apprendre à utiliser Termux comme espace de développement.

Agis comme mon professeur de terminal.

Je pars de zéro et je veux apprendre en faisant.

J'ai besoin de créer un dossier pour mon premier projet et d'apprendre à :

1. savoir où je me trouve ;
2. lister des fichiers ;
3. créer un dossier ;
4. entrer dans un dossier ;
5. sortir d'un dossier ;
6. créer des fichiers ;
7. consulter des informations de base.

Donne-moi les commandes une par une.

Après chaque commande, explique-moi brièvement :

· ce qu'elle fait ;
· ce qui devrait apparaître ;
· ce que signifie le résultat.

Ne me donne pas toutes les commandes d'un seul coup. Je veux avancer pas à pas et vérifier chaque résultat avant de continuer.
```

### Résultat

Tu as maintenant un dossier qui représente physiquement ton projet.

L'idée commence à avoir une existence concrète.

---

*Suite dans : « Créer ton premier projet avec l'intelligence artificielle (2/4) ».*

</div>
