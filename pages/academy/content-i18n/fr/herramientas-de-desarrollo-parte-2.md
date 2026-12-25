---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Outils de développement (2/3)"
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

# Outils de développement — partie 2 sur 3

*Suite de : « Outils de développement (1/3) ».*

## Le cloud n'est pas de la magie

Quand nous entendons des expressions comme :

> « C'est dans le cloud. »

on dirait que nos fichiers ont simplement disparu vers quelque lieu abstrait.

Mais non.

Le cloud reste une infrastructure informatique.

Ce sont des ordinateurs. Des serveurs. Des réseaux. Des systèmes de stockage. Des services.

La différence fondamentale est que ce ne sont pas nécessairement des ordinateurs que nous possédons physiquement.

Comprendre cela aide à dissiper une partie du mystère qui entoure le développement moderne.

## Render : convertir du code en une application accessible

Nous pouvons avoir un projet qui fonctionne sur notre appareil.

Mais cela ne signifie pas qu'une autre personne puisse y accéder depuis Internet.

Pour cela, nous devons le déployer.

Des plateformes comme Render ou Vercel permettent de relier notre projet à une infrastructure qui peut exécuter notre application et la rendre accessible depuis Internet.

Nous pouvons imaginer le processus :

```text
code
  ↓
GitHub
  ↓
Render
  ↓
serveur
  ↓
Internet
  ↓
utilisateur
```

Cela représente un saut conceptuel important.

Notre code cesse d'exister seulement sur notre appareil.

Il commence à exister comme un service que d'autres personnes peuvent utiliser.

## Le serveur

Un serveur n'est pas une espèce d'ordinateur complètement différente.

C'est, fondamentalement, un ordinateur disponible pour répondre à des requêtes.

Quand quelqu'un visite une page web, son appareil effectue une requête.

Un serveur reçoit cette requête.

Il traite quelque chose.

Et il renvoie une réponse.

Nous pouvons le simplifier ainsi :

```text
utilisateur
   ↓
requête
   ↓
serveur
   ↓
traitement
   ↓
réponse
   ↓
utilisateur
```

Comprendre ce cycle est l'une des premières grandes portes vers le développement web.

## CLI : parler avec les services

CLI signifie Command Line Interface, ou interface en ligne de commande.

De nombreuses plateformes technologiques fournissent des outils CLI.

### La CLI comme langage d'intermédiation

L'une des conséquences les plus importantes des interfaces en ligne de commande est qu'elles permettent de réduire la dépendance à des interfaces graphiques complexes.

Une plateforme comme Google Cloud peut contenir des centaines d'options, de menus et de configurations. Une base de données peut avoir sa propre interface. Un service peut exiger d'apprendre une plateforme entière avant de pouvoir l'utiliser.

La CLI permet une autre stratégie.

Nous pouvons demander à une intelligence artificielle :

> « Je veux réaliser X. J'utilise ce service. Quelle commande dois-je exécuter ? »

L'IA peut nous aider à transformer notre intention en une instruction exécutable.

De cette façon, la personne n'a pas besoin de commencer par apprendre toute l'interface de la plateforme. Elle peut commencer par le problème qu'elle veut résoudre.

L'IA fonctionne alors comme une couche de traduction entre le langage humain et le langage opérationnel des outils numériques.

Le processus peut se répéter :

```text
intention → IA → commande → exécution → résultat → interprétation → commande suivante
```

Cela permet d'apprendre tout en construisant.

Cela permet de faire depuis le terminal des choses que nous pourrions aussi faire au moyen d'une interface graphique.

Par exemple :

`gcloud ...`

permet d'interagir avec Google Cloud au moyen de commandes.

Cela peut servir à :

- configurer des projets ;
- authentifier des comptes ;
- administrer des services ;
- consulter des ressources ;
- déployer des applications ;
- travailler avec des API ;
- configurer certains services d'intelligence artificielle.

L'avantage est que nous commençons à comprendre que beaucoup d'actions qui paraissent « magiques » dans une plateforme web sont simplement des instructions que nous pouvons exécuter de façon explicite.

## Google Cloud et les identifiants

Quand nous travaillons avec l'intelligence artificielle au moyen de services cloud, un autre concept fondamental apparaît :

les identifiants.

Un service a besoin de savoir qui effectue une opération donnée et de quelles permissions cette personne dispose.

C'est pourquoi nous pouvons rencontrer :

- des projets ;
- des comptes ;
- l'authentification ;
- des permissions ;
- des clés ;
- des API ;
- des quotas ;
- la facturation.

Par exemple, pour utiliser certains services de Google Cloud, nous pouvons avoir besoin de configurer un projet et d'activer les API correspondantes.

Le terminal permet de réaliser beaucoup de ces opérations au moyen d'outils CLI.

Cela peut sembler complexe au début.

Mais derrière, il y a une idée simple :

un service a besoin de savoir qui tu es, ce que tu veux utiliser et si tu as l'autorisation de le faire.

## Le crédit et le coût

Travailler avec des services d'intelligence artificielle introduit aussi une dimension qu'un humaniste doit comprendre :

l'infrastructure a des coûts.

Une application peut utiliser :

- du calcul ;
- du stockage ;
- du trafic ;
- des modèles d'intelligence artificielle ;
- des bases de données ;
- des serveurs.

C'est pourquoi il est important de distinguer entre :

avoir accès à un outil et pouvoir l'utiliser indéfiniment sans frais.

Les crédits promotionnels, les quotas gratuits et les offres sans frais peuvent être très utiles pour apprendre et expérimenter.

Mais ils font partie d'un système économique.

Le comprendre relève aussi de la culture numérique.

## Les variables d'environnement

Quand une application a besoin d'un mot de passe, d'une clé d'API ou d'un identifiant, nous ne devrions pas l'écrire directement dans le code.

Nous pouvons utiliser des variables d'environnement.

Par exemple :

`API_KEY=...`

L'idée fondamentale est de séparer :

le code des secrets nécessaires pour l'exécuter.

Cela introduit une pratique essentielle de sécurité.

Nous ne devons jamais publier accidentellement des identifiants privés dans un dépôt public.

Si un identifiant est publié par erreur, effacer le fichier ne suffit pas : Git conserve l'histoire et la clé est toujours là. Il faut la **révoquer** dans le service qui l'a émise et en créer une nouvelle. Plus tôt on le fait, plus le risque est faible.

## Le navigateur comme laboratoire

Le navigateur n'est pas non plus seulement un outil pour consommer du contenu.

Il peut devenir un laboratoire.

Nous pouvons ouvrir les outils de développement et observer :

- HTML ;
- CSS ;
- JavaScript ;
- les requêtes réseau ;
- les réponses ;
- les erreurs ;
- le stockage ;
- la console.

Cela permet d'observer ce qui se passe derrière une page web.

Une page cesse d'être une surface complètement fermée.

Nous commençons à observer ses composants.

## Les erreurs sont de l'information

L'un des changements psychologiques les plus importants quand on commence à développer consiste à changer notre relation aux erreurs.

Une erreur ne signifie pas nécessairement :

> « Je ne sais pas faire ça. »

Elle peut signifier :

> « Le système vient de me donner une information sur ce que j'ai fait. »

Un message comme `SyntaxError` nous dit qu'il existe un problème de syntaxe.

Une erreur `404` indique qu'une ressource n'a pas été trouvée.

Une erreur `500` indique qu'un problème est survenu sur le serveur.

Les erreurs sont des signaux.

Apprendre à les lire est une compétence fondamentale.

*À suivre dans : « Outils de développement (3/3) ».*

</div>
