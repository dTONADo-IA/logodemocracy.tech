---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Entwicklungswerkzeuge (1/3)"
tags:
- alfabetizacion-digital
- desarrollo
- terminal
- termux
- github
- render
- cli
- herramientas
- humanidades-digitales
---

<div align="justify">

# Entwicklungswerkzeuge

## Zentrale Frage

Welche Werkzeuge muss ein Geisteswissenschaftler verstehen, um vom Benutzen der Technologie zum Bauen mit ihr überzugehen?

## Zentrale Idee

Software zu entwickeln besteht nicht nur darin, programmieren zu lernen.

Bevor wir Code schreiben, müssen wir lernen, mit den Werkzeugen zu arbeiten, mit denen sich dieser Code erstellen, ändern, testen, organisieren und veröffentlichen lässt.

- Ein Terminal.
- Ein Texteditor.
- Ein Repository.
- Ein Versionskontrollsystem.
- Ein Server.
- Eine Bereitstellungsplattform.
- Ein Browser.
- Ein Cloud-Konto.
- Eine Befehlszeilenschnittstelle.

Am Anfang können diese Werkzeuge unverbunden wirken.

Aber sie bilden ein System.

Wer dieses System versteht, kann auch ohne ingenieurwissenschaftlichen Hintergrund beginnen, schrittweise Technologie zu bauen.

Die Frage lautet nicht:

> „Kann ich programmieren?“

Die Ausgangsfrage lautet:

> „Kann ich mit den Werkzeugen arbeiten, die aus einer Idee etwas machen, das funktioniert?“

## Der Computer als Arbeitswerkzeug

Wenn wir einen Computer benutzen, denken wir normalerweise an die Anwendungen, die wir sehen.

- Einen Browser.
- Eine Textverarbeitung.
- Eine Messaging-App.
- Eine Videoplattform.

Aber unter diesen Oberflächen liegt eine weitere Schicht.

- Dateien.
- Ordner.
- Prozesse.
- Programme.
- Server.
- Netzwerke.
- Betriebssysteme.
- Konfigurationen.

Lange Zeit waren diese Schichten für den Nutzer verborgen.

Das machte die Benutzung von Computern einfacher.

Aber es hatte auch eine Folge:

Viele Menschen lernten, Technologie zu benutzen, ohne zu lernen, wie die Technologie funktioniert, die sie benutzten.

Die digitale Bildung für Geisteswissenschaftler will diese Schicht teilweise durchdringen.

Nicht, um alle Menschen zu Ingenieuren zu machen.

Sondern um ihnen genug Verständnis zu geben, damit sie bauen können.

## Das Terminal

Eines der ersten Werkzeuge, das fremd wirken kann, ist das Terminal.

Statt auf Symbole zu klicken, schreiben wir Anweisungen.

Zum Beispiel:

`pwd`

damit können wir den Computer bitten, uns zu sagen, wo wir uns befinden.

Mit:

`ls`

können wir sehen, welche Dateien an diesem Ort liegen.

Mit:

`cd proyecto`

können wir in einen Ordner wechseln.

Das Terminal wirkt weniger freundlich als eine grafische Oberfläche.

Aber es hat eine mächtige Eigenschaft:

Es erlaubt, mit präzisen Anweisungen direkt mit dem System zu sprechen.

### Das Terminal ist nicht Programmieren

Es ist wichtig, beides zu unterscheiden.

Ein Terminal zu benutzen heißt nicht unbedingt zu programmieren.

Wir können Befehle verwenden, um:

- uns zwischen Ordnern zu bewegen;
- Dateien zu erstellen;
- sie zu kopieren;
- sie zu löschen;
- Werkzeuge zu installieren;
- Programme auszuführen;
- Informationen abzufragen;
- Server zu starten;
- uns mit externen Diensten zu verbinden.

Das Terminal ist in gewissem Sinne eine Steuerungsschnittstelle.

Wer lernt, es zu benutzen, versteht, dass der Computer nicht nur eine Sammlung von Fenstern ist.

Er ist ein System, das Anweisungen empfangen kann.

## Termux: das Terminal aufs Telefon bringen

Auf Android gibt es ein für dieses Lernen besonders interessantes Werkzeug:

Termux.

Termux erlaubt es, eine Terminalumgebung direkt auf einem Android-Gerät zu nutzen.

Ein praktischer Hinweis zur Vorsicht: Es empfiehlt sich, es von F-Droid oder von GitHub zu installieren, den Quellen, die das Projekt selbst empfiehlt. Die Version aus Google Play hat Einschränkungen und lässt sich nicht mit der von F-Droid mischen, weil beide mit unterschiedlichen Schlüsseln signiert sind.

Das hat eine wichtige pädagogische Folge.

Entwicklung ist nicht mehr zwangsläufig an einen herkömmlichen Computer gebunden.

Wir können anfangen zu experimentieren mit:

- Dateien;
- Befehlen;
- Programmen;
- Servern;
- Git;
- Code;
- Automatisierungen.

Sogar von einem Telefon oder Tablet aus.

Das Ziel ist nicht, das Mobilgerät in einen professionellen Ingenieurarbeitsplatz zu verwandeln.

Das Ziel ist, etwas Grundlegenderes zu verstehen:

Wir können direkt mit dem System interagieren, das unsere Werkzeuge ausführt.

## Dateien sind das Baumaterial

Bevor wir an große Programme denken, müssen wir etwas viel Einfacheres verstehen:

Ein Projekt besteht aus Dateien.

Eine Datei kann enthalten:

- Text;
- Code;
- Konfiguration;
- Daten;
- Anweisungen;
- Dokumentation.

Mit einem Ordner lassen sich diese Dateien organisieren.

Zum Beispiel:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
└── README.md
```

Das mag trivial erscheinen.

Aber diese Struktur zu verstehen ist grundlegend.

Ein Softwareprojekt erscheint nicht auf magische Weise in einer Anwendung.

Es besteht aus Teilen, die wir betrachten, ändern und neu anordnen können.

## Der Code-Editor

Wir brauchen auch ein Werkzeug, um mit diesen Dateien zu arbeiten.

- Das kann ein grafischer Editor sein.
- Das kann ein Editor innerhalb des Terminals sein.
- Das kann eine mobile Anwendung sein.

Wichtig ist nicht, mit dem ausgefeiltesten Werkzeug anzufangen.

Wichtig ist, etwas viel Grundlegenderes tun zu können:

eine Datei öffnen, sie verstehen, sie ändern und sie speichern.

Wenn jemand damit beginnt, vollzieht sich eine wichtige Veränderung.

Software ist nicht länger etwas, das diese Person nur konsumiert.

Sie wird allmählich zu etwas, das diese Person verändern kann.

## Git: sich an Änderungen erinnern

Wenn unsere Projekte wachsen, taucht ein Problem auf.

Was geschieht, wenn wir etwas ändern und es danach nicht mehr funktioniert?

Was geschah vorher?

Welche Datei haben wir geändert?

Welchen Teil haben wir gelöscht?

Wie kommen wir zurück?

Hier kommt Git ins Spiel.

Mit Git lässt sich die Geschichte eines Projekts aufzeichnen.

Wir können es uns als Gedächtnis der Entwicklung vorstellen.

Statt nur zu haben:

`proyecto-final/`

können wir eine Geschichte davon haben, wie wir dorthin gelangt sind.

Das erlaubt es, mit größerer Sicherheit zu experimentieren.

Wir können ändern. Testen. Uns irren. Zurückgehen. Es erneut versuchen.

Git macht die Entwicklung zu einem viel leichter umkehrbaren Prozess.

## GitHub: das Projekt speichern und teilen

Git und GitHub sind nicht genau dasselbe.

Git ist ein Werkzeug zur Versionskontrolle.

GitHub ist eine Plattform, auf der man Git-Repositorys hosten und gemeinsam an ihnen arbeiten kann.

Ein Projekt kann sich auf unserem Gerät und zugleich in einem entfernten Repository befinden.

Zum Beispiel:

```text
   Gerät
     ↓
    Git
     ↓
  GitHub
```

So haben wir eine entfernte Kopie des Projekts, und die Arbeit mit anderen Personen oder mit verschiedenen Geräten wird leichter.

Auch unser Verhältnis zum Code verändert sich.

Das Projekt ist nicht länger einfach ein verlorener Ordner auf unserem Computer.

Es kann zu einem identifizierbaren, versionierten und teilbaren Objekt werden.

*Weiter in: „Entwicklungswerkzeuge (2/3)“.*

</div>
