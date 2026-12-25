---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Mit KI erschaffen: vom Text zum Projekt (3/4)"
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

# Mit KI erschaffen: vom Text zum Projekt — Teil 3 von 4

*Fortsetzung von: „Mit KI erschaffen: vom Text zum Projekt (2/4)“.*

## Testen, bevor es weitergeht

Ein häufiger Fehler besteht darin, viele Dinge zu bauen, bevor man prüft, ob die ersten funktionieren.

Besser ist es, kurze Zyklen zu nutzen:

```text
bauen
   ↓
testen
   ↓
beobachten
   ↓
korrigieren
   ↓
erneut testen
```

Zum Beispiel:

> „Bringen wir zuerst den Button zum Laufen.“

Danach:

> „Sorgen wir jetzt dafür, dass er die Daten sendet.“

Danach:

> „Zeigen wir jetzt die Antwort an.“

Danach:

> „Fügen wir jetzt eine Fehlerbehandlung hinzu.“

Jede Etappe fügt kontrolliert Komplexität hinzu.

## Fehler gehören zur Entwicklung

Wenn erscheint:

`404`

bedeutet das nicht einfach:

> „Etwas ist schiefgegangen.“

Es bedeutet, dass wir Informationen haben.

Wir können fragen:

> „Was bedeutet diese 404 in diesem Kontext?“

Wenn erscheint:

`500`

können wir fragen:

> „Welcher Teil des Servers hat diesen Fehler verursacht?“

Wenn erscheint:

`SyntaxError`

können wir fragen:

> „Welcher Teil des Codes hat ein Syntaxproblem?“

Die KI kann uns helfen, diese Meldungen zu deuten.

Aber wir müssen lernen, den passenden Kontext zu liefern:

1. was wir zu tun versuchten;
2. welchen Befehl wir ausgeführt haben;
3. was geschah;
4. welcher Fehler erschien;
5. welcher Code damit zusammenhängt.

Die Qualität der Hilfe hängt in hohem Maße von der Qualität des Kontexts ab.

## Eine KI auf nützliche Weise um Code bitten

Eine vage Bitte kann eine vage Antwort hervorbringen.

Statt:

> „Mach mir eine Anwendung.“

können wir sagen:

> „Ich möchte eine einfache Webanwendung bauen. Der Nutzer soll ein Dokument hochladen, es an ein Backend senden und eine von einem KI-Modell erzeugte Antwort erhalten können. Zuerst möchte ich die Architektur festlegen. Schreib noch keinen Code.“

Danach:

> „Schlage jetzt die Dateistruktur vor.“

Danach:

> „Lege jetzt den Vertrag zwischen Frontend und Backend fest.“

Danach:

> „Erzeuge jetzt nur die Datei app.js.“

Danach:

> „Erkläre mir, was jeder Block tut, bevor du weitermachst.“

Die KI ist dann nicht mehr nur ein Generator.

Sie wird zu einer Partnerin beim Bauen.

## Der Prompt als Arbeitsanweisung

An diesem Punkt können wir besser verstehen, was ein guter Prompt ist.

Er ist nicht unbedingt ein geistreicher Satz.

Er kann ein Arbeitsdokument sein.

Zum Beispiel:

```text
ROLLE:
Handle als Frontend-Entwickler.

ZIEL:
Den Button „Vertiefen“ implementieren.

KONTEXT:
Das aktive Dokument ist bereits in der Anwendung geladen.

VERTRAG:
Das Backend empfängt { text, userId }.

EINSCHRÄNKUNGEN:
Das System zur Dateiauswahl nicht ändern.

AUFGABE:
Ausschließlich archive.js ändern.

ERWARTETES ERGEBNIS:
Beim Klick auf „Vertiefen“ automatisch
das aktuell geladene Dokument verwenden.

VOR DEM SCHREIBEN:
Erkläre, was du ändern wirst.
```

Diese Art von Anweisung verringert die Mehrdeutigkeit.

Die KI erhält:

- Rolle;
- Ziel;
- Kontext;
- Vertrag;
- Einschränkungen;
- Aufgabe;
- erwartetes Ergebnis.

Das ähnelt viel mehr einem Arbeitsauftrag als einer Frage.

## Vom großen Projekt zum nächsten Schritt

Ein Projekt kann riesig sein.

Aber die nächste Handlung kann klein sein.

Unser Ziel kann sein:

> „Eine Bildungsplattform bauen.“

Aber der nächste Schritt kann sein:

> „Eine Seite erstellen, die den Titel des Kurses anzeigt.“

Danach:

> „Eine Liste von Dokumenten hinzufügen.“

Danach:

> „Ermöglichen, ein Dokument zu öffnen.“

Danach:

> „Den Button Vertiefen hinzufügen.“

Danach:

> „Den Button mit dem Backend verbinden.“

Die Entwicklung erscheint als eine Abfolge kleiner Schritte.

Das mindert das Gefühl, vor einem unbezwingbaren Berg zu stehen.

## Die KI kann bauen, aber lenken müssen wir

Eine KI kann in Sekunden Hunderte Codezeilen schreiben.

Das heißt nicht, dass wir sie darum bitten sollten.

Manchmal ist die beste Anweisung:

> „Schreib noch nicht. Hilf mir zu denken.“

Danach:

> „Schlage jetzt eine Lösung vor.“

Danach:

> „Zerlege sie jetzt in Aufgaben.“

Danach:

> „Setzen wir nur die erste um.“

Diese Reihenfolge ist wichtig.

Die Geschwindigkeit, mit der die KI erzeugt, kann viel größer sein als unsere Fähigkeit, das Erzeugte zu verstehen.

Deshalb müssen wir die Geschwindigkeit des Prozesses steuern.

## Die Größe unseres Verständnisses

Es gibt eine wichtige pädagogische Regel:

Wir sollten nicht viel schneller vorankommen, als wir verstehen können.

Wenn eine KI 2.000 Codezeilen erzeugt und wir nicht wissen, was sie tun, haben wir Code hervorgebracht, aber nicht unbedingt etwas gelernt.

Wenn sie dagegen 50 Zeilen erzeugt, wir sie durchsehen, ausführen, ihre Funktion verstehen und dann weitere 50 hinzufügen, wächst unser Wissen zusammen mit dem Projekt.

Das Ziel ist nicht nur, fertig zu werden.

Es ist, bauen zu lernen.

## Eine praktische Methodik

Wir können den Schaffensprozess mit KI in zehn Schritten zusammenfassen:

1. **Ausdrücken.** Beschreibe die Idee in menschlicher Sprache.
2. **Eingrenzen.** Bestimme, welches konkrete Problem du lösen willst.
3. **Zerlegen.** Teile das Problem in kleine Funktionen auf.
4. **Entwerfen.** Bitte die KI, eine Architektur vorzuschlagen.
5. **Vertraglich festlegen.** Bestimme, wie die verschiedenen Komponenten miteinander kommunizieren werden.
6. **Dokumentieren.** Halte Architektur, Entscheidungen und wichtige Absichten fest.
7. **Umsetzen.** Baue ein kleines Teil.
8. **Testen.** Prüfe, ob es wirklich funktioniert.
9. **Prüfen lassen.** Bitte eine andere KI, das Ergebnis zu überprüfen.
10. **Integrieren.** Füge das Teil in das System ein und mach weiter.

Wir können es so darstellen:

```text
Idee
 ↓
Problem
 ↓
Funktion
 ↓
Architektur
 ↓
Vertrag
 ↓
Dokumentation
 ↓
Code
 ↓
Test
 ↓
Audit
 ↓
Integration
 ↓
nächste Funktion
```

## Ein vollständiges Beispiel

Stellen wir uns vor, wir wollen eine kleine Anwendung bauen, mit der man sich mit einem Dokument unterhalten kann.

Wir beginnen mit einer Idee:

> „Ich möchte Fragen zu einem Dokument stellen können.“

Wir verwandeln sie in Funktionen:

1. Dokument laden;
2. Dokument anzeigen;
3. Frage schreiben;
4. Frage senden;
5. Antwort empfangen;
6. Antwort anzeigen.

Danach bestimmen wir Komponenten:

```text
Browser
    ↓
Frontend
    ↓
Backend
    ↓
KI-Modell
```

Wir legen einen Vertrag fest:

```json
{
  "document": "...",
  "question": "..."
}
```

und eine Antwort:

```json
{
  "answer": "..."
}
```

Danach erstellen wir die Struktur:

```text
document-chat/
├── index.html
├── styles.css
├── app.js
├── server.js
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Wir bauen zuerst die Oberfläche.

Wir testen sie.

Danach bauen wir das Backend.

Wir testen es.

Danach verbinden wir beide.

Wir testen es erneut.

Schließlich binden wir das KI-Modell an.

Jeder Schritt bringt etwas Beobachtbares hervor.

So wird aus einer Idee am Ende ein System.

*Weiter in: „Mit KI erschaffen: vom Text zum Projekt (4/4)“.*

</div>
