---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Créer ton premier projet avec l'intelligence artificielle (3/4)"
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

# Créer ton premier projet avec l'intelligence artificielle — partie 3 sur 4

*Suite de : « Créer ton premier projet avec l'intelligence artificielle (2/4) ».*

## Étape 8 — Connecte ton application à une intelligence artificielle

### Objectif

Nous allons maintenant intégrer l'intelligence artificielle dans le projet.

Jusqu'ici, nous avons utilisé l'IA pour nous aider à développer.

Désormais, l'IA fera aussi partie de l'application que nous construisons.

Cette différence est fondamentale.

```text
IA comme copilote
↓
nous aide à construire

IA comme composant
↓
fait partie de ce que nous construisons
```

### Actions

Selon le projet choisi, nous pourrons :

- créer ou utiliser un projet dans Google Cloud ;
- vérifier les crédits disponibles ;
- configurer la facturation nécessaire ;
- activer le service correspondant ;
- configurer l'authentification ;
- obtenir l'accès à une API ;
- effectuer une première requête ;
- recevoir une réponse ;
- afficher cette réponse dans notre application.

Au cours de cette étape apparaîtront des concepts comme :

- API ;
- authentification ;
- identifiants ;
- autorisations ;
- variables d'environnement ;
- quotas ;
- coûts.

**Un avertissement important sur les clés.** Une clé d'API ne doit jamais être écrite dans le code qui s'exécute dans le navigateur (le HTML, le CSS ou le JavaScript du site), car n'importe qui peut la voir en inspectant la page. Les appels à l'API doivent passer par ton propre serveur, qui garde la clé dans une variable d'environnement. Si ton projet n'est qu'un site statique, tu devras ajouter cette pièce intermédiaire. Demande à l'IA de t'aider à la concevoir.

Nous n'avons pas besoin de tous les apprendre d'un coup.

Nous les comprendrons peu à peu, parce que nous avons besoin de les utiliser.

### Prompt d'apprentissage

```text
Je veux connecter mon application web à un service d'intelligence artificielle au moyen d'une API.

J'apprends le développement et j'ai besoin que tu me guides pas à pas.

Mon projet est actuellement :

· développé localement ;
· versionné avec Git ;
· hébergé sur GitHub ;
· déployé sur Render.

Je veux utiliser Google Cloud et les services d'intelligence artificielle disponibles pour mon compte.

D'abord, aide-moi à déterminer :

1. de quel service j'ai besoin ;
2. ce que je dois configurer ;
3. de quels identifiants ou permissions j'ai besoin ;
4. quelles informations doivent rester privées ;
5. comment utiliser des variables d'environnement ;
6. comment effectuer une première requête à l'API ;
7. comment recevoir la réponse ;
8. comment l'afficher dans mon application.

N'invente pas de configurations.

Avant chaque étape, dis-moi ce que nous essayons d'obtenir et pourquoi.

Quand nous aurons besoin d'utiliser le terminal ou une CLI, donne-moi la commande exacte et explique-moi ce qu'elle fait.
```

### Résultat

Ton site commence à communiquer avec une intelligence artificielle.

L'application ne se contente plus de présenter des informations.

Elle peut maintenant traiter une requête et recevoir une réponse d'un modèle d'IA.

---

## Étape 9 — Développe ta propre fonctionnalité avec l'IA comme copilote

### Objectif

C'est maintenant que commence la partie la plus importante de l'exercice.

Jusqu'ici, nous avons suivi un chemin relativement défini.

Tu dois maintenant décider ce que tu veux que fasse ton application.

L'IA sera ton copilote.

Toi, tu définis l'intention.

L'intelligence artificielle aide à traduire cette intention en décisions techniques et en code.

### Actions

1. Décide d'une nouvelle fonctionnalité.
2. Explique-la en langage naturel.
3. Demande à l'IA de transformer ton idée en spécification.
4. Demande-lui d'identifier les fichiers qu'il faudra modifier.
5. Demande des instructions techniques.
6. Implémente les changements.
7. Teste la fonctionnalité.
8. Lis les erreurs.
9. Corrige.
10. Enregistre une nouvelle version avec Git.
11. Envoie-la sur GitHub.
12. Déploie à nouveau.

Nous pouvons représenter le processus ainsi :

```text
idée
↓
spécification
↓
instructions
↓
code
↓
test
↓
erreur
↓
correction
↓
Git
↓
GitHub
↓
Render
```

Ce cycle peut se répéter de nombreuses fois.

Et c'est précisément là que commence le véritable développement.

### Prompt d'apprentissage

```text
Je veux développer une nouvelle fonctionnalité pour mon application.

La fonctionnalité que je veux est :

[DÉCRIS ICI TON IDÉE]

Agis comme mon copilote de développement.

Je ne veux pas que tu te contentes d'écrire du code.

Je veux que tu m'aides à développer la fonctionnalité en suivant ce processus :

1. comprendre mon intention ;
2. la transformer en une spécification technique ;
3. identifier quels fichiers doivent être modifiés ;
4. expliquer ce qui devrait changer dans chaque fichier ;
5. proposer une implémentation simple ;
6. écrire uniquement le code nécessaire ;
7. m'indiquer comment le tester ;
8. m'aider à interpréter les erreurs ;
9. les corriger si elles apparaissent.

Garde le code modulaire, court et facile à réviser.

Ne réécris pas des fichiers complets si nous avons seulement besoin d'en modifier une petite partie.

Inclus de brefs commentaires dans les blocs importants.

N'ajoute pas de fonctionnalités que je ne t'ai pas demandées.

Avant de modifier le code, explique-moi ce que nous allons faire et attends ma confirmation.
```

### Résultat

Tu développes maintenant ta propre fonctionnalité.

L'intelligence artificielle n'est plus seulement un outil qui répond à des questions.

Elle devient un copilote au sein d'un processus de développement.

---

## Étape 10 — Publie ta première application

### Objectif

Boucler le cycle complet.

Nous n'apprenons plus des outils de façon isolée.

Nous les intégrons.

### Actions

Avant de publier la version finale :

1. teste l'application ;
2. vérifie les fonctionnalités principales ;
3. examine les erreurs ;
4. assure-toi qu'aucun identifiant n'est exposé ;
5. enregistre une version stable avec Git ;
6. envoie la version sur GitHub ;
7. déploie à nouveau sur Render ;
8. ouvre l'URL publique ;
9. teste l'application depuis un autre appareil ;
10. partage le résultat avec une autre personne.

La séquence complète est :

```text
IDÉE
↓
TERMUX
↓
FICHIERS
↓
HTML + CSS + JAVASCRIPT
↓
GIT
↓
GITHUB
↓
RENDER
↓
API
↓
GOOGLE CLOUD
↓
INTELLIGENCE ARTIFICIELLE
↓
APPLICATION
↓
UTILISATEUR
```

Et derrière tout cela, il existe un processus bien plus important :

```text
question
↓
idée
↓
action
↓
résultat
↓
erreur
↓
interprétation
↓
correction
↓
apprentissage
↓
nouvelle action
```

---

## Ce que tu viens d'apprendre

Il est possible qu'au départ tu aies pensé que cet exercice consistait à apprendre :

- Termux ;
- Git ;
- GitHub ;
- Render ;
- HTML ;
- CSS ;
- JavaScript ;
- API ;
- Google Cloud ;
- intelligence artificielle.

Mais ce n'était pas réellement l'objectif.

L'objectif était de vivre un processus complet de développement.

Tu sais maintenant qu'une application peut commencer par une idée exprimée en langage naturel.

Cette idée peut se transformer en spécification.

La spécification peut devenir du code.

Le code peut s'organiser en fichiers.

Les fichiers peuvent être versionnés.

Les versions peuvent être stockées sur GitHub.

Le projet peut être déployé sur un serveur.

Le serveur peut communiquer avec une API.

L'API peut se connecter à un modèle d'intelligence artificielle.

Et tout ce système peut finir par devenir une application qu'une autre personne peut utiliser.

---

*Suite dans : « Créer ton premier projet avec l'intelligence artificielle (4/4) ».*

</div>
