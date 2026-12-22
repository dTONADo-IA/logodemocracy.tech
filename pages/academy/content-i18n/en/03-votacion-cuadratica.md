---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Quadratic Voting (1/2)"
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

# Quadratic Voting: Mathematical and Theoretical Foundations

## 1. Definition of the Collective Decision Problem

Consider a society or group made up of $N$ agents, $i \in \{1, 2, \dots, N\}$, who must make a binary collective decision on a proposal or bill $x \in \{0, 1\}$, where $x = 1$ represents approval of the proposal and $x = 0$ its rejection.

Each agent $i$ assigns a private valuation or intensity of preference $u_i \in \mathbb{R}$ to the approval of the proposal. If $u_i > 0$, the agent obtains a net benefit from approval; if $u_i < 0$, the proposal causes the agent harm. Under the Pigou-Bentham utilitarian approach, the socially optimal collective decision seeks to maximize the sum of total social welfare:

$$x^* = \arg\max_{x \in \{0,1\}} \sum_{i=1}^{N} u_i \cdot x$$

### Limitations of Majority Rule

Under traditional majority rule (one citizen = one vote), each agent casts a vote $v_i \in \{-1, +1\}$, recording only the sign of their preference but completely omitting its intensity $|u_i|$. This brings structural distortions such as the paradox of the tyranny of the majority, where a majority with weak preferences ($u_i = +1$) prevails over a minority with profoundly intense preferences ($u_j = -100$), drastically reducing the net welfare of society.

Quadratic Voting (QV) solves this flaw by allowing voters to acquire and cast $v_i$ votes (where $v_i \in \mathbb{R}$ can be positive or negative), incurring a cost in tokens or resources proportional to the square of the votes cast:

$$C(v_i) = v_i^2$$

---

## 2. Derivation of Marginal Cost and Uniqueness of the Function $Cost = V^2$

### 2.1 Derivation from the Equality between Marginal Benefit and Marginal Cost
Suppose that the outcome of the vote depends on the net sum of votes $V = \sum_{j=1}^{N} v_j$. The probability that the proposal is approved is modeled by a smooth stochastic aggregation function $p(V) = P(x = 1 \mid V)$.

The expected utility for agent $i$ of casting $v_i$ votes is:

$$EU_i(v_i) = u_i \cdot p\left(v_i + \sum_{j \neq i} v_j\right) - C(v_i)$$

To maximize expected utility, we differentiate with respect to $v_i$ and set marginal benefit equal to marginal cost (First-Order Condition - FOC):

$$\frac{dEU_i}{dv_i} = u_i \cdot p'(V) - C'(v_i) = 0 \implies u_i \cdot p'(V) = C'(v_i)$$

Where $p'(V) = \frac{dp}{dV}$ represents the **marginal probability of being decisive (pivotality)**.

For the mechanism to incentivize formal efficiency, the number of votes acquired $v_i^*$ must be directly proportional to the voter's real intensity of preference $u_i$ (that is, $v_i^* = \alpha \cdot u_i$ for some global constant $\alpha > 0$).

Substituting $v_i = \alpha \cdot u_i$ into the FOC:

$$u_i \cdot p'(V) = C'(\alpha u_i) \implies C'(v_i) = \left(\frac{p'(V)}{\alpha}\right) \cdot v_i$$

At the margin of a vote with many participants, $p'(V)$ is perceived as an exogenous expected constant. Therefore, the marginal cost function $C'(v_i)$ **must be a linear function of the votes**: $C'(v_i) = k \cdot v_i$.

### 2.2 Proof of the Uniqueness of $Cost = V^2$
To determine the form of $C(v)$, we require the function to satisfy three desirable axiomatic properties:

1. **Strict Convexity ($C''(v) > 0$):** It increasingly penalizes the acquisition of additional votes, preventing agents with extreme utilities or resources from capturing the collective decision.
2. **Symmetry and Neutrality ($C(v) = C(-v)$):** The cost of expressing a preference in favor ($v > 0$) or against ($v < 0$) must be identical.
3. **Consistency with Diminishing Marginal Utility:** It requires that the voter's response satisfy $v_i \propto u_i$, which calls for a linear marginal cost $C'(v) = 2kv$.

Integrating the linear marginal cost function $C'(v) = 2kv$ under the boundary condition $C(0) = 0$ (voting zero times costs zero):

$$C(v) = \int_{0}^{v} 2k \tau \, d\tau = k v^2$$

Normalizing the scale constant to $k = 1$, it is formally proven that **$C(v) = v^2$ is the only differentiable function that simultaneously satisfies symmetry, strict convexity and exact marginal proportionality between votes and intensity.**

---

## 3. Preference Revelation Theorem

### 3.1 Inducing the Revelation of True Intensity
In Quadratic Voting, the increasing marginal cost penalizes strategic exaggeration. If a voter tried to exaggerate their preference by artificially increasing their votes from $v_i$ to $v_i + \Delta$, the additional cost paid grows quadratically:

$$\text{Additional Cost} = (v_i + \Delta)^2 - v_i^2 = 2v_i \Delta + \Delta^2$$

Since the marginal benefit of moving the probability $p(V)$ remains practically constant at the margin, the quadratic increase in cost quickly exceeds any expected marginal gain. Therefore, the point where marginal benefit and marginal cost are equal ($C'(v_i) = u_i \cdot p'$) forces the agent to honestly reveal their true private intensity $u_i$.

### 3.2 Relationship with Vickrey-Clarke-Groves (VCG) Mechanisms
The VCG paradigm establishes that, to achieve optimal truth revelation in decisions about public goods, each individual must pay an amount equal to the **negative externality** that their presence imposes on the rest of society.

| Criterion | Classic VCG Mechanism | Quadratic Voting (QV) |
| :--- | :--- | :--- |
| **Payment Calculation** | Exact payment according to the loss of utility imposed on the rest. | Quadratic payment $v_i^2$ that approximates the expected marginal externality. |
| **Computational Complexity** | High (requires calculating optimization subproblems for each agent). | Low and decentralized (each agent evaluates only their own cost $v_i^2$). |
| **Asymptotic Efficiency** | Exact in a finite sample $N$. | Converges asymptotically to social efficiency as $N \to \infty$. |

Glen Weyl and Eric Posner demonstrated that Quadratic Voting acts as a continuous and decentralized version of the VCG mechanism: the cost $v_i^2$ optimally reflects the expected probability that the vote of $i$ alters the result multiplied by the aggregate loss to the other participants.

### 3.3 Bayesian Nash Equilibrium Condition in QV
In a game with incomplete information where the valuations $u_i$ are i.i.d. random variables drawn from a distribution $F(u)$, a strategy profile $(v_1^*, v_2^*, \dots, v_N^*)$ constitutes a **Bayesian Nash Equilibrium** if for each agent $i$ and every valuation $u_i$:

$$v_i^*(u_i) = \arg\max_{v_i} \left\{ \mathbb{E}_{\mathbf{u}_{-i}} \left[ u_i \cdot \mathbb{I}\left(v_i + \sum_{j \neq i} v_j^*(u_j) > 0\right) \right] - v_i^2 \right\}$$

In the symmetric Nash equilibrium, the expected pivotality rate $p' = \mathbb{E}[p'(V)]$ is constant and identical for all agents, ensuring a stable linear equilibrium of the form:

$$v_i^*(u_i) = \left(\frac{p'}{2}\right) u_i$$

---

*Continues in: “Quadratic Voting (2/2)”.*

</div>
