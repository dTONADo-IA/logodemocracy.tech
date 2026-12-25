---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Entwicklung mit einem Team künstlicher Intelligenzen (2/4)"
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

# Entwicklung mit einem Team künstlicher Intelligenzen — Teil 2 von 4

*Fortsetzung von: „Entwicklung mit einem Team künstlicher Intelligenzen (1/4)“.*

## Der Vertrag zwischen Intelligenzen

Wenn mehrere künstliche Intelligenzen an demselben Projekt arbeiten, tritt ein grundlegendes Problem auf:

Sie müssen bestimmte Regeln teilen.

Eine KI kann eine Anweisung erhalten.

Eine andere kann eine andere erhalten.

Eine dritte kann das Projekt anders interpretieren.

Wenn jede das System anders versteht, können sie beginnen, inkompatiblen Code zu erzeugen.

Hier kommt der Begriff des Vertrags ins Spiel.

Ein Vertrag ist eine Reihe von Vereinbarungen, die festlegt, wie sich die verschiedenen Teile eines Systems verhalten sollen.

Er kann festlegen:

- Namen;
- Strukturen;
- Formate;
- Eingaben;
- Ausgaben;
- Verantwortlichkeiten;
- Versionen;
- Schnittstellen;
- Regeln, die nicht geändert werden dürfen.

Zum Beispiel:

Das Frontend sendet:

```json
{
  "text": "...",
  "userId": "..."
}
```

Das Backend antwortet:

```json
{
  "summary": "...",
  "level": "low"
}
```

Solange alle Teile diese Vereinbarung einhalten, können sie miteinander kommunizieren.

Wenn eine Intelligenz ersetzt:

`summary`

durch:

`resumen`

ohne den Rest des Systems zu aktualisieren, kann ein anderer Teil aufhören zu funktionieren.

Das Problem liegt nicht unbedingt im Code.

Es liegt darin, dass der Vertrag gebrochen wurde.

## Der Vertrag lässt die Codes miteinander sprechen

Wir können uns den Vertrag als gemeinsame Sprache vorstellen.

Stellen wir uns zwei Personen vor, die zusammenarbeiten müssen, aber jeweils andere Wörter für dieselben Dinge verwenden.

Die Abstimmung wird schwierig.

Bei Software geschieht etwas Ähnliches.

Ein Modul kann sagen:

`userId`

und ein anderes erwarten:

`user_id`

Ein Modul kann zurückgeben:

`report`

und ein anderes erwarten:

`result`

Ein Vertrag legt fest:

> „So werden wir miteinander kommunizieren.“

Deshalb ist der Vertrag, wenn wir mit mehreren künstlichen Intelligenzen arbeiten, nicht nur eine technische Angelegenheit.

Er ist auch ein kognitives Werkzeug.

Er ermöglicht es, eine gemeinsame Darstellung des Systems aufrechtzuerhalten.

## Der Vertrag als externes Gedächtnis

Hier zeigt sich eine weitere grundlegende Schwierigkeit der künstlichen Intelligenz.

Künstliche Intelligenzen haben Grenzen hinsichtlich des Kontexts, den sie während einer Interaktion verfügbar halten können.

Ein Gespräch kann wachsen.

Ein Projekt kann Hunderte von Dateien enthalten.

Eine Sitzung kann enden.

Eine neue KI kann zu arbeiten beginnen, ohne die früheren Entscheidungen zu kennen.

Wenn Kontext fehlt, entsteht ein Risiko:

Die KI kann beginnen, die Lücken mit Annahmen zu füllen.

Sie kann erfinden:

- Dateinamen;
- Strukturen;
- Funktionen;
- Endpoints;
- Verhaltensweisen;
- Architekturentscheidungen.

Nicht unbedingt, weil sie versucht, uns zu täuschen.

Ihr fehlt schlicht die nötige Information.

Deshalb können wir externe Dokumente als eine Art Projektgedächtnis verwenden.

Unter ihnen nimmt der Vertrag einen zentralen Platz ein.

## Das Arbeitsgedächtnis und der Kontext

Wir können uns vorstellen, dass eine KI in jedem Moment mit einer bestimmten Menge verfügbarer Information arbeitet.

Wenn wir ihr zeigen:

- das Ziel;
- die Architektur;
- den Vertrag;
- die relevanten Dateien;
- die früheren Entscheidungen;

nimmt ihre Fähigkeit zu, kohärent zu arbeiten.

Wenn wir diesen Kontext entfernen, steigt die Wahrscheinlichkeit, dass sie Dinge erschließen muss, die wir bereits entschieden hatten.

Eine praktische Regel lautet deshalb:

Wenn eine Entscheidung wichtig ist, verlass dich nicht darauf, dass die KI sich unbegrenzt daran erinnert.

Schreib sie auf.

Wenn eine Regel wichtig ist:

Mach ein Dokument daraus.

Wenn eine Struktur erhalten bleiben muss:

Mach einen Vertrag daraus.

Wenn eine Funktion eine bestimmte Absicht hat:

Dokumentiere diese Absicht.

Die Dokumentation wird so zu einer Art externem Gedächtnis des Projekts.

## Auch Dokumente sind Teil des Systems

Wenn wir ein Projekt mit künstlicher Intelligenz entwickeln, sind Dokumente nicht unbedingt Beiwerk.

Sie können Teil der kognitiven Infrastruktur der Entwicklung werden.

Wir können zum Beispiel haben:

```text
/docs
   ├── arquitectura.md
   ├── contrato.md
   ├── decisiones.md
   ├── modulos.md
   ├── api.md
   └── instrucciones.md
```

Jedes Dokument kann eine andere Frage beantworten.

- **Architektur:** Wie ist das System aufgebaut?
- **Vertrag:** Wie sollen seine Komponenten miteinander kommunizieren?
- **Entscheidungen:** Warum wurde eine bestimmte Entscheidung getroffen?
- **Module:** Welche Verantwortung hat jeder Teil?
- **API:** Welche Eingaben und Ausgaben gibt es?
- **Anweisungen:** Was soll die nächste Person oder KI tun?

So kann eine neue künstliche Intelligenz in das Projekt einsteigen, ohne dessen ganze Geschichte von Grund auf rekonstruieren zu müssen.

## Die Absicht des Codes dokumentieren

Es gibt eine weitere, besonders wichtige Form der Dokumentation.

Wir müssen nicht nur erklären:

> „Was tut dieser Code?“

Wir müssen auch erklären:

> „Warum gibt es diesen Code?“

Diese beiden Fragen sind nicht gleich.

Zum Beispiel:

```js
if (user.isAuthenticated) {
    ...
}
```

Wir können dokumentieren, dass dieser Code:

> „prüft, ob der Nutzer authentifiziert ist.“

Aber es kann auch wichtig sein zu dokumentieren:

> „Diese Validierung existiert, weil bestimmte Funktionen nur authentifizierten Nutzern zur Verfügung stehen sollen.“

Die zweite Erklärung enthält die Absicht.

Das ist wichtig, weil eine KI den Code betrachten und zu dem Schluss kommen kann, dass ein Teil unnötig erscheint.

Dann kann sie ihn entfernen.

Kennt sie jedoch die Absicht, kann sie verstehen, dass dieser Teil eine bewusst vorgesehene Funktion erfüllt.

## Der Code kann überleben; die Absicht kann verschwinden

Projekte entwickeln sich weiter.

Eine Person schreibt Code.

Dann ändert ihn eine andere Person.

Dann überprüft ihn eine KI.

Dann refaktoriert ihn eine andere KI.

Mit der Zeit kann etwas Gefährliches geschehen:

Der Code bleibt bestehen, aber niemand erinnert sich mehr, warum er so entworfen wurde.

Deshalb ist es nützlich, drei Ebenen zu bewahren:

```text
Was tut es?
      ↓
Wie tut es das?
      ↓
Warum tut es das?
```

Die erste Ebene beschreibt das Verhalten.

Die zweite erklärt die Implementierung.

Die dritte bewahrt die Absicht.

Alle drei sind nützlich für die Arbeit mit künstlicher Intelligenz.

## Dokumentation verringert Halluzinationen

Wenn eine KI etwas nicht weiß, kann sie versuchen, es zu erschließen.

Wenn wir ihr ausdrückliche Informationen geben, verringern wir die Notwendigkeit von Schlussfolgerungen.

Statt zum Beispiel zu sagen:

> „Ändere das Authentifizierungssystem.“

können wir ihr Folgendes geben:

```text
Authentifizierungsvertrag v1.2

1. Der Nutzer wird über userId identifiziert.
2. Das Frontend speichert niemals das Passwort.
3. Das Backend validiert die Sitzung.
4. Der Endpoint /api/auth gibt zurück...
5. Diese Namen nicht ändern, ohne den Vertrag zu aktualisieren.
```

Die KI hat dann weniger Raum zum Erfinden.

Das beseitigt Fehler nicht vollständig.

Aber es verändert die Bedingungen, unter denen sie arbeitet.

Die Dokumentation wirkt als Einschränkung des Raums möglicher Interpretationen.

*Weiter in: „Entwicklung mit einem Team künstlicher Intelligenzen (3/4)“.*

</div>
