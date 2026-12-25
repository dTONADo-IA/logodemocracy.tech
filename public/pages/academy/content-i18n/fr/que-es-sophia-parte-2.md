---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "4. Qu'est-ce que SOPHIA et quel est son rôle ? (2/3)"
tags:
  - sophia
  - inteligencia-artificial
  - pensamiento-critico
  - deliberacion
  - epistemologia
  - democracia-aumentada
---

<div align="justify">

# Qu'est-ce que SOPHIA et quel est son rôle ? — partie 2 sur 3

*Suite de : « Qu'est-ce que SOPHIA et quel est son rôle ? (1/3) ».*

## 10. Pertinence délibérative

Une information peut être vraie et, pourtant, ne pas être pertinente pour une discussion donnée.

Il peut aussi arriver qu'une personne présente de nombreux éléments sans que ceux-ci contribuent réellement à répondre à la question posée.

SOPHIA prend donc en compte la pertinence délibérative.

La question est :

> « Ce contenu contribue-t-il effectivement à comprendre le problème dont on discute ? »

Cette dimension permet de distinguer entre accumuler de l'information et construire un raisonnement pertinent.

---

## 11. Les atomes cognitifs et les types de document

SOPHIA utilise des **atomes cognitifs** comme unités minimales d'analyse. Il y en a aujourd'hui **20** : un pour chaque critère, et quatre critères pour chaque dimension. Chaque atome représente un schéma important pour le raisonnement, comme la contradiction, la causalité, la généralisation, la circularité, la charge émotionnelle ou le manque de preuves, entre autres.

Tous ne remplissent pas la même fonction. Certains détectent des signaux qui peuvent devenir des points d'attention. D'autres atténuent ou mettent en contexte un signal : ce sont des expressions par lesquelles l'auteur lui-même montre qu'il a déjà pris en compte la difficulté, comme « cette tension se résout ». Un constat ainsi atténué ne compte pas comme point d'attention.

**Chaque texte se lit selon son type.** Avant d'analyser, SOPHIA classe le document dans l'une de cinq natures : scientifique, informative, argumentative, politique délibérative ou normative. Elle peut aussi reconnaître des textes hybrides. La classification comprend un degré de confiance, que l'écran affiche.

Le même atome se lit différemment selon le type de texte : une contradiction n'a pas le même poids dans une étude scientifique que dans un essai. Aujourd'hui, les critères spécifiques sont définis pour les textes scientifiques, argumentatifs et politiques ; les textes informatifs et normatifs utilisent la définition générale.

Les atomes sont une couche technique de l'instrument : ils transforment des concepts d'analyse cognitive en schémas qui peuvent être examinés de manière systématique.

---

## 12. Le moteur déterministe

Une caractéristique fondamentale de SOPHIA est l'existence d'un **moteur déterministe**.

Ce moteur applique des règles, des critères et des schémas définis au préalable par l'instrument.

Sa fonction est de repérer des signaux selon une architecture explicite et traçable.

Le moteur n'utilise pas d'intelligence artificielle. Il lit le texte à la recherche de marqueurs du langage, c'est-à-dire de mots et de structures caractéristiques, et applique des règles fixes : le même texte produit toujours le même résultat. Il évalue aussi les **parcours inférentiels** complets, comme la chaîne donnée → interprétation → causalité → généralisation → proposition.

Le moteur déterministe peut se tromper, surtout parce qu'il travaille avec des marqueurs et non avec le sens complet du texte.

Un atome cognitif peut s'activer face à un fragment qui, vu dans son contexte complet, ne constitue pas réellement un problème.

Cela ne signifie pas que le constat doive disparaître.

Le constat fait partie de la trace de l'analyse et permet de savoir quelle règle s'est activée, où elle s'est activée et quel fragment a produit le signal.

La **traçabilité** est une propriété fondamentale de SOPHIA.

---

## 13. La révision ultérieure par intelligence artificielle

Après l'analyse structurelle, une deuxième couche d'intelligence artificielle, la **révision sémantique**, lit le contexte complet du document et revoit chaque constat du moteur. Pour chacun, elle décide à laquelle de ces catégories il correspond :

- **infraction confirmée :** l'auteur commet effectivement ce qui a été détecté ;
- **usage légitime :** le concept est utilisé de manière fondée ;
- **usage métadiscursif :** l'auteur parle du concept sans mal l'appliquer ;
- **usage critique :** l'auteur dénonce le mauvais usage qu'en font des tiers ;
- **usage ironique :** il y a du sarcasme ou de l'ironie ;
- **usage hypothétique :** il pose un scénario supposé, pas un fait affirmé ;
- **citation :** il paraphrase la position d'une autre personne ;
- **ambigu :** on ne peut pas déterminer l'intention de l'auteur.

Les catégories d'usage légitime, métadiscursif, critique, ironique, hypothétique et de citation sont considérées comme des faux positifs du moteur. L'infraction confirmée et l'ambiguïté ne le sont pas : dans le doute, l'ambiguïté n'annule pas le constat. Lorsque la confiance de cette révision est faible (moins de 65 %), le constat est marqué pour une révision humaine.

Cette deuxième couche apporte du contexte, mais elle ne doit pas être confondue avec le moteur déterministe et ne le modifie pas.

Le moteur montre ce qui s'est produit selon les règles de l'instrument.

La révision ultérieure aide à comprendre ce que signifie ce constat à l'intérieur du document.

Maintenir cette séparation permet de préserver la traçabilité du processus.

---

## 14. Une erreur peut aussi être une information

SOPHIA n'a pas besoin d'être infaillible pour être utile.

Supposons que le moteur repère :

> ATOMO_CAUSALIDAD

dans une phrase donnée.

Ensuite, la révision contextuelle peut conclure que la phrase était formulée comme une hypothèse (usage hypothétique) et qu'il n'y avait pas d'affirmation causale définitive.

Le constat initial reste une information.

Il permet de distinguer :

- ce que contient le texte ;
- ce que le moteur a détecté ;
- et l'interprétation contextuelle ultérieure.

Cette séparation permet aussi d'évaluer et d'améliorer l'instrument lui-même.

SOPHIA peut donc devenir un système qui non seulement analyse des contenus, mais permet aussi d'étudier son propre comportement.

---

## 15. SOPHIA comme outil de pensée critique

L'objectif final de SOPHIA n'est pas que l'utilisateur apprenne à se fier à un score.

C'est exactement le contraire.

SOPHIA cherche à ce que l'utilisateur commence à développer des questions qu'il pourra ensuite formuler par lui-même.

Par exemple :

- Quelle est exactement l'affirmation ?
- Quelles preuves la soutiennent ?
- Quelle partie est une donnée et quelle partie est une interprétation ?
- Quelle inférence est faite ?
- Y a-t-il un saut entre la prémisse et la conclusion ?
- La conclusion est-elle plus large que les preuves ?
- Utilise-t-on une hypothèse comme si c'était un fait ?
- Quels présupposés sont présents ?
- Quelle information manque-t-il ?
- Le langage utilisé influence-t-il l'interprétation ?

De cette manière, SOPHIA fonctionne aussi comme un outil de **formation épistémologique et de pensée critique**.

---

## 16. SOPHIA ne remplace pas le lecteur

Le résultat de SOPHIA doit être compris comme une **carte d'attention**.

L'instrument peut dire :

> « Cette partie mérite d'être examinée. »

Mais c'est au lecteur de décider :

> « Qu'est-ce que j'en pense après l'avoir examinée ? »

Cette différence est essentielle.

SOPHIA ne cherche pas à produire une dépendance intellectuelle envers l'intelligence artificielle.

Elle cherche à développer l'**autonomie**.

Un citoyen qui utilise SOPHIA devrait progressivement avoir moins besoin d'elle pour reconnaître :

- une prémisse faible ;
- un saut logique ;
- une généralisation excessive ;
- une affirmation mal calibrée ;
- une source insuffisante ;
- une ambiguïté ;
- ou une conclusion qui va au-delà des preuves.

---

*Suite dans : « Qu'est-ce que SOPHIA et quel est son rôle ? (3/3) ».*

</div>
