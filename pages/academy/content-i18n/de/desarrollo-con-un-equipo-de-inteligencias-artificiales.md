---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Entwicklung mit einem Team künstlicher Intelligenzen (1/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- agentes
- roles
- arquitectura-de-colaboracion
- contratos
- auditoria
- humanidades-digitales
---

<div align="justify">

# Entwicklung mit einem Team künstlicher Intelligenzen

## Zentrale Frage

Wie können wir mehrere künstliche Intelligenzen nutzen, um Software zu entwickeln, wenn wir selbst nicht über das gesamte nötige technische Wissen verfügen?

## Zentrale Idee

Eine der größten Möglichkeiten, die künstliche Intelligenz einem Geisteswissenschaftler bietet, besteht nicht einfach darin, sie Code schreiben zu lassen.

Sie besteht darin, ein **System der Zusammenarbeit zwischen verschiedenen künstlichen Intelligenzen** aufbauen zu können und ihnen unterschiedliche Funktionen, Verantwortlichkeiten und Kriterien zuzuweisen.

Eine künstliche Intelligenz kann auftreten als:

- Projektleiter;
- Architekt;
- Entwickler;
- Auditor;
- Prüfer;
- Spezialist;
- Tester;
- Dokumentar.

Der Geisteswissenschaftler kann dann eine andere Position einnehmen.

Er muss nicht jede einzelne Aufgabe selbst ausführen können.

Er muss lernen:

- zu definieren, was er bauen will;
- das Problem aufzuteilen;
- Verantwortlichkeiten zuzuweisen;
- Vereinbarungen festzulegen;
- Kontext zu liefern;
- Ergebnisse zu überprüfen;
- Fehler zu erkennen;
- zu entscheiden, wann es weitergeht;
- zu entscheiden, wann Schluss ist.

Künstliche Intelligenz kann einen Teil der fehlenden technischen Kenntnisse des Nutzers ausgleichen.

Aber damit dieser Ausgleich funktioniert, müssen wir eine **Struktur der Zusammenarbeit** aufbauen.

Der Grundgedanke lässt sich so zusammenfassen:

> Du brauchst keine einzelne künstliche Intelligenz, die alles kann. Du musst lernen, verschiedene künstliche Intelligenzen rund um ein Problem zu organisieren.

## Das Problem des Geisteswissenschaftlers angesichts der Entwicklung

Wer aus den Geisteswissenschaften kommt, kann eine vollkommen klare Vorstellung davon haben, was er bauen will.

Er kann verstehen:

- das Problem;
- die Nutzer;
- die Ziele;
- die Erfahrung, die er schaffen will;
- die Fragen, die er beantworten muss;
- die Folgen, die er bewirken will.

Aber vielleicht kennt er nicht:

- die nötige Architektur;
- die Programmiersprachen;
- die APIs;
- die Datenbanken;
- die Protokolle;
- die Server;
- die Authentifizierungssysteme;
- die Werkzeuge zur Bereitstellung.

Traditionell zwang dieser Unterschied dazu, einen Spezialisten hinzuzuziehen.

Künstliche Intelligenz verändert diese Situation teilweise.

Jetzt können wir sagen:

> „Ich habe diese Idee und muss sie in ein funktionierendes System verwandeln. Hilf mir herauszufinden, welches technische Wissen ich brauche.“

Die KI kann eine menschliche Absicht in eine Reihe technischer Probleme übersetzen.

Und danach kann sie uns helfen, sie zu lösen.

Das beseitigt nicht die Notwendigkeit zu lernen.

Es verändert, was wir lernen müssen.

## Der Projektleiter und der Entwickler

Eine der nützlichsten Methoden besteht darin, Funktionen zu trennen.

Wir können eine künstliche Intelligenz bitten, die Rolle des **Projektleiters** zu übernehmen.

Einer anderen können wir die Rolle des **Entwicklers** zuweisen.

Der Ablauf kann so aussehen:

```text
Geisteswissenschaftler
    ↓
Definiert das Ziel
    ↓
KI — Projektleiter
    ↓
Entwirft die Lösung
    ↓
Erstellt technische Anweisungen
    ↓
KI — Entwickler
    ↓
Implementiert den Code
    ↓
KI — Projektleiter
    ↓
Überprüft die Implementierung
```

Das löst ein wichtiges Problem.

Der Geisteswissenschaftler kann vielleicht nicht direkt schreiben:

> „Ändere diesen Endpoint, tausche diese Middleware aus und füge diese Validierung hinzu ...“

Aber er kann durchaus erklären:

> „Ich möchte, dass beim Klick des Nutzers auf diesen Button das Dokument, das er gerade ansieht, automatisch an den Tutor gesendet wird.“

Der Projektleiter kann diese Absicht in technische Anweisungen übersetzen.

Danach kann der Entwickler diese Anweisungen umsetzen.

Der Nutzer muss nicht alle technischen Einzelheiten im Voraus kennen.

Er muss in der Lage sein, das gewünschte Ergebnis klar zu beschreiben und zu beurteilen, ob das Ergebnis es tatsächlich erreicht.

## Die Trennung der Rollen

Die Trennung der Rollen hat einen grundlegenden Vorteil.

Sie verringert das Risiko, dass ein und dieselbe künstliche Intelligenz:

- eine Lösung entwirft;
- den Code schreibt;
- ihren eigenen Code bewertet;
- erklärt, dass alles korrekt ist.

Eine KI, die ihre eigene Lösung überprüft, kann dazu neigen, sie für vernünftig zu halten: Es wurde beobachtet, dass Sprachmodelle selbst erzeugte Texte gegenüber den von anderen geschriebenen bevorzugen können (Panickssery, Bowman und Feng, 2024).

Die Funktionen zu trennen ermöglicht eine gewisse kritische Distanz.

Diese Distanz hat eine Grenze. Wenn Projektleiter, Entwickler und Auditor dasselbe Modell mit unterschiedlichen Anweisungen sind, teilen sie ihre Verzerrungen und blinden Flecken, und getrennte Rollen sind nicht gleichbedeutend mit unabhängigen Perspektiven. Es empfiehlt sich, das Modell oder den Kontext zu variieren, den jede Rolle erhält, und vor allem mit Tests abzugleichen, die in der realen Welt ausgeführt werden. Dieses Prinzip wird in „Der Algorithmus des Briefträgers“ entfaltet.

Zum Beispiel:

### KI 1 — Projektleiter

Seine Verantwortung ist es:

- das Ziel zu verstehen;
- das Problem zu analysieren;
- die Architektur zu definieren;
- festzulegen, welche Dateien geändert werden müssen;
- technische Anweisungen zu erstellen;
- das Ergebnis zu überprüfen.

### KI 2 — Entwickler

Seine Verantwortung ist es:

- die Anweisungen interpretieren;
- die Dateien ändern;
- Code erzeugen;
- die vorgenommenen Änderungen erklären;
- mögliche Probleme melden.

### KI 3 — Auditor

Seine Verantwortung ist eine andere.

Er soll nicht versuchen, die Lösung zu bauen.

Er soll fragen:

- Wurden die Anweisungen richtig interpretiert?
- Erfüllt der Code das Ziel?
- Gibt es Fehler?
- Wurde eine bestehende Funktion beschädigt?
- Wurden die Verträge eingehalten?
- Wurde unnötige Komplexität eingeführt?
- Ist das Ergebnis gut genug, um weiterzumachen?

## Nicht alle KIs müssen nach Perfektion streben

Hier stellt sich eine besonders wichtige Frage.

Eine künstliche Intelligenz kann beim Überprüfen von Code äußerst anspruchsvoll sein.

Sie kann finden:

- kleine Unstimmigkeiten;
- mögliche Verbesserungen;
- Refactorings;
- architektonische Alternativen;
- hypothetische Probleme;
- Extremfälle.

All diese Beobachtungen können technisch interessant sein.

Aber das heißt nicht, dass sie alle wichtig sind.

Es gibt einen Unterschied zwischen:

> „Der Code könnte besser sein.“

und:

> „Der Code erfüllt seine Funktion nicht.“

In einem realen Projekt kann die ständige Suche nach der perfekten Lösung den Fortschritt verhindern.

Deshalb kann es nützlich sein, eine dritte künstliche Intelligenz einzubeziehen, deren Aufgabe genau darin besteht, das Kriterium der Hinlänglichkeit zu beurteilen.

Wir können sie fragen:

> „Hindert uns dieses Problem am Weitermachen, oder ist es einfach eine mögliche Verbesserung?“

Auf diese Weise haben wir drei Perspektiven:

```text
Projektleiter
      ↓
Was müssen wir bauen?

Entwickler
      ↓
Wie können wir es implementieren?

Auditor
      ↓
Funktioniert es und erfüllt es das Nötige?

Beurteiler der Hinlänglichkeit
      ↓
Müssen wir es jetzt korrigieren oder können wir weitermachen?
```

Die Frage ist nicht immer:

> „Ist es perfekt?“

Das kann sein:

> „Ist es gut genug für den nächsten Schritt?“

*Weiter in: „Entwicklung mit einem Team künstlicher Intelligenzen (2/4)“.*

</div>
