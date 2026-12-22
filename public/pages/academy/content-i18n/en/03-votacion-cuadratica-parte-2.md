---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Quadratic Voting (2/2)"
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

# Quadratic Voting — part 2 of 2

*Continued from: “Quadratic Voting (1/2)”.*

## 4. Statistical Interpretation and Aggregation

### 4.1 Formula for Calculating the Aggregate Result
Given a set of votes cast $\{v_1, v_2, \dots, v_N\}$ and the associated costs $C_i = v_i^2$:

* **Net Vote Result ($V_{\text{total}}$):**
  $$V_{\text{total}} = \sum_{i=1}^{N} v_i$$
* **Final Social Decision ($X$):**
  $$X = \begin{cases} 1 & \text{if } V_{\text{total}} > 0 \\ 0 & \text{if } V_{\text{total}} \le 0 \end{cases}$$
* **Total Cost / Revenue ($C_{\text{total}}$):**
  $$C_{\text{total}} = \sum_{i=1}^{N} v_i^2$$
* **Estimator of the Weighted Mean Intensity ($\bar{u}_{\text{est}}$):**
  $$\bar{u}_{\text{est}} = \frac{1}{\alpha N} \sum_{i=1}^{N} v_i = \frac{\bar{v}}{\alpha}$$
  where $\bar{v} = \frac{1}{N} \sum v_i$ is the sample mean of the votes cast and $\alpha = \frac{p'}{2}$.

### 4.2 Relationship with Majority Rule and Asymptotic Properties
While ordinary majority rule approximates the **median** of preferences, ignoring the magnitude of the values, Quadratic Voting linearly aggregates intensities to estimate the **population mean** of welfare.

**Asymptotic Property:** As the number of voters grows ($N \to \infty$), the probability of making the socially efficient decision (the one that maximizes $\sum u_i$) under QV tends to $1$, in accordance with the Law of Large Numbers on the sampling distribution of real intensities.

### 4.3 Statistical Interpretation
Statistically, the aggregation mechanism in QV works as an unbiased estimator of mean social welfare. Each vote $v_i$ acts as a noisy sample of the underlying intensity $u_i$. When the votes $V_{\text{total}}$ are added up, the individual variance of the noise is reduced at a rate of $O(1/\sqrt{N})$, allowing the aggregate signal $V_{\text{total}}$ to respond accurately to the sign of the true average of civic welfare $\mathbb{E}[u]$.

---

## 5. Assumptions and Mathematical Limits

### 5.1 Assumptions about the Distribution of Preferences
The validity of the Revelation Theorem in QV requires the following theoretical assumptions:

* **Quasilinear Preferences:** The agent's utility function must be additively separable and linear in money or tokens: $U_i(x, c_i) = u_i \cdot x - c_i$. This prevents wealth effects from distorting the marginal willingness to pay.
* **i.i.d. Valuations:** The intensities $u_i$ are assumed to be independent and identically distributed with finite variance.

### 5.2 Behavior under Nonlinear Preferences
If agents display **risk aversion** or diminishing marginal utility with respect to tokens/wealth (e.g., logarithmic utility $U(w) = \ln w$), the marginal rate of substitution between votes and money varies according to the citizen's wealth. A citizen with few resources will perceive a greater real utility cost for each token spent than a wealthy citizen, distorting the relationship $v_i \propto u_i$ and introducing a bias if an equitable and non-transferable allocation of tokens is not provided.

### 5.3 Nash Equilibrium Conditions and Their Limitations
In practical settings, the theoretical Nash equilibrium faces three structural limitations:

1. **Collusion (Voter Cartels):**
   If $k$ agents with identical preference $u$ coordinate their votes to cast a total of $V$ units, the cost for a single isolated voter would be $V^2$. If the group splits the purchase by assigning $v = V/k$ to each member, the total cost of the group is reduced to:
   $$\text{Group Cost} = k \cdot \left(\frac{V}{k}\right)^2 = \frac{V^2}{k}$$
   Collusion reduces the cost by a factor of $1/k$, distorting the weight of organized blocs.
2. **Sybil Attacks (Multiple False Identities):**
   This is the direct consequence of the collusion problem: a single individual who creates $k$ false identities can split their vote $V$ among their $k$ accounts, paying only $V^2/k$. The mathematical prevention of this attack requires strict mechanisms of Unique Digital Identity or Proof of Personhood.
3. **Strategic Voting and Asymmetric Information:**
   If there is perfect information about the intentions of the rest (e.g., through accurate polls), voters with low intensities can engage in *free-riding*, relying on the votes of others, or disproportionately inflate their spending in scenarios of high uncertainty.

---

## 6. Integration into the Logodemocracy Model

In the Logodemocracy model, Quadratic Voting constitutes the central mathematical engine for aggregating preferences in the allocation of participatory budgets, the prioritization of the legislative agenda in the Virtual Congress and the weighted balance between the recommendations of the Panel of Experts and the civic will. By replacing polarizing binary votes with a precise measurement of citizen intensity, Logodemocracy ensures decisions that optimize collective welfare.

This document contains the complete mathematical foundations. The Philosopher King (AI Cognitive Tutor) is designed to translate these concepts into levels of abstraction suitable for each citizen, using interactive examples, simulations and guided questions. The learning experience does not require citizens to memorize the proofs, but rather to understand their practical implications.

</div>
