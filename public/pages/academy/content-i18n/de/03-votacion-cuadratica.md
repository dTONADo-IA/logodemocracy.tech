---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Quadratisches Abstimmen (1/2)"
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

# Quadratisches Abstimmen: mathematische und theoretische Grundlagen

## 1. Definition des Problems der kollektiven Entscheidung

Betrachten wir eine Gesellschaft oder Gruppe aus $N$ Agenten, $i \in \{1, 2, \dots, N\}$, die eine binäre kollektive Entscheidung über einen Vorschlag oder Gesetzentwurf $x \in \{0, 1\}$ treffen müssen, wobei $x = 1$ für die Annahme des Vorschlags steht und $x = 0$ für seine Ablehnung.

Jeder Agent $i$ misst der Annahme des Vorschlags eine private Bewertung oder Präferenzintensität $u_i \in \mathbb{R}$ bei. Ist $u_i > 0$, zieht der Agent aus der Annahme einen Nettonutzen; ist $u_i < 0$, entsteht ihm durch den Vorschlag ein Nachteil. Nach dem utilitaristischen Ansatz von Pigou und Bentham zielt die gesellschaftlich optimale kollektive Entscheidung darauf ab, die Summe der gesamten sozialen Wohlfahrt zu maximieren:

$$x^* = \arg\max_{x \in \{0,1\}} \sum_{i=1}^{N} u_i \cdot x$$

### Grenzen der Mehrheitsregel

Bei der traditionellen Mehrheitsregel (ein Bürger = eine Stimme) gibt jeder Agent eine Stimme $v_i \in \{-1, +1\}$ ab, die nur das Vorzeichen seiner Präferenz festhält, deren Intensität $|u_i|$ aber völlig außer Acht lässt. Das führt zu strukturellen Verzerrungen wie dem Paradox der Tyrannei der Mehrheit, bei dem sich eine Mehrheit mit schwachen Präferenzen ($u_i = +1$) gegen eine Minderheit mit äußerst intensiven Präferenzen ($u_j = -100$) durchsetzt und die Nettowohlfahrt der Gesellschaft drastisch verringert.

Das quadratische Abstimmen (Quadratic Voting - QV) behebt diesen Mangel, indem es den Wählern erlaubt, $v_i$ Stimmen zu erwerben und abzugeben (wobei $v_i \in \mathbb{R}$ positiv oder negativ sein kann), wofür Kosten in Tokens oder Ressourcen anfallen, die proportional zum Quadrat der abgegebenen Stimmen sind:

$$C(v_i) = v_i^2$$

---

## 2. Herleitung der Grenzkosten und Eindeutigkeit der Funktion $Kosten = V^2$

### 2.1 Herleitung aus der Gleichheit von Grenznutzen und Grenzkosten
Nehmen wir an, das Abstimmungsergebnis hängt von der Nettosumme der Stimmen $V = \sum_{j=1}^{N} v_j$ ab. Die Wahrscheinlichkeit, dass der Vorschlag angenommen wird, wird durch eine glatte stochastische Aggregationsfunktion $p(V) = P(x = 1 \mid V)$ modelliert.

Der erwartete Nutzen für den Agenten $i$ bei Abgabe von $v_i$ Stimmen beträgt:

$$EU_i(v_i) = u_i \cdot p\left(v_i + \sum_{j \neq i} v_j\right) - C(v_i)$$

Um den erwarteten Nutzen zu maximieren, leiten wir nach $v_i$ ab und setzen den Grenznutzen den Grenzkosten gleich (Bedingung erster Ordnung - FOC):

$$\frac{dEU_i}{dv_i} = u_i \cdot p'(V) - C'(v_i) = 0 \implies u_i \cdot p'(V) = C'(v_i)$$

Dabei steht $p'(V) = \frac{dp}{dV}$ für die **marginale Wahrscheinlichkeit, entscheidend zu sein (Pivotalität)**.

Damit der Mechanismus Anreize für formale Effizienz setzt, muss die Menge der erworbenen Stimmen $v_i^*$ direkt proportional zur tatsächlichen Präferenzintensität $u_i$ des Wählers sein (das heißt $v_i^* = \alpha \cdot u_i$ für eine globale Konstante $\alpha > 0$).

Setzen wir $v_i = \alpha \cdot u_i$ in die FOC ein:

$$u_i \cdot p'(V) = C'(\alpha u_i) \implies C'(v_i) = \left(\frac{p'(V)}{\alpha}\right) \cdot v_i$$

In der Marginalbetrachtung einer Abstimmung mit vielen Teilnehmern wird $p'(V)$ als exogene erwartete Konstante wahrgenommen. Für die Grenzkostenfunktion $C'(v_i)$ folgt daraus, dass sie **eine in den Stimmen lineare Funktion sein muss**: $C'(v_i) = k \cdot v_i$.

### 2.2 Beweis der Eindeutigkeit von $Kosten = V^2$
Um die Form von $C(v)$ zu bestimmen, verlangen wir, dass die Funktion drei wünschenswerte axiomatische Eigenschaften erfüllt:

1. **Strikte Konvexität ($C''(v) > 0$):** Sie belastet den Erwerb zusätzlicher Stimmen zunehmend und verhindert, dass Agenten mit extremen Nutzenwerten oder Ressourcen die kollektive Entscheidung vereinnahmen.
2. **Symmetrie und Neutralität ($C(v) = C(-v)$):** Die Kosten, eine Präferenz dafür ($v > 0$) oder dagegen ($v < 0$) auszudrücken, müssen identisch sein.
3. **Vereinbarkeit mit dem abnehmenden Grenznutzen:** Sie verlangt, dass die Reaktion des Wählers $v_i \propto u_i$ erfüllt, was lineare Grenzkosten $C'(v) = 2kv$ erfordert.

Integrieren wir die lineare Grenzkostenfunktion $C'(v) = 2kv$ unter der Randbedingung $C(0) = 0$ (null Stimmen abzugeben kostet null):

$$C(v) = \int_{0}^{v} 2k \tau \, d\tau = k v^2$$

Normieren wir die Skalierungskonstante auf $k = 1$, ist formal bewiesen, dass **$C(v) = v^2$ die einzige differenzierbare Funktion ist, die zugleich Symmetrie, strikte Konvexität und exakte marginale Proportionalität zwischen Stimmen und Intensität erfüllt.**

---

## 3. Theorem der Präferenzoffenbarung

### 3.1 Anreiz zur Offenbarung der wahren Intensität
Beim quadratischen Abstimmen bestrafen die steigenden Grenzkosten strategische Übertreibung. Würde ein Wähler versuchen, seine Präferenz zu übertreiben, indem er seine Stimmen künstlich von $v_i$ auf $v_i + \Delta$ erhöht, wachsen die zusätzlich gezahlten Kosten quadratisch:

$$\text{Zusatzkosten} = (v_i + \Delta)^2 - v_i^2 = 2v_i \Delta + \Delta^2$$

Da der Grenznutzen einer Verschiebung der Wahrscheinlichkeit $p(V)$ in der Marginalbetrachtung praktisch konstant bleibt, übersteigt der quadratische Kostenanstieg schnell jeden erwarteten Grenzgewinn. Daher zwingt der Punkt, an dem Grenznutzen und Grenzkosten gleich sind ($C'(v_i) = u_i \cdot p'$), den Agenten dazu, seine wahre private Intensität $u_i$ ehrlich zu offenbaren.

### 3.2 Beziehung zu den Vickrey-Clarke-Groves-Mechanismen (VCG)
Das VCG-Paradigma besagt, dass für die optimale Offenbarung der Wahrheit bei Entscheidungen über öffentliche Güter jeder Einzelne einen Betrag zahlen muss, der der **negativen Externalität** entspricht, die seine Anwesenheit dem Rest der Gesellschaft auferlegt.

| Kriterium | Klassischer VCG-Mechanismus | Quadratisches Abstimmen (QV) |
| :--- | :--- | :--- |
| **Berechnung der Zahlung** | Exakte Zahlung entsprechend dem Nutzenverlust, der den übrigen auferlegt wird. | Quadratische Zahlung $v_i^2$, die die erwartete marginale Externalität annähert. |
| **Rechenkomplexität** | Hoch (erfordert die Berechnung von Optimierungsteilproblemen für jeden Agenten). | Niedrig und dezentral (jeder Agent bewertet nur seine eigenen Kosten $v_i^2$). |
| **Asymptotische Effizienz** | Exakt bei endlicher Stichprobe $N$. | Konvergiert asymptotisch gegen die soziale Effizienz, wenn $N \to \infty$. |

Glen Weyl und Eric Posner haben bewiesen, dass das quadratische Abstimmen als kontinuierliche und dezentrale Version des VCG-Mechanismus wirkt: Die Kosten $v_i^2$ spiegeln auf optimale Weise die erwartete Wahrscheinlichkeit wider, dass die Stimme von $i$ das Ergebnis verändert, multipliziert mit dem aggregierten Verlust der übrigen Teilnehmer.

### 3.3 Bedingung des Bayes-Nash-Gleichgewichts bei QV
In einem Spiel mit unvollständiger Information, in dem die Bewertungen $u_i$ aus einer Verteilung $F(u)$ gezogene i.i.d. Zufallsvariablen sind, bildet ein Strategieprofil $(v_1^*, v_2^*, \dots, v_N^*)$ ein **Bayes-Nash-Gleichgewicht**, wenn für jeden Agenten $i$ und jede Bewertung $u_i$ gilt:

$$v_i^*(u_i) = \arg\max_{v_i} \left\{ \mathbb{E}_{\mathbf{u}_{-i}} \left[ u_i \cdot \mathbb{I}\left(v_i + \sum_{j \neq i} v_j^*(u_j) > 0\right) \right] - v_i^2 \right\}$$

Im symmetrischen Nash-Gleichgewicht ist die erwartete Pivotalitätsrate $p' = \mathbb{E}[p'(V)]$ konstant und für alle Agenten identisch, was ein stabiles lineares Gleichgewicht folgender Form sichert:

$$v_i^*(u_i) = \left(\frac{p'}{2}\right) u_i$$

---

*Weiter in: „Quadratisches Abstimmen (2/2)“.*

</div>
