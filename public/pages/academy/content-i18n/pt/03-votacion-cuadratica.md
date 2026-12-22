---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Votação Quadrática (1/2)"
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

# Votação Quadrática: Fundamentos Matemáticos e Teóricos

## 1. Definição do Problema de Decisão Coletiva

Consideremos uma sociedade ou grupo composto por $N$ agentes, $i \in \{1, 2, \dots, N\}$, que devem tomar uma decisão coletiva binária a respeito de uma proposta ou projeto de lei $x \in \{0, 1\}$, em que $x = 1$ representa a aprovação da proposta e $x = 0$ sua rejeição.

Cada agente $i$ atribui uma valoração ou intensidade de preferência privada $u_i \in \mathbb{R}$ à aprovação da proposta. Se $u_i > 0$, o agente obtém um benefício líquido com a aprovação; se $u_i < 0$, a proposta lhe causa um prejuízo. Sob o enfoque utilitarista de Pigou-Bentham, a decisão coletiva socialmente ótima busca maximizar a soma do bem-estar social total:

$$x^* = \arg\max_{x \in \{0,1\}} \sum_{i=1}^{N} u_i \cdot x$$

### Limitações da Regra da Maioria

Na regra da maioria tradicional (um cidadão = um voto), cada agente emite um voto $v_i \in \{-1, +1\}$, registrando unicamente o sinal de sua preferência, mas omitindo por completo sua intensidade $|u_i|$. Isso acarreta distorções estruturais como o paradoxo da tirania da maioria, em que uma maioria com preferências fracas ($u_i = +1$) se impõe sobre uma minoria com preferências profundamente intensas ($u_j = -100$), reduzindo de forma drástica o bem-estar líquido da sociedade.

A Votação Quadrática (Quadratic Voting - QV) resolve essa falha permitindo que os votantes adquiram e imprimam $v_i$ votos (em que $v_i \in \mathbb{R}$ pode ser positivo ou negativo), incorrendo em um custo de tokens ou recursos proporcional ao quadrado dos votos emitidos:

$$C(v_i) = v_i^2$$

---

## 2. Derivação do Custo Marginal e Unicidade da Função $Custo = V^2$

### 2.1 Derivação a partir da Igualdade entre Benefício Marginal e Custo Marginal
Suponhamos que o resultado da votação dependa da soma líquida de votos $V = \sum_{j=1}^{N} v_j$. A probabilidade de que a proposta seja aprovada é modelada por meio de uma função estocástica suave de agregação $p(V) = P(x = 1 \mid V)$.

A utilidade esperada para o agente $i$ ao emitir $v_i$ votos é:

$$EU_i(v_i) = u_i \cdot p\left(v_i + \sum_{j \neq i} v_j\right) - C(v_i)$$

Para maximizar a utilidade esperada, derivamos em relação a $v_i$ e igualamos o benefício marginal ao custo marginal (Condição de Primeira Ordem - FOC):

$$\frac{dEU_i}{dv_i} = u_i \cdot p'(V) - C'(v_i) = 0 \implies u_i \cdot p'(V) = C'(v_i)$$

Onde $p'(V) = \frac{dp}{dV}$ representa a **probabilidade marginal de ser decisivo (pivotalidade)**.

Para que o mecanismo incentive a eficiência formal, a quantidade de votos adquiridos $v_i^*$ deve ser diretamente proporcional à intensidade de preferência real do votante $u_i$ (isto é, $v_i^* = \alpha \cdot u_i$ para alguma constante global $\alpha > 0$).

Substituindo $v_i = \alpha \cdot u_i$ na FOC:

$$u_i \cdot p'(V) = C'(\alpha u_i) \implies C'(v_i) = \left(\frac{p'(V)}{\alpha}\right) \cdot v_i$$

Na margem de uma votação com muitos participantes, $p'(V)$ é percebida como uma constante esperada exógena. Por conseguinte, a função de custo marginal $C'(v_i)$ **deve ser uma função linear nos votos**: $C'(v_i) = k \cdot v_i$.

### 2.2 Demonstração da Unicidade de $Custo = V^2$
Para determinar a forma de $C(v)$, exigimos que a função cumpra três propriedades axiomáticas desejáveis:

1. **Convexidade Estrita ($C''(v) > 0$):** Penaliza de forma crescente a aquisição de votos adicionais, impedindo que agentes com utilidades ou recursos extremos capturem a decisão coletiva.
2. **Simetria e Neutralidade ($C(v) = C(-v)$):** O custo de expressar preferência a favor ($v > 0$) ou contra ($v < 0$) deve ser idêntico.
3. **Consistência com a Utilidade Marginal Decrescente:** Exige que a resposta do votante cumpra $v_i \propto u_i$, requerendo um custo marginal linear $C'(v) = 2kv$.

Integrando a função de custo marginal linear $C'(v) = 2kv$ sob a condição de contorno $C(0) = 0$ (votar zero vezes custa zero):

$$C(v) = \int_{0}^{v} 2k \tau \, d\tau = k v^2$$

Normalizando a constante de escala para $k = 1$, fica demonstrado formalmente que **$C(v) = v^2$ é a única função diferenciável que satisfaz simultaneamente simetria, convexidade estrita e proporcionalidade marginal exata entre votos e intensidade.**

---

## 3. Teorema de Revelação de Preferências

### 3.1 Indução à Revelação da Verdadeira Intensidade
Na Votação Quadrática, o custo marginal crescente penaliza o exagero estratégico. Se um votante tentasse exagerar sua preferência aumentando artificialmente seus votos de $v_i$ para $v_i + \Delta$, o custo adicional pago cresceria de forma quadrática:

$$\text{Custo Adicional} = (v_i + \Delta)^2 - v_i^2 = 2v_i \Delta + \Delta^2$$

Dado que o benefício marginal de mover a probabilidade $p(V)$ se mantém praticamente constante na margem, o incremento quadrático do custo supera rapidamente qualquer ganho marginal esperado. Portanto, o ponto em que se igualam benefício marginal e custo marginal ($C'(v_i) = u_i \cdot p'$) obriga o agente a revelar honestamente sua verdadeira intensidade privada $u_i$.

### 3.2 Relação com os Mecanismos de Vickrey-Clarke-Groves (VCG)
O paradigma de VCG estabelece que, para conseguir a revelação ótima de verdades em decisões sobre bens públicos, cada indivíduo deve pagar um montante igual à **externalidade negativa** que sua presença impõe ao resto da sociedade.

| Critério | Mecanismo VCG Clássico | Votação Quadrática (QV) |
| :--- | :--- | :--- |
| **Cálculo do Pagamento** | Pagamento exato segundo a perda de utilidade imposta aos demais. | Pagamento quadrático $v_i^2$ que aproxima a externalidade marginal esperada. |
| **Complexidade Computacional** | Alta (exige calcular subproblemas de otimização para cada agente). | Baixa e descentralizada (cada agente avalia apenas seu próprio custo $v_i^2$). |
| **Eficiência Assintótica** | Exata em amostra finita $N$. | Converge assintoticamente para a eficiência social à medida que $N \to \infty$. |

Glen Weyl e Eric Posner demonstraram que a Votação Quadrática atua como uma versão contínua e descentralizada do mecanismo VCG: o custo $v_i^2$ reflete de maneira ótima a probabilidade esperada de que o voto de $i$ altere o resultado, multiplicada pela perda agregada sobre os demais participantes.

### 3.3 Condição de Equilíbrio de Nash Bayesiano em QV
Em um jogo com informação incompleta no qual as valorações $u_i$ são variáveis aleatórias i.i.d. extraídas de uma distribuição $F(u)$, um perfil de estratégias $(v_1^*, v_2^*, \dots, v_N^*)$ constitui um **Equilíbrio de Nash Bayesiano** se, para cada agente $i$ e toda valoração $u_i$:

$$v_i^*(u_i) = \arg\max_{v_i} \left\{ \mathbb{E}_{\mathbf{u}_{-i}} \left[ u_i \cdot \mathbb{I}\left(v_i + \sum_{j \neq i} v_j^*(u_j) > 0\right) \right] - v_i^2 \right\}$$

No equilíbrio de Nash simétrico, a taxa esperada de pivotalidade $p' = \mathbb{E}[p'(V)]$ é constante e idêntica para todos os agentes, assegurando um equilíbrio linear estável da forma:

$$v_i^*(u_i) = \left(\frac{p'}{2}\right) u_i$$

---

*Continua em: «Votação Quadrática (2/2)».*

</div>
