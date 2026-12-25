---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "4. L'algorithme du facteur (4/5)"
tags:
- alfabetizacion-digital
- inteligencia-artificial
- metodologia
- algoritmo-del-cartero
- cognicion-distribuida
- zona-de-desarrollo-proximo
- pensamiento-critico
- agentes
- humanidades-digitales
---

<div align="justify">

# L'algorithme du facteur — partie 4 sur 5

*Suite de : « L'algorithme du facteur (3/5) ».*

## 9. Vertus et possibilités d'application

Les vertus qui suivent sont **potentielles**. Chacune dépend de conditions que la méthode ne garantit pas par elle-même.

| Vertu | Ce qu'elle permet | Condition pour qu'elle se concrétise |
| --- | --- | --- |
| Accessibilité | Que des personnes sans formation spécialisée participent à des problèmes complexes | Qu'elles sachent bien formuler le problème et reconnaître quand elles ne comprennent pas |
| Amplification cognitive | Articuler des capacités que la personne ne possède pas | Que les agents soient fiables dans la tâche concrète et qu'il y ait vérification |
| Complémentarité | Confronter des perspectives et des spécialités différentes | Que les rôles soient bien définis et que le contexte parvienne complet à chaque agent |
| Confrontation | Opposer hypothèses, solutions et arguments | Que l'examinateur soit réellement indépendant et ne répète pas le biais de l'auteur |
| Apprentissage situé | Apprendre en résolvant un problème réel | Que la personne demande des explications et ne se limite pas à exécuter |
| Adaptabilité | S'appliquer à des domaines autres que la programmation | Qu'il existe des environnements où vérifier les résultats dans ce domaine |
| Autonomie | Développer progressivement ses propres capacités | Que l'appui diminue avec le temps et que la personne s'exerce sans lui |
| Démocratisation de la connaissance | Ouvrir la participation intellectuelle sans formation préalable étendue | Qu'il y ait un accès équitable aux systèmes et une formation pour les utiliser avec discernement |

**Applications possibles.** La méthode ne se limite pas au logiciel. On peut penser, par exemple, à un historien qui veut explorer des archives numériques, à une organisation qui doit repenser un processus ou à un citoyen qui cherche à comprendre une démarche administrative complexe. Dans chaque cas, il faut un environnement où confronter ce qui est proposé à la réalité : les archives, le processus en cours, l'organisme public. Là où un tel environnement n'existe pas, la méthode perd son point d'appui le plus solide, car les agents ne peuvent être confrontés qu'entre eux.

**La démocratisation, avec prudence.** C'est la vertu la plus attrayante et la plus facile à surestimer. Abaisser la barrière d'entrée n'équivaut pas à abaisser la barrière de qualité : qui ne peut pas juger un résultat ne peut pas non plus savoir s'il a été trompé par lui. La démocratisation réelle dépend de ce que l'on enseigne aussi à vérifier.

## 10. Limites, risques et conditions de fonctionnement

Multiplier les intelligences impliquées ne garantit pas la qualité du résultat. La qualité dépend des informations transportées, de l'attribution des fonctions, de la capacité d'évaluation et de la vérification des conclusions. Un groupe d'agents peut se tromper ensemble, et avec plus d'aisance.

| Risque | Comment il se manifeste | Ce qui l'atténue |
| --- | --- | --- |
| Hallucinations et erreurs | L'agent affirme avec assurance quelque chose de faux ou d'inexistant (Ji et al., 2023) | Vérifier dans l'environnement ; ne pas accepter de données, de citations ou de code sans les contrôler |
| Fausse impression de comprendre | La personne a l'impression de comprendre parce que l'explication est fluide (Rozenblit et Keil, 2002) | Reformuler avec ses propres mots ; prédire ce que fera le système avant de l'exécuter |
| Dépendance excessive | La personne cesse d'exercer son jugement et délègue la décision ; la recherche sur l'automatisation décrit cet usage indu (Parasuraman et Riley, 1997) | Se réserver des décisions clés ; s'exercer sans appui ; garder des solutions de rechange |
| Perte de contexte lors du transport | Un agent reçoit un résumé incomplet et décide sans connaître l'élément décisif | Documenter décisions et contraintes ; transmettre le contexte complet, pas seulement la dernière question |
| Erreurs d'interprétation du facteur | Il comprend mal une réponse et la transmet déformée | Demander à l'agent d'expliquer avec d'autres mots ; comparer avec une seconde lecture |
| Fausse confiance dans l'audit d'une autre IA | On tient pour validé ce qui a seulement été approuvé par un autre modèle | Exiger des preuves exécutables (tests, résultats) ; traiter l'audit comme une hypothèse |
| Absence de vérification réelle | Le cycle se referme entre modèles et ne touche jamais le monde | Toujours refermer le cycle dans un environnement d'exécution |
| Dilution de la responsabilité | « C'est l'IA qui l'a dit » remplace une décision assumée | La responsabilité est humaine et doit rester explicite |

**Sur l'audit croisé.** Il est tentant de supposer qu'un second modèle corrige le premier. Il y a des raisons d'être optimiste, comme le bénéfice observé du débat entre modèles dans des tâches de test (Du et al., 2023). Mais il existe aussi un biais documenté : les modèles de langage peuvent préférer les textes qu'ils génèrent eux-mêmes à ceux des autres (Panickssery et al., 2024), et des modèles entraînés avec des données et des méthodes semblables peuvent partager des erreurs. Un audit réalisé par une autre IA apporte un second avis, pas une preuve. La preuve, c'est l'exécution dans le monde.

**Le facteur n'est pas un intermédiaire passif.** Son jugement est une condition centrale de la méthode, et ici la métaphore du facteur s'avère insuffisante. La méthode ne fonctionne que si celui qui transporte interroge, compare et décide aussi.

**Conditions minimales de fonctionnement.** À partir de ce qui précède, la méthode paraît raisonnable quand ces conditions sont remplies, et peu fiable quand elles font défaut :

1. Il existe un environnement où les résultats peuvent être vérifiés.
2. La personne conserve et exerce le droit de décider.
3. Le contexte pertinent est transporté en entier et reste documenté.
4. Les résultats importants sont confrontés à des preuves, pas seulement à un autre modèle.
5. La personne essaie de comprendre ce qu'elle construit, au moins dans ses points critiques.
6. On reconnaît à l'avance quels types d'erreurs seraient coûteux, et l'on exige dans ces cas une vérification supplémentaire ou l'aide d'un spécialiste.

La dernière condition mérite d'être soulignée. Il y a des domaines, comme la santé, le droit ou la sécurité de systèmes réels, où une erreur non détectée a des conséquences graves. Là, la méthode ne remplace pas le spécialiste ; tout au plus aide-t-elle la personne à se préparer à dialoguer avec lui.

*À suivre dans : « L'algorithme du facteur (5/5) ».*

</div>
