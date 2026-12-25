---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Voto quadratico (2/2)"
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

# Voto quadratico — parte 2 di 2

*Segue da: «Voto quadratico (1/2)».*

## 4. Interpretazione statistica e aggregazione

### 4.1 Formula per calcolare il risultato aggregato
Dato un insieme di voti espressi $\{v_1, v_2, \dots, v_N\}$ e i costi associati $C_i = v_i^2$:

* **Risultato netto dei voti ($V_{\text{total}}$):**
  $$V_{\text{total}} = \sum_{i=1}^{N} v_i$$
* **Decisione sociale finale ($X$):**
  $$X = \begin{cases} 1 & \text{se } V_{\text{total}} > 0 \\ 0 & \text{se } V_{\text{total}} \le 0 \end{cases}$$
* **Costo / raccolta totale ($C_{\text{total}}$):**
  $$C_{\text{total}} = \sum_{i=1}^{N} v_i^2$$
* **Stimatore dell'intensità media ponderata ($\bar{u}_{\text{est}}$):**
  $$\bar{u}_{\text{est}} = \frac{1}{\alpha N} \sum_{i=1}^{N} v_i = \frac{\bar{v}}{\alpha}$$
  dove $\bar{v} = \frac{1}{N} \sum v_i$ è la media campionaria dei voti espressi e $\alpha = \frac{p'}{2}$.

### 4.2 Relazione con la regola della maggioranza e proprietà asintotiche
Mentre la regola della maggioranza ordinaria approssima la **mediana** delle preferenze ignorando la grandezza dei valori, il voto quadratico aggrega linearmente le intensità per stimare la **media della popolazione** del benessere.

**Proprietà asintotica:** Man mano che il numero di votanti cresce ($N \to \infty$), la probabilità di prendere la decisione socialmente efficiente (quella che massimizza $\sum u_i$) con il QV tende a $1$, in accordo con la legge dei grandi numeri sulla distribuzione campionaria delle intensità reali.

### 4.3 Interpretazione statistica
Statisticamente, il meccanismo di aggregazione del QV funziona come uno stimatore non distorto della media del benessere sociale. Ogni voto $v_i$ agisce come un campione rumoroso dell'intensità sottostante $u_i$. Sommando i voti $V_{\text{total}}$, la varianza individuale del rumore si riduce a un ritmo $O(1/\sqrt{N})$, permettendo al segnale aggregato $V_{\text{total}}$ di rispondere con precisione al segno della vera media del benessere civico $\mathbb{E}[u]$.

---

## 5. Presupposti e limiti matematici

### 5.1 Presupposti sulla distribuzione delle preferenze
La validità del teorema di rivelazione nel QV richiede i seguenti presupposti teorici:

* **Preferenze quasi-lineari:** La funzione di utilità dell'agente deve essere additivamente separabile e lineare in denaro o token: $U_i(x, c_i) = u_i \cdot x - c_i$. Questo evita che gli effetti di ricchezza distorcano la disponibilità marginale a pagare.
* **Valutazioni i.i.d.:** Si assume che le intensità $u_i$ siano indipendenti e identicamente distribuite con varianza finita.

### 5.2 Comportamento con preferenze non lineari
Se gli agenti presentano **avversione al rischio** o utilità marginale decrescente rispetto ai token/alla ricchezza (p. es. utilità logaritmica $U(w) = \ln w$), il tasso marginale di sostituzione tra voti e denaro varia secondo il patrimonio del cittadino. Un cittadino con poche risorse percepirà un costo di utilità reale maggiore per ogni token speso rispetto a un cittadino benestante, distorcendo la relazione $v_i \propto u_i$ e introducendo un bias se non si prevede un'assegnazione equa e non trasferibile di token.

### 5.3 Condizioni di equilibrio di Nash e loro limiti
In contesti pratici, l'equilibrio di Nash teorico affronta tre limiti strutturali:

1. **Collusione (cartelli di votanti):**
   Se $k$ agenti con identica preferenza $u$ coordinano i loro voti per esprimere un totale di $V$ unità, il costo per un solo votante isolato sarebbe $V^2$. Se il gruppo si ripartisce l'acquisto assegnando $v = V/k$ a ciascun membro, il costo totale del gruppo si riduce a:
   $$\text{Costo Gruppo} = k \cdot \left(\frac{V}{k}\right)^2 = \frac{V^2}{k}$$
   La collusione riduce il costo di un fattore $1/k$, distorcendo il peso dei blocchi organizzati.
2. **Attacchi Sybil (identità false multiple):**
   È la conseguenza diretta del problema di collusione: un unico individuo che crei $k$ identità false può frammentare il suo voto $V$ tra i suoi $k$ account, pagando solo $V^2/k$. La prevenzione matematica di questo attacco richiede meccanismi rigorosi di identità digitale unica o Proof of Personhood.
3. **Voto strategico e informazione asimmetrica:**
   Se esiste un'informazione perfetta sulle intenzioni degli altri (es. mediante sondaggi precisi), votanti con intensità basse possono fare *free-riding* confidando nei voti altrui, o gonfiare in modo sproporzionato la loro spesa in scenari di elevata incertezza.

---

## 6. Integrazione nel modello LogoDemocrazia

Nel modello di LogoDemocrazia, il voto quadratico costituisce il motore matematico centrale per l'aggregazione delle preferenze nell'assegnazione dei bilanci partecipativi, nella definizione delle priorità dell'agenda legislativa nel Congresso Virtuale e nell'equilibrio ponderato tra le raccomandazioni del Panel di Esperti e la volontà civica. Sostituendo le votazioni binarie polarizzanti con una misurazione precisa dell'intensità dei cittadini, LogoDemocrazia assicura decisioni che ottimizzano il benessere collettivo.

Questo documento contiene i fondamenti matematici completi. Il Re Filosofo (tutor cognitivo di IA) è progettato per tradurre questi concetti a livelli di astrazione adeguati a ogni cittadino, utilizzando esempi interattivi, simulazioni e domande guidate. L'esperienza di apprendimento non richiede che il cittadino memorizzi le dimostrazioni, ma che ne comprenda le implicazioni pratiche.

</div>
