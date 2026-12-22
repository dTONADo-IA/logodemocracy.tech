---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Votação Quadrática (2/2)"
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

# Votação Quadrática — parte 2 de 2

*Vem de: «Votação Quadrática (1/2)».*

## 4. Interpretação Estatística e Agregação

### 4.1 Fórmula para Calcular o Resultado Agregado
Dado um conjunto de votos emitidos $\{v_1, v_2, \dots, v_N\}$ e os custos associados $C_i = v_i^2$:

* **Resultado Líquido de Votos ($V_{\text{total}}$):**
  $$V_{\text{total}} = \sum_{i=1}^{N} v_i$$
* **Decisão Social Final ($X$):**
  $$X = \begin{cases} 1 & \text{se } V_{\text{total}} > 0 \\ 0 & \text{se } V_{\text{total}} \le 0 \end{cases}$$
* **Custo / Arrecadação Total ($C_{\text{total}}$):**
  $$C_{\text{total}} = \sum_{i=1}^{N} v_i^2$$
* **Estimador da Intensidade Média Ponderada ($\bar{u}_{\text{est}}$):**
  $$\bar{u}_{\text{est}} = \frac{1}{\alpha N} \sum_{i=1}^{N} v_i = \frac{\bar{v}}{\alpha}$$
  em que $\bar{v} = \frac{1}{N} \sum v_i$ é a média amostral dos votos emitidos e $\alpha = \frac{p'}{2}$.

### 4.2 Relação com a Regra da Maioria e Propriedades Assintóticas
Enquanto a regra da maioria ordinária aproxima a **mediana** das preferências ignorando a magnitude dos valores, a Votação Quadrática agrega linearmente as intensidades para estimar a **média populacional** do bem-estar.

**Propriedade Assintótica:** À medida que o número de votantes cresce ($N \to \infty$), a probabilidade de tomar a decisão socialmente eficiente (aquela que maximiza $\sum u_i$) sob QV tende a $1$, cumprindo a Lei dos Grandes Números sobre a distribuição amostral das intensidades reais.

### 4.3 Interpretação Estatística
Estatisticamente, o mecanismo de agregação em QV funciona como um estimador não enviesado da média do bem-estar social. Cada voto $v_i$ atua como uma amostra ruidosa da intensidade subjacente $u_i$. Ao somar os votos $V_{\text{total}}$, a variância individual do ruído se reduz a um ritmo $O(1/\sqrt{N})$, permitindo que o sinal agregado $V_{\text{total}}$ responda com precisão ao sinal da verdadeira média do bem-estar cívico $\mathbb{E}[u]$.

---

## 5. Pressupostos e Limites Matemáticos

### 5.1 Pressupostos sobre a Distribuição de Preferências
A validade do Teorema de Revelação em QV requer os seguintes pressupostos teóricos:

* **Preferências Quase Lineares:** A função de utilidade do agente deve ser aditivamente separável e linear em dinheiro ou tokens: $U_i(x, c_i) = u_i \cdot x - c_i$. Isso evita que os efeitos de riqueza distorçam a disposição marginal a pagar.
* **Valorações i.i.d.:** Supõe-se que as intensidades $u_i$ são independentes e identicamente distribuídas com variância finita.

### 5.2 Comportamento sob Preferências Não Lineares
Se os agentes apresentam **aversão ao risco** ou utilidade marginal decrescente em relação aos tokens/riqueza (p. ex., utilidade logarítmica $U(w) = \ln w$), a taxa marginal de substituição entre votos e dinheiro varia conforme o patrimônio do cidadão. Um cidadão com poucos recursos perceberá um custo de utilidade real maior por cada token gasto do que um cidadão abastado, distorcendo a relação $v_i \propto u_i$ e introduzindo um viés se não for fornecida uma alocação equitativa e não transferível de tokens.

### 5.3 Condições de Equilíbrio de Nash e suas Limitações
Em contextos práticos, o equilíbrio de Nash teórico enfrenta três limitações estruturais:

1. **Conluio (Cartéis de Votantes):**
   Se $k$ agentes com idêntica preferência $u$ coordenam seus votos para emitir um total de $V$ unidades, o custo para um único votante isolado seria $V^2$. Se o grupo reparte a compra atribuindo $v = V/k$ a cada membro, o custo total do grupo se reduz a:
   $$\text{Custo do Grupo} = k \cdot \left(\frac{V}{k}\right)^2 = \frac{V^2}{k}$$
   O conluio reduz o custo por um fator de $1/k$, distorcendo o peso dos blocos organizados.
2. **Ataques Sybil (Identidades Falsas Múltiplas):**
   É a consequência direta do problema de conluio: um único indivíduo que crie $k$ identidades falsas pode fragmentar seu voto $V$ entre suas $k$ contas, pagando apenas $V^2/k$. A prevenção matemática desse ataque requer mecanismos estritos de Identidade Digital Única ou Proof of Personhood.
3. **Voto Estratégico e Informação Assimétrica:**
   Se existe informação perfeita sobre as intenções dos demais (p. ex., por meio de pesquisas precisas), votantes com intensidades baixas podem fazer *free-riding* confiando nos votos alheios, ou inflar desproporcionalmente seu gasto em cenários com alta incerteza.

---

## 6. Integração no Modelo LogoDemocracia

No modelo da LogoDemocracia, a Votação Quadrática constitui o motor matemático central para a agregação de preferências na alocação de orçamentos participativos, na priorização da agenda legislativa no Congresso Virtual e no equilíbrio ponderado entre as recomendações do Painel de Especialistas e a vontade cívica. Ao substituir as votações binárias polarizadoras por uma medição precisa da intensidade cidadã, a LogoDemocracia assegura decisões que otimizam o bem-estar coletivo.

Este documento contém os fundamentos matemáticos completos. O Rei Filósofo (Tutor Cognitivo de IA) está projetado para traduzir estes conceitos em níveis de abstração adequados a cada cidadão, utilizando exemplos interativos, simulações e perguntas guiadas. A experiência de aprendizagem não requer que o cidadão memorize as demonstrações, mas que compreenda suas implicações práticas.

</div>
