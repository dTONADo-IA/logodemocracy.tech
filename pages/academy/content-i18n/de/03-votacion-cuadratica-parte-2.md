---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Quadratisches Abstimmen (2/2)"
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

# Quadratisches Abstimmen — Teil 2 von 2

*Fortsetzung von: „Quadratisches Abstimmen (1/2)“.*

## 4. Statistische Interpretation und Aggregation

### 4.1 Formel zur Berechnung des aggregierten Ergebnisses
Gegeben seien eine Menge abgegebener Stimmen $\{v_1, v_2, \dots, v_N\}$ und die zugehörigen Kosten $C_i = v_i^2$:

* **Nettoergebnis der Stimmen ($V_{\text{total}}$):**
  $$V_{\text{total}} = \sum_{i=1}^{N} v_i$$
* **Endgültige soziale Entscheidung ($X$):**
  $$X = \begin{cases} 1 & \text{wenn } V_{\text{total}} > 0 \\ 0 & \text{wenn } V_{\text{total}} \le 0 \end{cases}$$
* **Gesamtkosten / Gesamteinnahmen ($C_{\text{total}}$):**
  $$C_{\text{total}} = \sum_{i=1}^{N} v_i^2$$
* **Schätzer der gewichteten mittleren Intensität ($\bar{u}_{\text{est}}$):**
  $$\bar{u}_{\text{est}} = \frac{1}{\alpha N} \sum_{i=1}^{N} v_i = \frac{\bar{v}}{\alpha}$$
  wobei $\bar{v} = \frac{1}{N} \sum v_i$ der Stichprobenmittelwert der abgegebenen Stimmen ist und $\alpha = \frac{p'}{2}$.

### 4.2 Beziehung zur Mehrheitsregel und asymptotische Eigenschaften
Während die gewöhnliche Mehrheitsregel den **Median** der Präferenzen annähert und die Größe der Werte ignoriert, aggregiert das quadratische Abstimmen die Intensitäten linear, um den **Mittelwert der Grundgesamtheit** der Wohlfahrt zu schätzen.

**Asymptotische Eigenschaft:** Wenn die Zahl der Wähler wächst ($N \to \infty$), strebt die Wahrscheinlichkeit, unter QV die sozial effiziente Entscheidung zu treffen (diejenige, die $\sum u_i$ maximiert), gegen $1$, im Einklang mit dem Gesetz der großen Zahlen für die Stichprobenverteilung der tatsächlichen Intensitäten.

### 4.3 Statistische Interpretation
Statistisch wirkt der Aggregationsmechanismus bei QV als erwartungstreuer Schätzer des Mittelwerts der sozialen Wohlfahrt. Jede Stimme $v_i$ wirkt wie eine verrauschte Stichprobe der zugrunde liegenden Intensität $u_i$. Beim Summieren der Stimmen $V_{\text{total}}$ verringert sich die individuelle Varianz des Rauschens mit einer Rate von $O(1/\sqrt{N})$, sodass das aggregierte Signal $V_{\text{total}}$ präzise auf das Vorzeichen des wahren Durchschnitts der Wohlfahrt der Bürger $\mathbb{E}[u]$ reagieren kann.

---

## 5. Annahmen und mathematische Grenzen

### 5.1 Annahmen über die Verteilung der Präferenzen
Die Gültigkeit des Offenbarungstheorems bei QV erfordert folgende theoretische Annahmen:

* **Quasilineare Präferenzen:** Die Nutzenfunktion des Agenten muss additiv separabel und linear in Geld oder Tokens sein: $U_i(x, c_i) = u_i \cdot x - c_i$. Das verhindert, dass Vermögenseffekte die marginale Zahlungsbereitschaft verzerren.
* **I.i.d. Bewertungen:** Es wird angenommen, dass die Intensitäten $u_i$ unabhängig und identisch verteilt sind, mit endlicher Varianz.

### 5.2 Verhalten bei nichtlinearen Präferenzen
Wenn die Agenten **Risikoaversion** oder einen abnehmenden Grenznutzen in Bezug auf Tokens/Vermögen aufweisen (z. B. logarithmischer Nutzen $U(w) = \ln w$), variiert die Grenzrate der Substitution zwischen Stimmen und Geld je nach Vermögen des Bürgers. Ein Bürger mit geringen Mitteln empfindet pro ausgegebenem Token höhere reale Nutzenkosten als ein wohlhabender Bürger, was die Beziehung $v_i \propto u_i$ verzerrt und eine Verzerrung einführt, sofern keine gleiche und nicht übertragbare Zuteilung von Tokens vorgesehen ist.

### 5.3 Bedingungen des Nash-Gleichgewichts und ihre Grenzen
In der Praxis stößt das theoretische Nash-Gleichgewicht auf drei strukturelle Grenzen:

1. **Kollusion (Wählerkartelle):**
   Wenn $k$ Agenten mit identischer Präferenz $u$ ihre Stimmen koordinieren, um insgesamt $V$ Einheiten abzugeben, betragen die Kosten für einen einzelnen isolierten Wähler $V^2$. Teilt sich die Gruppe den Kauf auf, indem sie jedem Mitglied $v = V/k$ zuweist, sinken die Gesamtkosten der Gruppe auf:
   $$\text{Kosten Gruppe} = k \cdot \left(\frac{V}{k}\right)^2 = \frac{V^2}{k}$$
   Kollusion senkt die Kosten um den Faktor $1/k$ und verzerrt das Gewicht organisierter Blöcke.
2. **Sybil-Angriffe (mehrfache falsche Identitäten):**
   Sie sind die direkte Folge des Kollusionsproblems: Ein einzelnes Individuum, das $k$ falsche Identitäten anlegt, kann seine Stimme $V$ auf seine $k$ Konten aufteilen und zahlt nur $V^2/k$. Die mathematische Verhinderung dieses Angriffs erfordert strikte Mechanismen einer eindeutigen digitalen Identität oder eines Proof of Personhood.
3. **Strategisches Wählen und asymmetrische Information:**
   Gibt es vollkommene Information über die Absichten der übrigen (z. B. durch genaue Umfragen), können Wähler mit geringer Intensität *Free-Riding* betreiben und auf fremde Stimmen vertrauen oder in Szenarien mit hoher Unsicherheit ihre Ausgaben unverhältnismäßig aufblähen.

---

## 6. Einbindung in das Modell der LogoDemokratie

Im Modell der LogoDemokratie ist das quadratische Abstimmen der zentrale mathematische Motor für die Aggregation von Präferenzen bei der Zuweisung von Bürgerhaushalten, der Priorisierung der Gesetzgebungsagenda im Virtuellen Kongress und dem gewichteten Ausgleich zwischen den Empfehlungen des Expertengremiums und dem Willen der Bürger. Indem sie polarisierende binäre Abstimmungen durch eine präzise Messung der Intensität der Bürger ersetzt, sichert die LogoDemokratie Entscheidungen, die das kollektive Wohl optimieren.

Dieses Dokument enthält die vollständigen mathematischen Grundlagen. Der Philosophenkönig (kognitiver KI-Tutor) ist darauf ausgelegt, diese Konzepte mithilfe interaktiver Beispiele, Simulationen und angeleiteter Fragen in Abstraktionsebenen zu übersetzen, die für jeden Bürger geeignet sind. Die Lernerfahrung verlangt vom Bürger nicht, die Beweise auswendig zu lernen, sondern ihre praktischen Konsequenzen zu verstehen.

</div>
