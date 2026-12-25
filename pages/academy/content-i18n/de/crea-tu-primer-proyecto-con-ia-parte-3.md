---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Dein erstes Projekt mit künstlicher Intelligenz erstellen (3/4)"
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

# Dein erstes Projekt mit künstlicher Intelligenz erstellen — Teil 3 von 4

*Fortsetzung von: „Dein erstes Projekt mit künstlicher Intelligenz erstellen (2/4)“.*

## Schritt 8 — Verbinde deine Anwendung mit einer künstlichen Intelligenz

### Ziel

Jetzt bauen wir künstliche Intelligenz in das Projekt ein.

Bis hierher haben wir KI als Hilfe beim Entwickeln genutzt.

Jetzt wird die KI auch Teil der Anwendung sein, die wir bauen.

Dieser Unterschied ist grundlegend.

```text
KI als Copilot
↓
hilft uns beim Bauen

KI als Komponente
↓
ist Teil dessen, was wir bauen
```

### Handlungen

Je nach gewähltem Projekt können wir:

- ein Projekt in Google Cloud erstellen oder nutzen;
- das verfügbare Guthaben prüfen;
- die nötige Abrechnung einrichten;
- den entsprechenden Dienst aktivieren;
- die Authentifizierung einrichten;
- Zugang zu einer API erhalten;
- eine erste Anfrage stellen;
- eine Antwort erhalten;
- diese Antwort in unserer Anwendung anzeigen.

In diesem Schritt tauchen Begriffe auf wie:

- API;
- Authentifizierung;
- Zugangsdaten;
- Berechtigungen;
- Umgebungsvariablen;
- Kontingente;
- Kosten.

**Ein wichtiger Hinweis zu Schlüsseln.** Ein API-Schlüssel darf niemals in den Code geschrieben werden, der im Browser ausgeführt wird (das HTML, das CSS oder das JavaScript der Website), denn jeder kann ihn sehen, wenn er die Seite untersucht. Die Aufrufe an die API müssen über einen eigenen Server laufen, der den Schlüssel in einer Umgebungsvariablen aufbewahrt. Wenn dein Projekt nur eine statische Website ist, musst du dieses Zwischenstück hinzufügen. Bitte die KI, dir beim Entwurf zu helfen.

Wir müssen sie nicht alle auf einmal lernen.

Wir werden sie nach und nach verstehen, weil wir sie benutzen müssen.

### Lern-Prompt

```text
Ich möchte meine Webanwendung über eine API mit einem Dienst für künstliche Intelligenz verbinden.

Ich lerne gerade Entwicklung und brauche dich als Begleitung Schritt für Schritt.

Mein Projekt ist derzeit:

· lokal entwickelt;
· mit Git versioniert;
· auf GitHub gehostet;
· auf Render deployt.

Ich möchte Google Cloud und die für mein Konto verfügbaren Dienste für künstliche Intelligenz nutzen.

Hilf mir zuerst zu bestimmen:

1. welchen Dienst ich brauche;
2. was ich konfigurieren muss;
3. welche Zugangsdaten oder Berechtigungen ich brauche;
4. welche Informationen privat bleiben müssen;
5. wie ich Umgebungsvariablen verwende;
6. wie ich eine erste Anfrage an die API stelle;
7. wie ich die Antwort empfange;
8. wie ich sie in meiner Anwendung anzeige.

Erfinde keine Konfigurationen.

Sag mir vor jedem Schritt, was wir erreichen wollen und warum.

Wenn wir das Terminal oder eine CLI benutzen müssen, gib mir den genauen Befehl und erkläre mir, was er tut.
```

### Ergebnis

Deine Website beginnt, mit einer künstlichen Intelligenz zu kommunizieren.

Die Anwendung stellt nicht mehr nur Informationen dar.

Jetzt kann sie eine Anfrage verarbeiten und eine Antwort von einem KI-Modell erhalten.

---

## Schritt 9 — Entwickle eine eigene Funktion mit KI als Copilot

### Ziel

Jetzt beginnt der wichtigste Teil der Übung.

Bis hierher sind wir einem relativ festgelegten Weg gefolgt.

Jetzt musst du entscheiden, was deine Anwendung tun soll.

Die KI wird dein Copilot sein.

Du bestimmst die Absicht.

Die künstliche Intelligenz hilft, diese Absicht in technische Entscheidungen und Code zu übersetzen.

### Handlungen

1. Entscheide dich für eine neue Funktion.
2. Erkläre sie in natürlicher Sprache.
3. Bitte die KI, deine Idee in eine Spezifikation umzuwandeln.
4. Bitte sie, die Dateien zu bestimmen, die geändert werden müssen.
5. Bitte um technische Anweisungen.
6. Setze die Änderungen um.
7. Teste die Funktion.
8. Lies die Fehler.
9. Korrigiere.
10. Speichere eine neue Version mit Git.
11. Lade sie auf GitHub hoch.
12. Stelle sie erneut bereit.

Wir können den Prozess so darstellen:

```text
Idee
↓
Spezifikation
↓
Anweisungen
↓
Code
↓
Test
↓
Fehler
↓
Korrektur
↓
Git
↓
GitHub
↓
Render
```

Dieser Zyklus kann sich viele Male wiederholen.

Und genau da beginnt die eigentliche Entwicklung.

### Lern-Prompt

```text
Ich möchte eine neue Funktion für meine Anwendung entwickeln.

Die Funktion, die ich möchte, ist:

[BESCHREIBE HIER DEINE IDEE]

Handle als mein Copilot für die Entwicklung.

Ich will nicht, dass du einfach nur Code schreibst.

Ich möchte, dass du mir hilfst, die Funktion nach diesem Ablauf zu entwickeln:

1. meine Absicht verstehen;
2. sie in eine technische Spezifikation umwandeln;
3. feststellen, welche Dateien geändert werden müssen;
4. erklären, was sich in jeder Datei ändern sollte;
5. eine einfache Implementierung vorschlagen;
6. ausschließlich den nötigen Code schreiben;
7. mir angeben, wie ich ihn teste;
8. mir helfen, die Fehler zu interpretieren;
9. sie korrigieren, falls welche auftreten.

Halte den Code modular, kurz und leicht überprüfbar.

Schreibe keine vollständigen Dateien neu, wenn wir nur einen kleinen Teil ändern müssen.

Füge in den wichtigen Blöcken kurze Kommentare ein.

Füge keine Funktionen hinzu, um die ich dich nicht gebeten habe.

Erkläre mir, bevor du den Code änderst, was wir tun werden, und warte auf meine Bestätigung.
```

### Ergebnis

Jetzt entwickelst du eine eigene Funktion.

Die künstliche Intelligenz ist nicht mehr nur ein Werkzeug, das Fragen beantwortet.

Sie wird zum Copiloten in einem Entwicklungsprozess.

---

## Schritt 10 — Veröffentliche deine erste Anwendung

### Ziel

Den vollständigen Zyklus abschließen.

Wir lernen Werkzeuge nicht mehr isoliert.

Wir verbinden sie miteinander.

### Handlungen

Bevor du die endgültige Version veröffentlichst:

1. teste die Anwendung;
2. prüfe die wichtigsten Funktionen;
3. sieh dir die Fehler an;
4. vergewissere dich, dass keine Zugangsdaten offenliegen;
5. speichere eine stabile Version mit Git;
6. lade die Version auf GitHub hoch;
7. stelle sie erneut auf Render bereit;
8. öffne die öffentliche URL;
9. teste die Anwendung auf einem anderen Gerät;
10. teile das Ergebnis mit einer anderen Person.

Die vollständige Abfolge lautet:

```text
IDEE
↓
TERMUX
↓
DATEIEN
↓
HTML + CSS + JAVASCRIPT
↓
GIT
↓
GITHUB
↓
RENDER
↓
API
↓
GOOGLE CLOUD
↓
KÜNSTLICHE INTELLIGENZ
↓
ANWENDUNG
↓
NUTZER
```

Und hinter all dem steht ein viel wichtigerer Prozess:

```text
Frage
↓
Idee
↓
Handlung
↓
Ergebnis
↓
Fehler
↓
Interpretation
↓
Korrektur
↓
Lernen
↓
neue Handlung
```

---

## Was du gerade gelernt hast

Vielleicht hast du am Anfang gedacht, bei dieser Übung gehe es darum, Folgendes zu lernen:

- Termux;
- Git;
- GitHub;
- Render;
- HTML;
- CSS;
- JavaScript;
- APIs;
- Google Cloud;
- künstliche Intelligenz.

Aber das war nicht das eigentliche Ziel.

Das Ziel war, einen vollständigen Entwicklungsprozess zu erleben.

Jetzt weißt du, dass eine Anwendung mit einer Idee beginnen kann, die in natürlicher Sprache ausgedrückt ist.

Diese Idee kann in eine Spezifikation verwandelt werden.

Aus der Spezifikation kann Code werden.

Der Code kann in Dateien geordnet werden.

Die Dateien können versioniert werden.

Die Versionen können auf GitHub gespeichert werden.

Das Projekt kann auf einem Server bereitgestellt werden.

Der Server kann mit einer API kommunizieren.

Die API kann mit einem Modell künstlicher Intelligenz verbunden werden.

Und dieses ganze System kann am Ende zu einer Anwendung werden, die ein anderer Mensch nutzen kann.

---

*Weiter in: „Dein erstes Projekt mit künstlicher Intelligenz erstellen (4/4)“.*

</div>
