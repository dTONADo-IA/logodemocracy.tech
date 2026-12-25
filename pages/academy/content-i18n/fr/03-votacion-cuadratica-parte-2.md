---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Vote quadratique (2/2)"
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

# Vote quadratique — partie 2 sur 2

*Suite de : « Vote quadratique (1/2) ».*

## 4. Interprétation statistique et agrégation

### 4.1 Formule de calcul du résultat agrégé
Étant donné un ensemble de voix émises $\{v_1, v_2, \dots, v_N\}$ et les coûts associés $C_i = v_i^2$ :

* **Résultat net des voix ($V_{\text{total}}$) :**
  $$V_{\text{total}} = \sum_{i=1}^{N} v_i$$
* **Décision sociale finale ($X$) :**
  $$X = \begin{cases} 1 & \text{si } V_{\text{total}} > 0 \\ 0 & \text{si } V_{\text{total}} \le 0 \end{cases}$$
* **Coût / recette totale ($C_{\text{total}}$) :**
  $$C_{\text{total}} = \sum_{i=1}^{N} v_i^2$$
* **Estimateur de l'intensité moyenne pondérée ($\bar{u}_{\text{est}}$) :**
  $$\bar{u}_{\text{est}} = \frac{1}{\alpha N} \sum_{i=1}^{N} v_i = \frac{\bar{v}}{\alpha}$$
  où $\bar{v} = \frac{1}{N} \sum v_i$ est la moyenne d'échantillon des voix émises et $\alpha = \frac{p'}{2}$.

### 4.2 Relation avec la règle de la majorité et propriétés asymptotiques
Alors que la règle de la majorité ordinaire approxime la **médiane** des préférences en ignorant la grandeur des valeurs, le vote quadratique agrège linéairement les intensités pour estimer la **moyenne de la population** du bien-être.

**Propriété asymptotique :** À mesure que le nombre de votants augmente ($N \to \infty$), la probabilité de prendre la décision socialement efficiente (celle qui maximise $\sum u_i$) sous QV tend vers $1$, conformément à la loi des grands nombres appliquée à la distribution d'échantillonnage des intensités réelles.

### 4.3 Interprétation statistique
Statistiquement, le mécanisme d'agrégation du QV fonctionne comme un estimateur sans biais de la moyenne du bien-être social. Chaque vote $v_i$ agit comme un échantillon bruité de l'intensité sous-jacente $u_i$. En additionnant les voix $V_{\text{total}}$, la variance individuelle du bruit se réduit à un rythme $O(1/\sqrt{N})$, ce qui permet au signal agrégé $V_{\text{total}}$ de répondre avec précision au signe de la véritable moyenne du bien-être civique $\mathbb{E}[u]$.

---

## 5. Hypothèses et limites mathématiques

### 5.1 Hypothèses sur la distribution des préférences
La validité du théorème de révélation dans le QV requiert les hypothèses théoriques suivantes :

* **Préférences quasi linéaires :** La fonction d'utilité de l'agent doit être additivement séparable et linéaire en argent ou en jetons : $U_i(x, c_i) = u_i \cdot x - c_i$. Cela évite que les effets de richesse faussent la disposition marginale à payer.
* **Évaluations i.i.d. :** On suppose que les intensités $u_i$ sont indépendantes et identiquement distribuées, avec une variance finie.

### 5.2 Comportement sous des préférences non linéaires
Si les agents présentent une **aversion au risque** ou une utilité marginale décroissante par rapport aux jetons/à la richesse (p. ex. une utilité logarithmique $U(w) = \ln w$), le taux marginal de substitution entre voix et argent varie selon le patrimoine du citoyen. Un citoyen aux faibles ressources percevra un coût d'utilité réel plus élevé pour chaque jeton dépensé qu'un citoyen fortuné, ce qui fausse la relation $v_i \propto u_i$ et introduit un biais si l'on ne prévoit pas une attribution équitable et non transférable de jetons.

### 5.3 Conditions d'équilibre de Nash et leurs limites
Dans des environnements pratiques, l'équilibre de Nash théorique se heurte à trois limites structurelles :

1. **Collusion (cartels de votants) :**
   Si $k$ agents ayant une préférence identique $u$ coordonnent leurs votes pour émettre un total de $V$ unités, le coût pour un seul votant isolé serait $V^2$. Si le groupe se répartit l'achat en attribuant $v = V/k$ à chaque membre, le coût total du groupe se réduit à :
   $$\text{Coût Groupe} = k \cdot \left(\frac{V}{k}\right)^2 = \frac{V^2}{k}$$
   La collusion réduit le coût d'un facteur $1/k$, faussant le poids des blocs organisés.
2. **Attaques Sybil (fausses identités multiples) :**
   C'est la conséquence directe du problème de collusion : un seul individu qui crée $k$ fausses identités peut fragmenter son vote $V$ entre ses $k$ comptes, en ne payant que $V^2/k$. La prévention mathématique de cette attaque requiert des mécanismes strictement rigoureux d'identité numérique unique ou de Proof of Personhood.
3. **Vote stratégique et information asymétrique :**
   S'il existe une information parfaite sur les intentions des autres (p. ex. grâce à des sondages précis), des votants aux intensités faibles peuvent faire du *free-riding* en comptant sur les voix d'autrui, ou gonfler démesurément leur dépense dans des scénarios de forte incertitude.

---

## 6. Intégration dans le modèle LogoDémocratie

Dans le modèle de LogoDémocratie, le vote quadratique constitue le moteur mathématique central de l'agrégation des préférences pour l'attribution des budgets participatifs, la priorisation de l'agenda législatif au Congrès virtuel et l'équilibre pondéré entre les recommandations du Panel d'experts et la volonté civique. En remplaçant les votes binaires polarisants par une mesure précise de l'intensité citoyenne, LogoDémocratie assure des décisions qui optimisent le bien-être collectif.

Ce document contient les fondements mathématiques complets. Le Roi-philosophe (tuteur cognitif d'IA) est conçu pour traduire ces concepts à des niveaux d'abstraction adaptés à chaque citoyen, à l'aide d'exemples interactifs, de simulations et de questions guidées. L'expérience d'apprentissage n'exige pas que le citoyen mémorise les démonstrations, mais qu'il en comprenne les implications pratiques.

</div>
