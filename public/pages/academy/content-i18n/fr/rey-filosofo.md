---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "6. Roi-philosophe : un tuteur cognitif pour développer la pensée critique (1/2)"
tags:
  - rey-filosofo
  - pensamiento-critico
  - aprendizaje
  - metacognicion
  - zona-de-desarrollo-proximo
  - personalizacion
  - ciudadania
  - academia
  - inteligencia-artificial
---

<div align="justify">

# Roi-philosophe : un tuteur cognitif pour développer la pensée critique

## Question centrale

Comment une intelligence artificielle peut-elle aider une personne à mieux comprendre ce qu'elle lit, sans penser à sa place et sans conserver sur elle des choses qu'elle ne puisse ni voir ni discuter ?

## Idée centrale

Le Roi-philosophe est le **tuteur cognitif personnalisé** de LogoDemocracy. Il accompagne la compréhension de la lecture : il aide à comprendre un texte, à détecter ce qu'il suppose et à y revenir avec une meilleure compréhension. Il s'adapte à la personne à partir des éléments qu'elle produit elle-même en lisant, et non à partir d'étiquettes.

Sa promesse est écrite dans l'interface elle-même :

> éléments observés → carte d'apprentissage → zone proximale de développement → adaptation

et l'adaptation doit pouvoir **être expliquée et retracée**. Tout ce que le système croit à ton sujet peut être lu, discuté et effacé. Ce n'est pas une note : c'est une hypothèse.

Le nom vient de Platon : dans *La République*, les cités cesseront de souffrir de leurs maux quand les philosophes gouverneront, ou quand ceux qui gouvernent philosopheront vraiment. LogoDemocracy explore une autre possibilité : que n'importe qui apprenne à penser avec ce soin. C'est pourquoi l'écran d'accueil dit « Le Roi-philosophe, c'est toi » et déclare une intention : *nous ne voulons pas capter ton attention, nous voulons te la rendre*.

---

## 1. Ce qui existe aujourd'hui et ce qui est une proposition

**En fonctionnement aujourd'hui (bêta).**

- **Le tuteur**, disponible dans l'Académie (où il connaît le document que tu lis), sur la page du Roi-philosophe et depuis SOPHIA et LOGOS.
- **Cinq microtests** facultatifs qui ouvrent ton profil.
- **L'hypothèse d'apprentissage :** elle est calculée à partir des éléments recueillis, expliquée avec des mots, et peut être remise en question et effacée.
- **La Bibliothèque personnelle :** des cours de cinq documents sur ce que tu veux apprendre.
- **Quatre onglets :** Accueil, Mon profil d'apprentissage, Ma bibliothèque et Mon compte.
- **Des éléments d'autres modules :** les mathématiques de Principia s'ajoutent déjà à ton hypothèse.

**Proposition, pas encore en fonctionnement.**

- Vérifier la compréhension par rapport aux idées clés de chaque document avec une règle fixe. Aujourd'hui, c'est l'IA qui décide, et c'est indiqué ainsi.
- Bandes dessinées : auteurs indépendants et bibliothèques ouvertes, lues dans l'Académie et reliées à ces mêmes éléments.
- Enregistrer si tu comprends mieux avec l'image ou avec le texte.
- Que « En quoi est-ce semblable ? » et les autres modules apportent des éléments. Aujourd'hui, ils ne le font pas.

## 2. Comment le tuteur dialogue

Il suit un contrat de réponse, qui cherche à produire de la compréhension et non à étaler des connaissances :

- Il explique avec clarté, avec des exemples quand ils aident, et n'utilise pas par défaut la méthode socratique : si la question est directe, il répond directement.
- Par défaut, il répond en deux à cinq phrases courtes, et ne développe que si c'est nécessaire.
- **Il n'écrit pas de code.** Si on le lui demande, il renvoie à un autre outil, même s'il peut aider à réfléchir au problème.
- Depuis SOPHIA, il connaît les points d'attention de l'analyse, mais pas ses scores : le système supprime les champs d'évaluation interne avant de les lui transmettre. Depuis LOGOS, il sait que sa tâche est d'aider à comprendre un désaccord et non de décider qui a raison.

Chaque réponse peut être accompagnée d'une explication de **pourquoi il t'a répondu ainsi**, calculée avec des règles et non avec l'IA.

## 3. L'échelle d'aide

Dans l'Académie, chaque question sur un document ouvre un **épisode de compréhension**, qui se termine quand tu expliques l'idée avec tes mots. En attendant, tu peux demander de l'aide échelon par échelon, du plus léger au plus complet :

| Ce que tu demandes | Ce que fait le tuteur | Niveau d'aide |
|---|---|---|
| Expliquer avec tes mots | Il compare ton explication au texte | 0 |
| Une question ou un indice | Il oriente sans donner l'explication complète | 1 |
| Un exemple, une comparaison, l'idée générale ou un pas à pas | Il soutient sans tout résoudre | 2 |
| « Explique-moi tout » | Il donne l'explication complète | 3 |

Le niveau de l'épisode est l'aide maximale que tu as reçue avant de réussir à expliquer l'idée. C'est le serveur qui le calcule à partir de son propre registre, pas le navigateur ni le modèle. Que le tuteur décide si tu as réussi à expliquer ou non (*réussi, partiel, non réussi*) est une **inférence de l'IA**, et cela t'est indiqué ainsi.

Sous « Vérifie ta compréhension », à la fin de chaque document, tu peux expliquer l'idée centrale avec tes mots et l'envoyer au tuteur ; ce résultat s'ajoute à ton hypothèse.

## 4. L'hypothèse d'apprentissage

C'est la pièce centrale. Elle s'élabore à partir de trois types d'éléments : les **microtests** (qui l'ouvrent), ce qui se passe quand tu **lis avec le tuteur** (qui la soutient ou la corrige) et ce que **tu dis** à son sujet. L'hypothèse n'est pas enregistrée : elle est toujours recalculée à partir des éléments, avec un moteur déterministe. Les mêmes éléments produisent toujours le même résultat, et si tu effaces des éléments, l'hypothèse change.

Il y a deux types d'hypothèses :

**De forme :** comment tu abordes un contenu. Les microtests mesurent trois dimensions : comment tu entres dans un contenu (exemple, principe, analogie ou séquence), comment tu reconstruis à quoi sert une partie et comment tu détectes ce qu'un raisonnement tient pour acquis. Le microtest propose ; la pratique décide. Si tes épisodes de lecture réussis indiquent une forme d'entrée différente de celle que tu as cochée dans le test, l'hypothèse passe à *en cours de révision* : **le tuteur suit la pratique, pas le questionnaire**.

**De zone proximale de développement :** de combien d'aide tu as besoin pour expliquer une idée. Chaque épisode clos tombe dans une zone : *autonomie* (tu as réussi sans aide), *zone proximale de développement* (avec une aide de niveau 1 ou 2), *appui important* (avec une aide complète) ou *hors de portée* (tu n'as pas réussi, même avec une aide complète). Elle se calcule par document et globalement, sur les derniers résultats.

Les états sont des mots, jamais des nombres : *initiale, soutenue, en cours de révision* et *remise en question par toi*. Chaque hypothèse est accompagnée de son **pourquoi** en langage simple, avec les éléments qui la soutiennent.

*Suite dans : « Roi-philosophe : un tuteur cognitif pour développer la pensée critique (2/2) ».*

</div>
