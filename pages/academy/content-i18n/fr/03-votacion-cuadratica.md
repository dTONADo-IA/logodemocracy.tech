---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Vote quadratique (1/2)"
tags:
- votacion-cuadratica
- voto-cuadratico
- academia
- fundamentos
- democracia-aumentada
- deliberacion
- inteligencia-colectiva
---

<div align="justify">

# Vote quadratique : fondements mathématiques et théoriques

## 1. Définition du problème de décision collective

Considérons une société ou un groupe composé de $N$ agents, $i \in \{1, 2, \dots, N\}$, qui doivent prendre une décision collective binaire concernant une proposition ou un projet de loi $x \in \{0, 1\}$, où $x = 1$ représente l'approbation de la proposition et $x = 0$ son rejet.

Chaque agent $i$ attribue une évaluation ou intensité de préférence privée $u_i \in \mathbb{R}$ à l'approbation de la proposition. Si $u_i > 0$, l'agent tire un bénéfice net de l'approbation ; si $u_i < 0$, la proposition lui cause un préjudice. Selon l'approche utilitariste de Pigou-Bentham, la décision collective socialement optimale cherche à maximiser la somme du bien-être social total :

$$x^* = \arg\max_{x \in \{0,1\}} \sum_{i=1}^{N} u_i \cdot x$$

### Limites de la règle de la majorité

Dans la règle de la majorité traditionnelle (un citoyen = une voix), chaque agent émet un vote $v_i \in \{-1, +1\}$, qui n'enregistre que le signe de sa préférence et omet complètement son intensité $|u_i|$. Cela entraîne des distorsions structurelles comme le paradoxe de la tyrannie de la majorité, où une majorité aux préférences faibles ($u_i = +1$) s'impose à une minorité aux préférences profondément intenses ($u_j = -100$), réduisant de façon drastique le bien-être net de la société.

Le vote quadratique (Quadratic Voting - QV) résout cette défaillance en permettant aux votants d'acquérir et d'exprimer $v_i$ voix (où $v_i \in \mathbb{R}$ peut être positif ou négatif), moyennant un coût en jetons ou en ressources proportionnel au carré des voix émises :

$$C(v_i) = v_i^2$$

---

## 2. Dérivation du coût marginal et unicité de la fonction $Coût = V^2$

### 2.1 Dérivation à partir de l'égalité entre bénéfice marginal et coût marginal
Supposons que le résultat du vote dépende de la somme nette des voix $V = \sum_{j=1}^{N} v_j$. La probabilité que la proposition soit approuvée est modélisée par une fonction stochastique lisse d'agrégation $p(V) = P(x = 1 \mid V)$.

L'utilité espérée de l'agent $i$ lorsqu'il émet $v_i$ voix est :

$$EU_i(v_i) = u_i \cdot p\left(v_i + \sum_{j \neq i} v_j\right) - C(v_i)$$

Pour maximiser l'utilité espérée, nous dérivons par rapport à $v_i$ et égalisons le bénéfice marginal et le coût marginal (condition du premier ordre - FOC) :

$$\frac{dEU_i}{dv_i} = u_i \cdot p'(V) - C'(v_i) = 0 \implies u_i \cdot p'(V) = C'(v_i)$$

Où $p'(V) = \frac{dp}{dV}$ représente la **probabilité marginale d'être décisif (pivotalité)**.

Pour que le mécanisme incite à l'efficience formelle, la quantité de voix acquises $v_i^*$ doit être directement proportionnelle à l'intensité de préférence réelle du votant $u_i$ (c'est-à-dire $v_i^* = \alpha \cdot u_i$ pour une certaine constante globale $\alpha > 0$).

En substituant $v_i = \alpha \cdot u_i$ dans la FOC :

$$u_i \cdot p'(V) = C'(\alpha u_i) \implies C'(v_i) = \left(\frac{p'(V)}{\alpha}\right) \cdot v_i$$

À la marge d'un vote comptant de nombreux participants, $p'(V)$ est perçue comme une constante espérée exogène. Par conséquent, la fonction de coût marginal $C'(v_i)$ **doit être une fonction linéaire des voix** : $C'(v_i) = k \cdot v_i$.

### 2.2 Démonstration de l'unicité de $Coût = V^2$
Pour déterminer la forme de $C(v)$, nous exigeons que la fonction satisfasse trois propriétés axiomatiques souhaitables :

1. **Convexité stricte ($C''(v) > 0$) :** Elle pénalise de façon croissante l'acquisition de voix supplémentaires, empêchant des agents aux utilités ou aux ressources extrêmes de capturer la décision collective.
2. **Symétrie et neutralité ($C(v) = C(-v)$) :** Le coût d'expression d'une préférence pour ($v > 0$) ou contre ($v < 0$) doit être identique.
3. **Cohérence avec l'utilité marginale décroissante :** Elle exige que la réponse du votant satisfasse $v_i \propto u_i$, ce qui requiert un coût marginal linéaire $C'(v) = 2kv$.

En intégrant la fonction de coût marginal linéaire $C'(v) = 2kv$ sous la condition aux limites $C(0) = 0$ (voter zéro fois coûte zéro) :

$$C(v) = \int_{0}^{v} 2k \tau \, d\tau = k v^2$$

En normalisant la constante d'échelle à $k = 1$, il est formellement démontré que **$C(v) = v^2$ est l'unique fonction différentiable qui satisfait simultanément la symétrie, la convexité stricte et la proportionnalité marginale exacte entre voix et intensité.**

---

## 3. Théorème de révélation des préférences

### 3.1 Incitation à révéler la véritable intensité
Dans le vote quadratique, le coût marginal croissant pénalise l'exagération stratégique. Si un votant tentait d'exagérer sa préférence en augmentant artificiellement ses voix de $v_i$ à $v_i + \Delta$, le coût supplémentaire payé croît de façon quadratique :

$$\text{Coût supplémentaire} = (v_i + \Delta)^2 - v_i^2 = 2v_i \Delta + \Delta^2$$

Étant donné que le bénéfice marginal de déplacer la probabilité $p(V)$ reste pratiquement constant à la marge, l'augmentation quadratique du coût dépasse rapidement tout gain marginal espéré. Par conséquent, le point où s'égalisent bénéfice marginal et coût marginal ($C'(v_i) = u_i \cdot p'$) oblige l'agent à révéler honnêtement sa véritable intensité privée $u_i$.

### 3.2 Relation avec les mécanismes de Vickrey-Clarke-Groves (VCG)
Le paradigme VCG établit que, pour obtenir la révélation optimale de la vérité dans les décisions portant sur des biens publics, chaque individu doit payer un montant égal à l'**externalité négative** que sa présence impose au reste de la société.

| Critère | Mécanisme VCG classique | Vote quadratique (QV) |
| :--- | :--- | :--- |
| **Calcul du paiement** | Paiement exact selon la perte d'utilité imposée aux autres. | Paiement quadratique $v_i^2$ qui approxime l'externalité marginale espérée. |
| **Complexité computationnelle** | Élevée (exige de calculer des sous-problèmes d'optimisation pour chaque agent). | Faible et décentralisée (chaque agent n'évalue que son propre coût $v_i^2$). |
| **Efficience asymptotique** | Exacte pour un échantillon fini $N$. | Converge asymptotiquement vers l'efficience sociale à mesure que $N \to \infty$. |

Glen Weyl et Eric Posner ont démontré que le vote quadratique agit comme une version continue et décentralisée du mécanisme VCG : le coût $v_i^2$ reflète de manière optimale la probabilité espérée que le vote de $i$ modifie le résultat, multipliée par la perte agrégée subie par les autres participants.

### 3.3 Condition d'équilibre de Nash bayésien dans le QV
Dans un jeu à information incomplète où les évaluations $u_i$ sont des variables aléatoires i.i.d. tirées d'une distribution $F(u)$, un profil de stratégies $(v_1^*, v_2^*, \dots, v_N^*)$ constitue un **équilibre de Nash bayésien** si, pour chaque agent $i$ et toute évaluation $u_i$ :

$$v_i^*(u_i) = \arg\max_{v_i} \left\{ \mathbb{E}_{\mathbf{u}_{-i}} \left[ u_i \cdot \mathbb{I}\left(v_i + \sum_{j \neq i} v_j^*(u_j) > 0\right) \right] - v_i^2 \right\}$$

À l'équilibre de Nash symétrique, le taux espéré de pivotalité $p' = \mathbb{E}[p'(V)]$ est constant et identique pour tous les agents, ce qui assure un équilibre linéaire stable de la forme :

$$v_i^*(u_i) = \left(\frac{p'}{2}\right) u_i$$

---

*Suite dans : « Vote quadratique (2/2) ».*

</div>
