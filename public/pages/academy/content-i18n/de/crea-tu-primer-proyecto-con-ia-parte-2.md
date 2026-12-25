---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Dein erstes Projekt mit künstlicher Intelligenz erstellen (2/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- desarrollo-web
- html
- css
- javascript
- termux
- github
- render
- api
- google-cloud
- cli
- copiloto
- humanidades-digitales
---

<div align="justify">

# Dein erstes Projekt mit künstlicher Intelligenz erstellen — Teil 2 von 4

*Fortsetzung von: „Dein erstes Projekt mit künstlicher Intelligenz erstellen (1/4)“.*

## Schritt 3 — Erstelle die Struktur deiner ersten Anwendung

### Ziel

Die grundlegenden Dateien einer Website erstellen.

Wir verwenden drei Technologien:

- HTML;
- CSS;
- JavaScript.

Du musst sie nicht vollständig lernen, bevor du sie benutzt.

Wir lernen sie, während wir bauen.

### Handlungen

Erstelle im Projektordner:

```text
mi-proyecto/
├── index.html
├── style.css
└── script.js
```

Jede Datei hat eine andere Funktion.

**HTML**

Definiert die Struktur und die Inhalte der Seite.

**CSS**

Definiert, wie sie visuell dargestellt wird.

**JavaScript**

Ermöglicht Verhalten und Interaktion.

Wir können es uns so vorstellen:

```text
HTML
↓
Struktur

CSS
↓
Aussehen

JavaScript
↓
Verhalten
```

### Lern-Prompt

```text
Ich erstelle gerade meine erste Website.

Ich möchte drei Dateien verwenden:

index.html
style.css
script.js

Erkläre mir, welche Funktion jede erfüllt und wie sie miteinander zusammenhängen.

Hilf mir danach, eine Minimalversion jeder Datei zu erstellen, damit ich die Website in einem Browser öffnen kann.

Der Code soll kurz, klar und leicht zu überprüfen sein.

Füge an den wichtigen Stellen des Codes kurze Kommentare ein, die erklären, was jeder Block tut.

Füge keine unnötigen Funktionen hinzu.

Ich möchte verstehen, was wir bauen, bevor wir weitermachen.
```

### Ergebnis

Du hast jetzt die Grundstruktur einer Webanwendung.

Sie ist noch sehr einfach.

Genau das wollen wir.

---

## Schritt 4 — Bring deine erste Seite zum Laufen

### Ziel

Sehen, wie aus einer geschriebenen Idee etwas Sichtbares wird.

Jetzt verwandeln wir die anfängliche Struktur in eine Seite.

### Handlungen

1. Öffne `index.html`.
2. Füge den Inhalt deines Projekts ein.
3. Binde `style.css` ein.
4. Binde `script.js` ein.
5. Öffne die Seite in einem Browser.
6. Betrachte das Ergebnis.
7. Ändere irgendetwas.
8. Öffne sie erneut.
9. Prüfe, was sich geändert hat.

In diesem Moment geschieht etwas Wichtiges.

Der Code ist kein abstrakter Text mehr.

Er beginnt, ein Ergebnis zu erzeugen.

Du kannst ein Wort ändern und sehen, wie es erscheint.

Du kannst einen Stil ändern und beobachten, wie sich die Seite verändert.

Du kannst eine Interaktion hinzufügen und prüfen, wie sie reagiert.

### Lern-Prompt

```text
Ich möchte aus meiner Idee eine erste funktionierende Webseite machen.

Mein Projekt ist:

[BESCHREIBUNG DES PROJEKTS]

Hilf mir, nur eine erste Minimalversion zu implementieren.

Ich möchte arbeiten mit:

index.html
style.css
script.js

Gib mir den nötigen Code für jede Datei einzeln.

Der Code muss sein:

· kurz;
· einfach;
· modular;
· leicht zu lesen;
· leicht zu ändern;
· leicht von einer anderen künstlichen Intelligenz zu überprüfen.

Füge kurze Kommentare ein, um die wichtigen Blöcke zu erklären.

Füge keine Funktionen hinzu, die ich noch nicht brauche.

Erkläre mir danach, wie ich die Seite teste und was ich beobachten sollte.
```

### Ergebnis

Deine erste Anwendung läuft lokal.

Das ist ein wichtiger Moment:

Du nutzt Technologie nicht mehr nur. Du baust mit ihr.

---

## Schritt 5 — Speichere deine erste Version mit Git

### Ziel

Lernen, die Geschichte unseres Projekts zu bewahren.

Von jetzt an gehen wir davon aus, dass jede Änderung ein Problem verursachen kann.

Deshalb müssen wir zurückkehren können.

Git erlaubt uns, Versionen festzuhalten.

### Handlungen

1. Initialisiere Git im Projekt.
2. Prüfe, welche Dateien es erkennt.
3. Speichere die erste Version.
4. Ändere das Projekt.
5. Prüfe, was sich geändert hat.
6. Speichere eine neue Version.
7. Betrachte den Unterschied zwischen beiden.

Das Prinzip ist einfach:

```text
Änderung
↓
Überprüfung
↓
Version
↓
neue Änderung
↓
neue Version
```

So kannst du experimentieren, ohne das Gefühl zu haben, dass jede Änderung das Vorherige zerstört.

### Lern-Prompt

```text
Ich arbeite an meinem ersten Projekt und möchte Git von Grund auf lernen.

Ich verwende Termux.

Ich möchte:

1. Git initialisieren;
2. den Stand des Projekts überprüfen;
3. meine erste Version speichern;
4. eine Datei ändern;
5. überprüfen, was sich geändert hat;
6. eine zweite Version speichern.

Gib mir die Befehle einen nach dem anderen.

Erkläre mir, was jeder Befehl bedeutet und was ich nach der Ausführung beobachten sollte.

Ich will keine Befehle auswendig lernen.

Ich möchte verstehen, welches Problem Git löst und warum jeder Schritt nötig ist.
```

### Ergebnis

Jetzt hat dein Projekt ein Gedächtnis.

Du kannst experimentieren und weißt, dass es eine Geschichte der Änderungen gibt.

---

## Schritt 6 — Lade das Projekt auf GitHub hoch

### Ziel

Das Projekt in einem entfernten Repository speichern und lernen, damit zu arbeiten.

Git und GitHub sind nicht dasselbe.

Git hält die Geschichte des Projekts fest.

GitHub ermöglicht es, dieses Repository zu hosten und zu teilen.

Wir können es so darstellen:

```text
dein Gerät
↓
Git
↓
GitHub
```

### Handlungen

1. Erstelle ein Repository auf GitHub.
2. Verbinde dein lokales Projekt mit diesem Repository.
3. Führe den ersten Push aus.
4. Prüfe, ob die Dateien auf GitHub erscheinen.
5. Nimm lokal eine Änderung vor.
6. Speichere die Änderung mit Git.
7. Lade sie erneut hoch.
8. Prüfe, ob GitHub die neue Version anzeigt.

### Lern-Prompt

```text
Ich möchte lernen, GitHub zu nutzen, um mein erstes Projekt zu speichern.

Ich habe ein lokales Projekt in Termux und verwalte es bereits mit Git.

Ich möchte lernen:

1. ein Repository auf GitHub zu erstellen;
2. es mit meinem lokalen Projekt zu verbinden;
3. den ersten Push zu machen;
4. zu überprüfen, ob die Dateien richtig angekommen sind;
5. das Projekt zu ändern;
6. eine neue Version zu erstellen;
7. sie wieder auf GitHub hochzuladen.

Erkläre mir jeden Schritt auf einfache Weise.

Wenn ich das Terminal benutzen muss, gib mir den genauen Befehl.

Setze nicht voraus, dass ich GitHub kenne.

Wenn es einen Unterschied zwischen Git und GitHub gibt, der wichtig ist, um den Ablauf zu verstehen, erkläre ihn kurz.
```

### Ergebnis

Dein Projekt hat jetzt eine entfernte und versionierte Kopie.

Das bedeutet, dass du mit größerer Sicherheit arbeiten kannst.

---

## Schritt 7 — Veröffentliche deine Website mit Render

### Ziel

Das Projekt, das auf unserem Gerät läuft, in eine über das Internet erreichbare Website verwandeln.

Wir verwenden Render als Beispiel. Andere Plattformen wie Vercel funktionieren nach derselben Logik: Sie verbinden sich mit einem GitHub-Repository und veröffentlichen, was es enthält.

Bisher:

```text
Idee
↓
Code
↓
Git
↓
GitHub
```

Jetzt fügen wir hinzu:

```text
GitHub
↓
Render
↓
Internet
```

### Handlungen

1. Erstelle oder öffne ein Konto bei Render.
2. Verbinde GitHub.
3. Wähle das Repository aus.
4. Konfiguriere den nötigen Dienst.
5. Führe die erste Bereitstellung durch.
6. Warte den Build ab.
7. Öffne die von Render angegebene URL.
8. Prüfe, ob deine Website über das Internet funktioniert.

Jetzt gibt es einen grundlegenden Unterschied.

Du hast nicht mehr nur:

„einen Ordner mit Dateien“.

Du hast:

eine Anwendung, die andere Menschen besuchen können.

### Lern-Prompt

```text
Ich möchte meine erste Website mit GitHub und Render veröffentlichen.

Mein Projekt ist derzeit:

· lokal funktionsfähig;
· mit Git gespeichert;
· auf GitHub gehostet.

Ich möchte es mit Render verbinden und eine öffentliche URL erhalten.

Handle als mein Lehrer für das Deployment.

Erkläre mir:

1. was es bedeutet, eine Anwendung zu deployen;
2. welche Beziehung zwischen GitHub und Render besteht;
3. welche Art von Dienst ich für mein Projekt brauche;
4. welche Konfiguration ich verwenden muss;
5. wie ich überprüfe, ob das Deployment funktioniert hat;
6. wie ich die Fehler interpretiere, wenn das Deployment fehlschlägt.

Ich möchte Schritt für Schritt vorgehen.

Gib mir keine Anweisungen, die von Konfigurationen abhängen, die wir noch nicht überprüft haben.
```

### Ergebnis

Deine erste Anwendung ist im Internet verfügbar.

Das ist ein weiterer gedanklicher Sprung:

```text
Code
↓
Server
↓
Internet
↓
Nutzer
```

---

*Weiter in: „Dein erstes Projekt mit künstlicher Intelligenz erstellen (3/4)“.*

</div>
