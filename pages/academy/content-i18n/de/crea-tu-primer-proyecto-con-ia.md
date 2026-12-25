---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Dein erstes Projekt mit künstlicher Intelligenz erstellen (1/4)"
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

# Dein erstes Projekt mit künstlicher Intelligenz erstellen

### Zentrale Idee

Du musst nicht zuerst alles lernen, was man zum Entwickeln von Software braucht.

Du kannst mit einer Idee beginnen und Schritt für Schritt die Werkzeuge lernen, die du brauchst, um daraus etwas zu machen, das funktioniert.

Diese Übung schlägt genau das vor:

> **Eine Website mit künstlicher Intelligenz als Copilot bauen und veröffentlichen.**

Dabei lernst du, ein Terminal zu benutzen, Dateien zu erstellen, Code zu schreiben, Git zu verwenden, Versionen auf GitHub zu speichern, eine Anwendung auf Render bereitzustellen, sie mit einer API für künstliche Intelligenz zu verbinden und Dienste von Google Cloud zu nutzen.

Aber diese Werkzeuge werden nicht das Hauptziel sein.

Das Ziel wird sein, **etwas zu bauen**.

Die Technologie taucht unterwegs auf, weil du sie brauchst, um voranzukommen.

---

## Die Herausforderung

Stell dir vor, du hast eine Idee für ein digitales Werkzeug.

Es kann etwas ganz Einfaches sein:

- ein Bildungswerkzeug;
- ein Taschenrechner;
- ein kleines Spiel;
- ein Formular;
- ein Werkzeug zum Lernen;
- ein Textgenerator;
- eine Anwendung, die ein Alltagsproblem löst;
- ein Werkzeug zum Ordnen von Informationen;
- eine Oberfläche, um mit einer künstlichen Intelligenz zu sprechen.

Welche Idee es ist, spielt keine große Rolle.

Wichtig ist, dass sie eine Eigenschaft hat:

> **Sie muss sich Schritt für Schritt in eine Anwendung verwandeln lassen, die funktioniert.**

Wir beginnen nicht damit, Programmieren zu lernen.

Wir beginnen damit, uns zu fragen:

> **Was will ich bauen?**

Und dann lernen wir nach und nach, was wir brauchen, um es zu bauen.

---

## Eine Gelegenheit zum Experimentieren

Technologie zu entwickeln kann Kosten verursachen.

Wir brauchen Server, Speicherplatz, Rechenleistung, APIs und, wenn wir künstliche Intelligenz nutzen, Zugang zu Modellen, die Recheninfrastruktur erfordern.

Google Cloud verfügt über Programme mit Werbeguthaben für neue Nutzer und berechtigte Projekte. Verfügt ein Konto über Guthaben, kann man damit bestimmte Infrastruktur- und KI-Dienste ausprobieren, ohne sofort die gesamten Nutzungskosten tragen zu müssen.

Die Bedingungen dieser Aktionen können sich ändern und hängen vom Konto und vom jeweils geltenden Programm ab.

Prüfe deshalb vor dem Start die aktuellen Bedingungen deines Kontos.

Die Idee dieser Übung ist, diese Gelegenheit zu nutzen, um etwas Konkretes zu tun:

> **reale Infrastruktur nutzen, um mithilfe künstlicher Intelligenz deine erste Anwendung zu entwickeln und zu veröffentlichen.**

Es geht nicht nur darum, eine KI auszuprobieren.

Es geht darum zu entdecken, dass du kommen kannst von:

**einer Idee**

zu

**einem Projekt**

und schließlich zu

**einer Anwendung, die über das Internet erreichbar ist.**

---

## Wie wir arbeiten werden

Während der ganzen Übung nutzen wir künstliche Intelligenz als Copilot.

Das heißt, wir erwarten nicht, dass jemand alle Werkzeuge schon vorher kennt.

Wenn etwas auftaucht, das wir nicht verstehen, können wir fragen.

Wenn ein Fehler auftaucht, können wir ihn untersuchen.

Wenn wir einen Befehl brauchen, können wir danach fragen.

Wenn wir eine Datei verstehen müssen, können wir um eine Erklärung bitten.

Wenn wir eine Funktion implementieren müssen, können wir um Hilfe bitten.

Aber es gibt eine grundlegende Regel:

> **Künstliche Intelligenz kann uns beim Bauen helfen. Wir bleiben dafür verantwortlich zu verstehen, was wir bauen.**

Deshalb arbeiten wir schrittweise.

Jeder Schritt hat:

1. ein Ziel;
2. konkrete Handlungen;
3. ein beobachtbares Ergebnis;
4. einen Prompt für die Arbeit mit künstlicher Intelligenz.

---

## Schritt 1 — Entscheide, was du bauen willst

### Ziel

Eine allgemeine Idee in eine erste Beschreibung einer Anwendung verwandeln.

Wir müssen noch nicht wissen, wie man sie programmiert.

Wir müssen wissen, was sie tun soll.

### Handlungen

1. Wähle ein einfaches Problem, das du lösen willst.
2. Stell dir eine Anwendung vor, die dabei helfen könnte.
3. Beschreibe, was sie können sollte.
4. Entscheide, wer diese Anwendung nutzen würde.
5. Schreib eine kurze Beschreibung deiner Idee.

Zum Beispiel:

> Ich möchte eine Seite erstellen, auf der ein Schüler einen Begriff eingeben kann und eine einfache Erklärung mit Beispielen erhält.

Wir wissen noch nicht, wie das geht.

Das macht nichts.

Wir haben etwas viel Wichtigeres:

**eine Absicht.**

### Lern-Prompt

```text
Ich möchte mein erstes Technologieprojekt mit künstlicher Intelligenz als Copilot entwickeln.

Meine Idee ist:

[SCHREIBE HIER DEINE IDEE]

Handle als Projektleiter und hilf mir, diese Idee in eine sehr einfache erste Spezifikation umzuwandeln.

Schreibe noch keinen Code.

Hilf mir herauszufinden:

1. welches Problem ich lösen will;
2. wer die Anwendung nutzen würde;
3. was sie können sollte;
4. welche Mindestfunktion es erlauben würde, das Projekt als funktionierend zu betrachten;
5. was wir später hinzufügen könnten.

Ich lerne gerade technische Entwicklung und bin kein professioneller Programmierer.

Erkläre mir die technischen Begriffe, wenn sie auftauchen, und setze kein Wissen voraus, das ich noch nicht habe.
```

### Ergebnis

Am Ende dieses Schritts solltest du eine klare Beschreibung deines Projekts haben.

Du hast noch nichts programmiert.

Aber du hast schon begonnen zu entwickeln.

---

## Schritt 2 — Öffne deinen Entwicklungsraum mit Termux

### Ziel

Lernen, über ein Terminal direkt mit dem System zu interagieren.

Du musst nicht viele Befehle auswendig lernen.

Du musst anfangen zu verstehen, was du tust.

### Handlungen

Öffne Termux und lerne einige grundlegende Operationen. Falls du es noch nicht hast, solltest du es über F-Droid oder GitHub installieren, die vom Projekt selbst empfohlenen Quellen; die Version von Google Play hat Einschränkungen und lässt sich nicht mit der von F-Droid mischen.

Die Operationen sind:

- prüfen, wo du bist;
- Dateien auflisten;
- einen Ordner erstellen;
- in einen Ordner wechseln;
- zum vorherigen Ordner zurückkehren;
- Dateien erstellen;
- Informationen abfragen.

Zum Beispiel:

```text
pwd
```

zeigt uns, wo wir sind.

```text
ls
```

zeigt uns, was es am aktuellen Ort gibt.

```text
mkdir mi-proyecto
```

erstellt einen Ordner.

```text
cd mi-proyecto
```

wechselt in ihn hinein.

Das Terminal ist kein geheimnisvoller Bildschirm mehr.

Es beginnt, unser Arbeitsraum zu werden.

### Lern-Prompt

```text
Ich möchte lernen, Termux als Entwicklungsumgebung zu nutzen.

Handle als mein Lehrer für das Terminal.

Ich fange bei null an und möchte durch Ausprobieren lernen.

Ich muss einen Ordner für mein erstes Projekt anlegen und lernen:

1. herauszufinden, wo ich bin;
2. Dateien aufzulisten;
3. einen Ordner anzulegen;
4. in einen Ordner zu wechseln;
5. einen Ordner zu verlassen;
6. Dateien anzulegen;
7. grundlegende Informationen abzufragen.

Gib mir die Befehle einen nach dem anderen.

Erkläre mir nach jedem Befehl kurz:

· was er tut;
· was erscheinen sollte;
· was das Ergebnis bedeutet.

Gib mir nicht alle Befehle auf einmal. Ich möchte Schritt für Schritt vorgehen und jedes Ergebnis überprüfen, bevor ich weitermache.
```

### Ergebnis

Jetzt hast du einen Ordner, der dein Projekt physisch repräsentiert.

Die Idee beginnt, konkret zu existieren.

---

*Weiter in: „Dein erstes Projekt mit künstlicher Intelligenz erstellen (2/4)“.*

</div>
