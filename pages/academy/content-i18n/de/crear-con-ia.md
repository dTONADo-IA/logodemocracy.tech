---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Mit KI erschaffen: vom Text zum Projekt (1/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- programacion
- codigo
- algoritmos
- proyectos
- colaboracion
- documentacion
- humanidades-digitales
---

<div align="justify">

# Mit KI erschaffen: vom Text zum Projekt

## Zentrale Frage

Wie können wir eine in menschlicher Sprache ausgedrückte Idee mithilfe künstlicher Intelligenz in ein echtes Technologieprojekt verwandeln?

## Zentrale Idee

Mit künstlicher Intelligenz etwas zu erschaffen besteht nicht einfach darin, eine KI Code schreiben zu lassen.

Zwischen einer Idee und einer funktionierenden Anwendung liegt eine Kette von Umwandlungen.

Eine Person kann damit anfangen zu sagen:

> „Ich möchte ein Werkzeug schaffen, das Menschen beim Lernen hilft.“

Aber eine Anwendung braucht etwas viel Konkreteres.

Sie braucht:

- Ziele;
- Funktionen;
- Daten;
- Dateien;
- Algorithmen;
- Code;
- Schnittstellen;
- Dienste;
- Tests;
- Dokumentation;
- Infrastruktur.

Künstliche Intelligenz kann uns helfen, diesen Weg zu gehen.

Aber dafür müssen wir lernen, eine abstrakte Idee schrittweise in konkrete Anweisungen zu verwandeln, danach in Code und schließlich in ein System, das ein Computer ausführen kann.

Wir können den Prozess so darstellen:

```text
Idee
  ↓
Problem
  ↓
Funktionen
  ↓
Entwurf
  ↓
Algorithmen
  ↓
Code
  ↓
Test
  ↓
Korrektur
  ↓
Integration
  ↓
Anwendung
```

Die Grundidee ist einfach:

Mit KI zu erschaffen heißt zu lernen, eine menschliche Absicht schrittweise in ein System zu übersetzen, das eine Maschine ausführen kann.

## Von der Idee zum Problem

Eine der ersten Schwierigkeiten beim Entwickeln ist, dass wir meist mit einer zu großen Idee anfangen.

Zum Beispiel:

> „Ich möchte eine Bildungsplattform mit künstlicher Intelligenz schaffen.“

Das ist noch keine technische Spezifikation.

Wir müssen anfangen zu fragen:

- Welches Problem wollen wir lösen?
- Für wen?
- Was sollte der Nutzer tun können?
- Was sollte geschehen, wenn der Nutzer eine bestimmte Handlung ausführt?
- Welche Informationen braucht das System?
- Welches Ergebnis erwarten wir?

Die KI kann uns helfen, eine allgemeine Idee in konkretere Fragen zu verwandeln.

Zum Beispiel:

```text
Idee:
eine Bildungsplattform schaffen.

Problem:
Die Nutzer müssen komplexe Begriffe
auf persönlich zugeschnittene Weise lernen.

Funktion:
Der Nutzer kann ein Dokument auswählen.

Aktion:
Das System analysiert das Dokument.

Ergebnis:
Der Tutor erzeugt eine Frage, die an das
Niveau des Nutzers angepasst ist.
```

Die Idee beginnt, zu Verhalten zu werden.

## Eine Anwendung ist eine Gesamtheit von Verhaltensweisen

Wenn wir eine Anwendung nutzen, sehen wir normalerweise eine Oberfläche.

- Einen Button.
- Einen Bildschirm.
- Ein Formular.
- Ein Menü.

Aber hinter jedem Element steht irgendein Verhalten.

Wenn wir drücken:

`[Enviar]`

können viele Dinge geschehen.

Der Browser kann:

- die Daten erfassen;
- sie umwandeln;
- sie an den Server senden;
- auf eine Antwort warten;
- Informationen empfangen;
- sie verarbeiten;
- sie dem Nutzer anzeigen.

Deshalb lässt sich eine Anwendung als eine Gesamtheit aufeinander abgestimmter Verhaltensweisen verstehen.

Wir können anfangen zu denken:

> „Was sollte geschehen?“

bevor wir denken:

> „Welchen Code muss ich schreiben?“

Dieser Unterschied ist grundlegend.

## Was ist ein Algorithmus?

Vor dem Code kommt ein weiterer wichtiger Begriff:

der Algorithmus.

Ein Algorithmus ist eine festgelegte Abfolge von Schritten, um ein Problem zu lösen oder ein Ergebnis hervorzubringen.

Wir müssen nicht mit komplizierter Mathematik anfangen.

Wir können an ein Rezept denken.

Zum Beispiel:

1. Eine Zahl entgegennehmen.
2. Prüfen, ob sie größer als 10 ist.
3. Wenn sie größer als 10 ist, „hoch“ anzeigen.
4. Wenn nicht, „niedrig“ anzeigen.

Das beschreibt bereits einen Algorithmus.

Der Algorithmus drückt die Logik aus.

Der Code drückt diese Logik in einer Sprache aus, die der Computer ausführen kann.

Deshalb können wir unterscheiden:

```text
Problem
   ↓
Algorithmus
   ↓
Code
   ↓
Ausführung
```

Die künstliche Intelligenz kann uns helfen, von einer Ebene zur nächsten zu gelangen.

## Der Algorithmus ist nicht der Code

Diese Unterscheidung ist für einen Geisteswissenschaftler besonders wichtig.

Wir können eine Lösung erklären, ohne sie programmieren zu können.

Zum Beispiel:

> „Das System soll eine Liste von Dokumenten entgegennehmen, sie nach Datum ordnen und die neuesten zuerst anzeigen.“

Darin steckt eine Logik.

Die KI kann uns helfen, sie in einen Algorithmus zu verwandeln:

1. Die Dokumente entgegennehmen.
2. Das Datum jedes Dokuments ermitteln.
3. Die Daten vergleichen.
4. Absteigend sortieren.
5. Die Dokumente anzeigen.

Danach kann sie diesen Algorithmus in Code verwandeln.

Zum Beispiel:

```js
documents.sort((a, b) => b.date - a.date);
```

Der Code ist die konkrete Umsetzung einer Logik.

Wer diesen Unterschied versteht, kann mit einer KI sprechen, noch bevor er programmieren kann.

## Code ist eine Art, Anweisungen zu geben

Wir können uns Code als eine Sprache vorstellen, mit der wir Anweisungen ausdrücken, die ein Computer ausführen kann.

Zum Beispiel:

```js
const nombre = "Ana";
console.log(nombre);
```

Hier sagen wir ungefähr:

> „Speichere den Text "Ana" in einer Variablen namens nombre und zeige ihn dann an.“

Code ist keine Zauberei.

Er ist eine strukturierte Art, Operationen auszudrücken.

Dieser Gedanke ist wichtig, weil er unser psychologisches Verhältnis zum Programmieren verändern kann.

Wir müssen nicht mit dem Gedanken anfangen:

> „Ich muss eine völlig unbekannte Sprache lernen.“

Wir können mit dem Gedanken beginnen:

> „Ich muss lernen, bestimmte Anweisungen so auszudrücken, dass der Computer sie ausführen kann.“

Die künstliche Intelligenz kann uns bei dieser Übersetzung helfen.

## Mit der KI sprechen, bevor man Code schreibt

Eine der besten Praktiken zu Beginn einer Entwicklung besteht darin, nicht sofort zu verlangen:

> „Schreib den Code.“

Besser ist es, mit dieser Bitte zu beginnen:

> „Hilf mir, die Lösung zu entwerfen.“

Wir können die KI bitten, uns dabei zu helfen, Folgendes zu bestimmen:

- das Problem;
- die Funktionen;
- die Komponenten;
- die nötigen Daten;
- die Algorithmen;
- die Dateien;
- die Abhängigkeiten;
- die Tests.

So lässt sich zuerst eine Landkarte erstellen.

Danach können wir verlangen:

> „Verwandle diese Lösung jetzt in technische Anweisungen.“

Und erst danach:

> „Setze diese Anweisungen um.“

Der Prozess wird zu:

```text
Idee
 ↓
Gespräch
 ↓
Entwurf
 ↓
Anweisungen
 ↓
Code
```

Das verringert erheblich die Wahrscheinlichkeit, etwas zu bauen, von dem wir nicht wissen, warum es existiert.

## Vom Text zu den Dateien

Eine Idee ist zunächst Text.

Aber ein Projekt braucht Struktur.

Zum Beispiel:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
├── README.md
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Jede Datei erfüllt eine Funktion.

Wir können eine KI bitten:

> „Schlage ausgehend von dieser Spezifikation eine erste Dateistruktur vor.“

Die KI kann uns helfen, diese Struktur zu entwerfen.

Danach können wir jedes Teil Schritt für Schritt bauen.

Das ist wichtig:

Wir müssen nicht das ganze Projekt auf einmal bauen.

Wir können es Stück für Stück bauen.

*Weiter in: „Mit KI erschaffen: vom Text zum Projekt (2/4)“.*

</div>
