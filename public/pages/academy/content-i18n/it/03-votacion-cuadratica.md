---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Voto quadratico (1/2)"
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

# Voto quadratico: fondamenti matematici e teorici

## 1. Definizione del problema di decisione collettiva

Consideriamo una società o un gruppo composto da $N$ agenti, $i \in \{1, 2, \dots, N\}$, che devono prendere una decisione collettiva binaria rispetto a una proposta o a un progetto di legge $x \in \{0, 1\}$, dove $x = 1$ rappresenta l'approvazione della proposta e $x = 0$ il suo rigetto.

Ogni agente $i$ assegna una valutazione o intensità di preferenza privata $u_i \in \mathbb{R}$ all'approvazione della proposta. Se $u_i > 0$, l'agente ottiene un beneficio netto dall'approvazione; se $u_i < 0$, la proposta gli arreca un danno. Secondo l'approccio utilitaristico di Pigou-Bentham, la decisione collettiva socialmente ottimale cerca di massimizzare la somma del benessere sociale totale:

$$x^* = \arg\max_{x \in \{0,1\}} \sum_{i=1}^{N} u_i \cdot x$$

### Limiti della regola della maggioranza

Nella regola della maggioranza tradizionale (un cittadino = un voto), ogni agente esprime un voto $v_i \in \{-1, +1\}$, registrando unicamente il segno della sua preferenza ma omettendo del tutto la sua intensità $|u_i|$. Questo comporta distorsioni strutturali come il paradosso della tirannia della maggioranza, in cui una maggioranza con preferenze deboli ($u_i = +1$) si impone su una minoranza con preferenze profondamente intense ($u_j = -100$), riducendo in modo drastico il benessere netto della società.

Il voto quadratico (Quadratic Voting - QV) risolve questo difetto permettendo ai votanti di acquisire ed esprimere $v_i$ voti (dove $v_i \in \mathbb{R}$ può essere positivo o negativo), sostenendo un costo in token o risorse proporzionale al quadrato dei voti espressi:

$$C(v_i) = v_i^2$$

---

## 2. Derivazione del costo marginale e unicità della funzione $Costo = V^2$

### 2.1 Derivazione a partire dall'uguaglianza tra beneficio marginale e costo marginale
Supponiamo che il risultato della votazione dipenda dalla somma netta dei voti $V = \sum_{j=1}^{N} v_j$. La probabilità che la proposta venga approvata si modella mediante una funzione stocastica liscia di aggregazione $p(V) = P(x = 1 \mid V)$.

L'utilità attesa per l'agente $i$ nell'esprimere $v_i$ voti è:

$$EU_i(v_i) = u_i \cdot p\left(v_i + \sum_{j \neq i} v_j\right) - C(v_i)$$

Per massimizzare l'utilità attesa, deriviamo rispetto a $v_i$ e uguagliamo il beneficio marginale al costo marginale (condizione del primo ordine - FOC):

$$\frac{dEU_i}{dv_i} = u_i \cdot p'(V) - C'(v_i) = 0 \implies u_i \cdot p'(V) = C'(v_i)$$

Dove $p'(V) = \frac{dp}{dV}$ rappresenta la **probabilità marginale di essere decisivo (pivotalità)**.

Perché il meccanismo incentivi l'efficienza formale, la quantità di voti acquisiti $v_i^*$ deve essere direttamente proporzionale all'intensità di preferenza reale del votante $u_i$ (cioè $v_i^* = \alpha \cdot u_i$ per qualche costante globale $\alpha > 0$).

Sostituendo $v_i = \alpha \cdot u_i$ nella FOC:

$$u_i \cdot p'(V) = C'(\alpha u_i) \implies C'(v_i) = \left(\frac{p'(V)}{\alpha}\right) \cdot v_i$$

Al margine di una votazione con molti partecipanti, $p'(V)$ è percepita come una costante attesa esogena. Di conseguenza, la funzione di costo marginale $C'(v_i)$ **deve essere una funzione lineare nei voti**: $C'(v_i) = k \cdot v_i$.

### 2.2 Dimostrazione di unicità di $Costo = V^2$
Per determinare la forma di $C(v)$, esigiamo che la funzione soddisfi tre proprietà assiomatiche desiderabili:

1. **Convessità stretta ($C''(v) > 0$):** Penalizza in modo crescente l'acquisizione di voti aggiuntivi, impedendo che agenti con utilità o risorse estreme catturino la decisione collettiva.
2. **Simmetria e neutralità ($C(v) = C(-v)$):** Il costo di esprimere una preferenza a favore ($v > 0$) o contro ($v < 0$) deve essere identico.
3. **Coerenza con l'utilità marginale decrescente:** Esige che la risposta del votante soddisfi $v_i \propto u_i$, richiedendo un costo marginale lineare $C'(v) = 2kv$.

Integrando la funzione di costo marginale lineare $C'(v) = 2kv$ con la condizione al contorno $C(0) = 0$ (votare zero volte costa zero):

$$C(v) = \int_{0}^{v} 2k \tau \, d\tau = k v^2$$

Normalizzando la costante di scala a $k = 1$, resta dimostrato formalmente che **$C(v) = v^2$ è l'unica funzione differenziabile che soddisfa simultaneamente simmetria, convessità stretta e proporzionalità marginale esatta tra voti e intensità.**

---

## 3. Teorema di rivelazione delle preferenze

### 3.1 Induzione alla rivelazione della vera intensità
Nel voto quadratico, il costo marginale crescente penalizza l'esagerazione strategica. Se un votante cercasse di esagerare la propria preferenza aumentando artificialmente i suoi voti da $v_i$ a $v_i + \Delta$, il costo aggiuntivo pagato cresce in modo quadratico:

$$\text{Costo Aggiuntivo} = (v_i + \Delta)^2 - v_i^2 = 2v_i \Delta + \Delta^2$$

Dato che il beneficio marginale di spostare la probabilità $p(V)$ si mantiene praticamente costante al margine, l'incremento quadratico del costo supera rapidamente qualsiasi guadagno marginale atteso. Pertanto, il punto in cui si uguagliano beneficio marginale e costo marginale ($C'(v_i) = u_i \cdot p'$) obbliga l'agente a rivelare onestamente la sua vera intensità privata $u_i$.

### 3.2 Relazione con i meccanismi di Vickrey-Clarke-Groves (VCG)
Il paradigma VCG stabilisce che, per ottenere la rivelazione ottimale della verità nelle decisioni sui beni pubblici, ogni individuo deve pagare un importo pari all'**esternalità negativa** che la sua presenza impone al resto della società.

| Criterio | Meccanismo VCG classico | Voto quadratico (QV) |
| :--- | :--- | :--- |
| **Calcolo del pagamento** | Pagamento esatto secondo la perdita di utilità imposta agli altri. | Pagamento quadratico $v_i^2$ che approssima l'esternalità marginale attesa. |
| **Complessità computazionale** | Alta (richiede di calcolare sottoproblemi di ottimizzazione per ogni agente). | Bassa e decentralizzata (ogni agente valuta solo il proprio costo $v_i^2$). |
| **Efficienza asintotica** | Esatta in un campione finito $N$. | Converge asintoticamente all'efficienza sociale man mano che $N \to \infty$. |

Glen Weyl ed Eric Posner hanno dimostrato che il voto quadratico agisce come una versione continua e decentralizzata del meccanismo VCG: il costo $v_i^2$ riflette in modo ottimale la probabilità attesa che il voto di $i$ alteri il risultato moltiplicata per la perdita aggregata sugli altri partecipanti.

### 3.3 Condizione di equilibrio di Nash bayesiano nel QV
In un gioco con informazione incompleta in cui le valutazioni $u_i$ sono variabili aleatorie i.i.d. estratte da una distribuzione $F(u)$, un profilo di strategie $(v_1^*, v_2^*, \dots, v_N^*)$ costituisce un **equilibrio di Nash bayesiano** se per ogni agente $i$ e ogni valutazione $u_i$:

$$v_i^*(u_i) = \arg\max_{v_i} \left\{ \mathbb{E}_{\mathbf{u}_{-i}} \left[ u_i \cdot \mathbb{I}\left(v_i + \sum_{j \neq i} v_j^*(u_j) > 0\right) \right] - v_i^2 \right\}$$

Nell'equilibrio di Nash simmetrico, il tasso atteso di pivotalità $p' = \mathbb{E}[p'(V)]$ è costante e identico per tutti gli agenti, assicurando un equilibrio lineare stabile della forma:

$$v_i^*(u_i) = \left(\frac{p'}{2}\right) u_i$$

---

*Continua in: «Voto quadratico (2/2)».*

</div>
