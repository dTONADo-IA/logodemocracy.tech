---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Entwicklungswerkzeuge (2/3)"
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

# Entwicklungswerkzeuge — Teil 2 von 3

*Fortsetzung von: „Entwicklungswerkzeuge (1/3)“.*

## Die Cloud ist keine Zauberei

Wenn wir Ausdrücke hören wie:

> „Das ist in der Cloud.“

scheint es, als wären unsere Dateien einfach an irgendeinen abstrakten Ort verschwunden.

Aber nein.

Die Cloud ist nach wie vor Computerinfrastruktur.

Es sind Computer. Server. Netzwerke. Speichersysteme. Dienste.

Der grundlegende Unterschied ist, dass es nicht unbedingt Computer sind, die wir physisch besitzen.

Das zu verstehen hilft, einen Teil des Geheimnisses aufzulösen, das die moderne Entwicklung umgibt.

## Render: aus Code eine zugängliche Anwendung machen

Wir können ein Projekt haben, das auf unserem Gerät läuft.

Aber das heißt nicht, dass eine andere Person über das Internet darauf zugreifen kann.

Dafür müssen wir es bereitstellen.

Plattformen wie Render oder Vercel erlauben es, unser Projekt mit einer Infrastruktur zu verbinden, die unsere Anwendung ausführen und über das Internet zugänglich machen kann.

Wir können uns den Prozess so vorstellen:

```text
Code
  ↓
GitHub
  ↓
Render
  ↓
Server
  ↓
Internet
  ↓
Nutzer
```

Das ist ein wichtiger gedanklicher Sprung.

Unser Code existiert nicht mehr nur auf unserem Gerät.

Er beginnt, als Dienst zu existieren, den andere Personen nutzen können.

## Der Server

Ein Server ist keine völlig andere Art von Computer.

Er ist im Grunde ein Computer, der bereitsteht, um Anfragen zu bearbeiten.

Wenn jemand eine Webseite besucht, stellt das Gerät dieser Person eine Anfrage.

Ein Server empfängt diese Anfrage.

Er verarbeitet etwas.

Und er gibt eine Antwort zurück.

Wir können es so vereinfachen:

```text
Nutzer
   ↓
Anfrage
   ↓
Server
   ↓
Verarbeitung
   ↓
Antwort
   ↓
Nutzer
```

Diesen Zyklus zu verstehen ist eines der ersten großen Tore zur Webentwicklung.

## CLI: mit den Diensten sprechen

CLI bedeutet Command Line Interface, also Befehlszeilenschnittstelle.

Viele technische Plattformen stellen CLI-Werkzeuge bereit.

### Die CLI als vermittelnde Sprache

Eine der wichtigsten Folgen von Befehlszeilenschnittstellen ist, dass sie die Abhängigkeit von komplexen grafischen Oberflächen verringern können.

Eine Plattform wie Google Cloud kann Hunderte Optionen, Menüs und Konfigurationen enthalten. Eine Datenbank kann eine eigene Oberfläche haben. Ein Dienst kann verlangen, dass man eine ganze Plattform erlernt, bevor man ihn nutzen kann.

Die CLI erlaubt eine andere Strategie.

Wir können eine künstliche Intelligenz fragen:

> „Ich möchte X tun. Ich nutze diesen Dienst. Welchen Befehl muss ich ausführen?“

Die KI kann uns helfen, unsere Absicht in eine ausführbare Anweisung zu verwandeln.

Auf diese Weise muss die Person nicht damit beginnen, die gesamte Oberfläche der Plattform zu erlernen. Sie kann bei dem Problem beginnen, das sie lösen möchte.

Die KI wirkt dann als Übersetzungsschicht zwischen der menschlichen Sprache und der Arbeitssprache der digitalen Werkzeuge.

Der Prozess kann sich wiederholen:

```text
Absicht → KI → Befehl → Ausführung → Ergebnis → Interpretation → nächster Befehl
```

So lässt sich lernen, während man baut.

So lassen sich vom Terminal aus Dinge tun, die wir auch über eine grafische Oberfläche tun könnten.

Zum Beispiel:

`gcloud ...`

erlaubt es, über Befehle mit Google Cloud zu interagieren.

Das lässt sich nutzen, um:

- Projekte zu konfigurieren;
- Konten zu authentifizieren;
- Dienste zu verwalten;
- Ressourcen abzufragen;
- Anwendungen bereitzustellen;
- mit APIs zu arbeiten;
- bestimmte Dienste künstlicher Intelligenz zu konfigurieren.

Der Vorteil ist, dass wir zu verstehen beginnen, dass viele der Handlungen, die innerhalb einer Webplattform „magisch“ wirken, einfach Anweisungen sind, die wir ausdrücklich ausführen können.

## Google Cloud und die Zugangsdaten

Wenn wir über Cloud-Dienste mit künstlicher Intelligenz arbeiten, taucht ein weiterer grundlegender Begriff auf:

die Zugangsdaten.

Ein Dienst muss wissen, wer eine bestimmte Operation ausführt und welche Berechtigungen diese Person hat.

Deshalb können uns begegnen:

- Projekte;
- Konten;
- Authentifizierung;
- Berechtigungen;
- Schlüssel;
- APIs;
- Kontingente;
- Abrechnung.

Um bestimmte Dienste von Google Cloud zu nutzen, müssen wir zum Beispiel unter Umständen ein Projekt konfigurieren und die entsprechenden APIs aktivieren.

Über das Terminal lassen sich viele dieser Operationen mit CLI-Werkzeugen ausführen.

Das kann anfangs kompliziert erscheinen.

Aber dahinter steht eine einfache Idee:

Ein Dienst muss wissen, wer du bist, was du nutzen möchtest und ob du dazu berechtigt bist.

## Guthaben und Kosten

Die Arbeit mit Diensten künstlicher Intelligenz bringt auch eine Dimension mit sich, die ein Geisteswissenschaftler verstehen muss:

Infrastruktur kostet Geld.

Eine Anwendung kann nutzen:

- Rechenleistung;
- Speicher;
- Datenverkehr;
- Modelle künstlicher Intelligenz;
- Datenbanken;
- Server.

Deshalb ist es wichtig zu unterscheiden zwischen:

Zugang zu einem Werkzeug zu haben und es unbegrenzt kostenlos nutzen zu können.

Werbeguthaben, kostenlose Kontingente und Gratistarife können zum Lernen und Experimentieren sehr nützlich sein.

Aber sie sind Teil eines Wirtschaftssystems.

Auch das zu verstehen ist digitale Bildung.

## Umgebungsvariablen

Wenn eine Anwendung ein Passwort, einen API-Schlüssel oder andere Zugangsdaten braucht, sollten wir diese nicht direkt in den Code schreiben.

Wir können Umgebungsvariablen verwenden.

Zum Beispiel:

`API_KEY=...`

Die Grundidee ist zu trennen:

den Code von den Geheimnissen, die zu seiner Ausführung nötig sind.

Das führt eine wesentliche Sicherheitspraxis ein.

Wir dürfen niemals versehentlich private Zugangsdaten in einem öffentlichen Repository veröffentlichen.

Wenn Zugangsdaten doch einmal versehentlich veröffentlicht werden, genügt es nicht, die Datei zu löschen: Git bewahrt die Geschichte, und der Schlüssel ist weiterhin da. Man muss ihn bei dem Dienst, der ihn ausgestellt hat, **widerrufen** und einen neuen erstellen. Je früher das geschieht, desto geringer ist das Risiko.

## Der Browser als Labor

Auch der Browser ist nicht nur ein Werkzeug, um Inhalte zu konsumieren.

Er kann zu einem Labor werden.

Wir können die Entwicklerwerkzeuge öffnen und beobachten:

- HTML;
- CSS;
- JavaScript;
- Netzwerkanfragen;
- Antworten;
- Fehler;
- Speicher;
- Konsole.

So lässt sich beobachten, was hinter einer Webseite geschieht.

Eine Seite ist dann keine völlig geschlossene Oberfläche mehr.

Wir beginnen, ihre Bestandteile zu beobachten.

## Fehler sind Information

Eine der wichtigsten psychologischen Veränderungen, wenn man mit dem Entwickeln anfängt, besteht darin, unser Verhältnis zu Fehlern zu ändern.

Ein Fehler bedeutet nicht unbedingt:

> „Ich kann das nicht.“

Er kann bedeuten:

> „Das System hat mir gerade Informationen darüber gegeben, was ich getan habe.“

Eine Meldung wie `SyntaxError` sagt uns, dass ein Syntaxproblem vorliegt.

Ein Fehler `404` zeigt an, dass eine Ressource nicht gefunden wurde.

Ein Fehler `500` zeigt an, dass auf dem Server ein Problem aufgetreten ist.

Fehler sind Signale.

Sie lesen zu lernen ist eine grundlegende Fähigkeit.

*Weiter in: „Entwicklungswerkzeuge (3/3)“.*

</div>
