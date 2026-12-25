---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Mit KI erschaffen: vom Text zum Projekt (2/4)"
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

# Mit KI erschaffen: vom Text zum Projekt — Teil 2 von 4

*Fortsetzung von: „Mit KI erschaffen: vom Text zum Projekt (1/4)“.*

## Codes sprechen miteinander

Eine Anwendung besteht selten aus einer einzigen Datei.

Normalerweise gibt es verschiedene Komponenten.

Zum Beispiel:

```text
Frontend
   ↓
API
   ↓
Backend
   ↓
Datenbank
```

Jede Komponente erledigt eine Aufgabe.

Aber sie muss auch mit den anderen kommunizieren.

Das Frontend kann senden:

```json
{
  "text": "Hola"
}
```

Das Backend kann antworten:

```json
{
  "response": "Hallo. Wobei kann ich dir helfen?"
}
```

Damit das funktioniert, müssen beide Komponenten bestimmte Regeln einhalten.

Hier taucht ein Begriff auf, den wir in „Entwicklung mit einem Team künstlicher Intelligenzen“ gründlich ausführen werden: der Vertrag.

Der Vertrag legt fest, wie die verschiedenen Teile des Systems miteinander sprechen.

## Der Vertrag als gemeinsame Sprache

Stellen wir uns vor, eine KI entwickelt das Frontend und eine andere das Backend.

Wenn sie keine Vereinbarung haben, kann die eine bauen:

`POST /api/message`

während die andere erwartet:

`POST /api/chat`

Die eine kann senden:

```json
{
  "text": "..."
}
```

und die andere erwarten:

```json
{
  "message": "..."
}
```

Der Code kann auf beiden Seiten einwandfrei geschrieben sein.

Aber das System wird nicht funktionieren.

Das Problem ist, dass sie nicht dieselbe Sprache sprechen.

Deshalb müssen wir dokumentieren:

- Namen;
- Formate;
- Endpunkte;
- Parameter;
- Antworten;
- Fehler;
- Versionen.

Der Vertrag erlaubt es, verschiedene Teile relativ unabhängig voneinander zu entwickeln und sie trotzdem miteinander sprechen zu lassen.

## In Blöcken bauen

Eine grundlegende Empfehlung bei der Arbeit mit KI lautet, nicht ohne Not riesige Dateien oder gewaltige Codeblöcke zu bauen.

Besser ist es, relativ kleine Komponenten zu bauen.

Zum Beispiel:

```text
autenticacion.js
usuarios.js
documentos.js
chat.js
api.js
```

statt die gesamte Logik in einer einzigen riesigen Datei zu bündeln.

Das hat mehrere Vorteile.

Ein kleiner Block:

- ist leichter zu verstehen;
- ist leichter zu testen;
- ist leichter zu ändern;
- ist leichter zu erklären;
- ist für eine KI leichter zu prüfen;
- erlaubt es, Fehler genauer zu lokalisieren.

Die Modularität nützt nicht nur dem Programmierer.

Sie nützt auch der künstlichen Intelligenz, die mit uns zusammenarbeitet.

## Die Regel der kleinen Änderung

Wenn wir mit KI entwickeln, ist es besonders nützlich, kleine Änderungen vorzunehmen.

Statt zu verlangen:

> „Schreib die ganze Anwendung neu und füge Authentifizierung, Zahlungen, Profile, künstliche Intelligenz und ein Verwaltungspanel hinzu.“

können wir aufteilen:

1. Authentifizierung erstellen.
2. Authentifizierung testen.
3. Profile integrieren.
4. Profile testen.
5. Panel erstellen.
6. Panel testen.

Jede Änderung erzeugt einen neuen Zustand des Systems.

Wenn etwas nicht mehr funktioniert, wissen wir ungefähr, wo wir suchen müssen.

So können wir auch Git nutzen, um die Geschichte zu bewahren.

## Kurzer, überprüfbarer Code

Code sollte nicht unnötig lang sein.

Wenn ein Block zu viele Verantwortlichkeiten enthält, wird es schwer zu wissen, was er tut.

Eine Funktion zum Beispiel, die:

- eine Datenbank abfragt;
- den Nutzer validiert;
- Daten umwandelt;
- eine Antwort erzeugt;
- Fehler protokolliert;
- eine E-Mail sendet;

kann funktionieren.

Aber sie kann auch schwer zu verstehen und zu ändern sein.

Es ist besser, Verantwortlichkeiten zu trennen, wenn es sinnvoll ist:

```text
validarUsuario()
      ↓
obtenerDatos()
      ↓
transformarDatos()
      ↓
generarRespuesta()
```

So kann jedes Teil einzeln überprüft werden.

Die Frage lautet nicht:

> „Wie viel Code kann ich schreiben?“

Sondern:

> „Wie kann ich etwas bauen, das klein genug ist, um es zu verstehen und zu pflegen?“

## Kommentare erklären den Code

Kommentare erfüllen eine besonders wichtige Funktion, wenn wir mit KI arbeiten.

Wir können schreiben:

```js
// Wir prüfen, ob der Nutzer eine aktive Sitzung hat,
// bevor wir den Zugriff auf das Dokument erlauben.
if (user.isAuthenticated) {
    openDocument();
}
```

Der Kommentar ändert nicht die Funktionsweise des Programms.

Aber er erklärt die Absicht.

Das ist besonders nützlich, wenn eine KI den Code Wochen später erneut durchsieht.

Sie kann sehen:

`if (user.isAuthenticated)`

und verstehen, was es tut.

Aber der Kommentar kann erklären:

warum diese Bedingung nötig ist.

Deshalb ist es ratsam, mit Kommentaren zu erklären:

- Absicht;
- Entscheidungen;
- Einschränkungen;
- nicht offensichtliches Verhalten;
- Gründe, eine bestimmte Logik beizubehalten.

Es ist nicht nötig, jede Zeile zu kommentieren.

Ein guter Kommentar erklärt, was beim bloßen Lesen des Codes nicht offensichtlich ist.

## Code, der sich lesen lässt

Eine Anwendung muss sich nicht nur ausführen lassen.

Sie sollte sich auch verstehen lassen.

Deshalb ist es wichtig:

- klare Namen zu verwenden;
- Verantwortlichkeiten zu trennen;
- unnötig lange Funktionen zu vermeiden;
- stimmige Strukturen beizubehalten;
- wichtige Entscheidungen zu kommentieren;
- Verträge zu dokumentieren.

Zum Beispiel:

`const usuarioActual = obtenerUsuarioActual();`

ist verständlicher als:

`const x = getData();`

So wird Code zu einer Form der Kommunikation zwischen Menschen und Maschinen.

Und in einem KI-gestützten Projekt auch zwischen verschiedenen künstlichen Intelligenzen.

## Das externe Gedächtnis des Projekts

Wie wir zuvor gesehen haben, kann eine KI Kontext verlieren.

Deshalb braucht das Projekt ein Gedächtnis außerhalb des Gesprächs.

Wir können verwenden:

```text
/docs
    arquitectura.md
    contrato.md
    decisiones.md
    instrucciones.md
    modulo-usuarios.md
```

Mit diesen Dokumenten lässt sich der Kontext rekonstruieren.

Wir können einer neuen KI sagen:

> „Lies zuerst arquitectura.md und contrato.md. Sieh dir danach modulo-usuarios.md an. Ändere noch nichts. Erkläre mir, wie du das System verstehst.“

Das ist etwas ganz anderes, als ein Gespräch bei null zu beginnen.

Die Dokumentation wird zu einer Art gemeinsamem externem Gedächtnis.

## Ein Dokument für jede wichtige Entscheidung

Nicht alles muss dokumentiert werden.

Aber einige Entscheidungen sollten festgehalten werden.

Zum Beispiel:

```text
Entscheidung:

Das Frontend greift nicht direkt auf die Datenbank zu.

Grund:

Jeder Vorgang läuft über das Backend, um Authentifizierung
und Berechtigungsprüfung zu zentralisieren.
```

Das kann verhindern, dass eine spätere KI eine unvereinbare Lösung vorschlägt.

Die Dokumentation erlaubt es zu sagen:

> „Wir fangen nicht bei null an. Es gibt bereits eine Entscheidung.“

## Das Projekt als fortlaufend wachsendes Gespräch

Wir können uns die KI-gestützte Entwicklung als ein Gespräch vorstellen, das sich auf verschiedenen Trägern ansammelt.

Ein Teil liegt im Gespräch mit der KI; ein anderer in den Dateien; ein anderer in Git; ein anderer in den Verträgen; ein anderer in der Dokumentation; ein anderer in den Tests.

Wir müssen uns nicht auf ein einziges Gespräch verlassen, um die ganze Geschichte zu bewahren.

Das Gespräch kann sich ändern.

Die Dokumentation bleibt.

*Weiter in: „Mit KI erschaffen: vom Text zum Projekt (3/4)“.*

</div>
