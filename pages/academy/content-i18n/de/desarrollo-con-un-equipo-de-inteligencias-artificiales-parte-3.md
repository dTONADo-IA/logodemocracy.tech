---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Entwicklung mit einem Team künstlicher Intelligenzen (3/4)"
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

# Entwicklung mit einem Team künstlicher Intelligenzen — Teil 3 von 4

*Fortsetzung von: „Entwicklung mit einem Team künstlicher Intelligenzen (2/4)“.*

## Die KI braucht Kontext, aber der Kontext muss geordnet sein

Es geht nicht einfach darum, der KI riesige Mengen an Information zu geben.

Mehr Kontext bedeutet nicht immer besseren Kontext.

Ein Projekt kann Tausende Zeilen Code enthalten.

Alles wahllos zu übergeben, kann die Aufgabe erschweren.

Wir müssen auswählen:

- was sie wissen muss;
- was sie nicht wissen muss;
- welche Datei sie ändern soll;
- welchen Vertrag sie einhalten muss;
- welches Verhalten sich nicht ändern darf.

Deshalb können wir den Kontext als Gestaltungswerkzeug betrachten.

Die Frage lautet nicht:

> „Wie gebe ich ihr alle Informationen?“

Sondern:

> „Welche Information braucht sie mindestens, um eine gute Entscheidung treffen zu können?“

## Das Protokoll der Zusammenarbeit

Wir können all das in ein Verfahren verwandeln.

1. **Das Ziel definieren.** Der Geisteswissenschaftler erklärt, was er erreichen will.
2. **Den Projektleiter befragen.** Die KI analysiert das Problem und schlägt eine Lösung vor.
3. **Den Vertrag festlegen oder aktualisieren.** Es werden die Regeln definiert, die die verschiedenen Teile einhalten müssen.
4. **Den Kontext vorbereiten.** Der KI werden übergeben:
    - Ziel;
    - relevante Architektur;
    - Vertrag;
    - nötige Dateien;
    - Einschränkungen;
    - frühere Entscheidungen.
5. **Technische Anweisungen erstellen.** Der Projektleiter erstellt konkrete Anweisungen für den Entwickler.
6. **Implementieren.** Der Entwickler ändert den Code.
7. **Auditieren.** Eine andere KI überprüft die Implementierung.
8. **Hinlänglichkeit beurteilen.** Eine unabhängige KI bestimmt, ob die gefundenen Beobachtungen sofortiges Handeln erfordern.
9. **Testen.** Das System wird ausgeführt.
10. **Dokumentieren.** Die wichtigen Entscheidungen werden in die Projektdokumente aufgenommen.
11. **Weitermachen.** Das Projekt geht zum nächsten Problem über.

Wir können es so darstellen:

```text
menschliche Absicht
       ↓
Projektleiter
       ↓
Vertrag + Anweisungen
       ↓
Entwickler
       ↓
Code
       ↓
Auditor
       ↓
Beurteiler der Hinlänglichkeit
       ↓
Test
       ↓
Dokumentation
       ↓
neuer Kontext
       ↓
nächster Zyklus
```

## Der Geisteswissenschaftler als Leiter des Systems

Diese Methode verändert die Rolle des Nutzers tiefgreifend.

Der Geisteswissenschaftler wird nicht unbedingt zum Hauptprogrammierer.

Er kann zum Leiter des Bauprozesses werden.

Seine Verantwortung besteht darin, Fragen wie diese wachzuhalten:

- Was versuchen wir zu lösen?
- Warum tun wir das?
- Welchen Teil des Systems ändern wir gerade?
- Welchen Vertrag müssen wir einhalten?
- Was könnte kaputtgehen?
- Woher wissen wir, dass es funktioniert?
- Welches Problem kommt als Nächstes?

Die KI bringt technische Fähigkeiten ein.

Der Mensch bringt ein:

- Zweck;
- Urteilsvermögen;
- Kontext;
- Prioritäten;
- Werte;
- Entscheidungen.

Die Zusammenarbeit funktioniert, wenn diese Fähigkeiten einander ergänzen.

## Überprüfen heißt nicht, allem zu misstrauen

Eine künstliche Intelligenz zu auditieren bedeutet nicht anzunehmen, dass alles, was sie erzeugt, falsch ist.

Es bedeutet anzuerkennen, dass sie sich irren kann.

Eine KI kann:

- eine Anweisung falsch interpretieren;
- eine Funktion erfinden;
- eine API falsch verwenden;
- eine falsche Datei ändern;
- eine Abhängigkeit beschädigen;
- eine Einschränkung vergessen;
- eine Entscheidung voraussetzen, die wir nie getroffen haben.

Deshalb brauchen wir Überprüfung.

Aber wir dürfen auch nicht ins andere Extrem verfallen:

jedes Detail endlos zu überprüfen, bis das Projekt nicht mehr vorankommt.

Das Audit muss dem Ziel untergeordnet sein.

## Das Kriterium der Hinlänglichkeit

Eine während der Entwicklung besonders nützliche Frage ist:

> „Was müssen wir nachweisen, bevor wir weitermachen?“

Nehmen wir an, wir bauen gerade eine Funktion.

Wir können festlegen:

Kriterien zum Weitermachen:

- ✓ die Funktion erfüllt das Ziel;
- ✓ sie beschädigt keine bestehenden Funktionen;
- ✓ sie hält den Vertrag ein;
- ✓ sie besteht die Tests;
- ✓ sie führt kein offensichtliches Sicherheitsproblem ein.

Wenn diese Bedingungen erfüllt sind, können wir weitermachen.

Eine weitere Verbesserung wird sich immer finden lassen.

Aber verbessern ist nicht dasselbe wie korrigieren müssen.

Entwicklung verlangt, beide Fälle unterscheiden zu lernen.

## Verschiedene Intelligenzen, verschiedene Perspektiven

Einer der Vorteile mehrerer KIs besteht darin, dass wir sie bitten können, dasselbe Problem aus verschiedenen Perspektiven zu betrachten.

Zum Beispiel:

- **Architektur-KI:** „Passt diese Lösung zur Architektur?“
- **Entwicklungs-KI:** „Wie implementieren wir diese Lösung?“
- **Audit-KI:** „Welche Probleme hat diese Implementierung?“
- **Sicherheits-KI:** „Welche Schwachstellen könnte sie einführen?“
- **KI für Nutzererfahrung:** „Auf welche Probleme könnte der Nutzer stoßen?“
- **Hinlänglichkeits-KI:** „Hindert uns eines dieser Probleme am Weitermachen?“

Wir müssen nicht immer alle einsetzen.

Wichtig ist, das Prinzip zu verstehen:

Ein und dieselbe Lösung kann nach verschiedenen Kriterien bewertet werden.

## Künstliche Intelligenz als Team

Das erlaubt es, sich eine neue Form der Entwicklung vorzustellen.

Statt:

Mensch → KI → Code

können wir Folgendes aufbauen:

```text
              ┌── Architektur-KI
              │
Mensch → Ziel ├── Entwicklungs-KI
              │
              ├── Audit-KI
              │
              └── Bewertungs-KI
```

Der Geisteswissenschaftler koordiniert.

Die künstlichen Intelligenzen erfüllen verschiedene Funktionen.

Die Verträge wahren die Kohärenz.

Die Dokumente bewahren das Gedächtnis.

Die Tests erlauben es, das Ergebnis zu überprüfen.

Die Kombination ergibt ein Arbeitssystem.

## Der gefährlichste Fehler: vergessen, wie man hierhergekommen ist

Wenn wir iterativ mit KI arbeiten, kann ein seltsames Phänomen auftreten.

Die KI ändert etwas.

Dann ändert eine andere KI etwas anderes.

Dann bitten wir um eine neue Funktion.

Dann taucht ein Fehler auf.

Und niemand erinnert sich genau, warum ein bestimmter Teil des Systems so funktioniert.

Deshalb ist es wichtig, die relevanten Entscheidungen festzuhalten.

Ein Entscheidungsdokument kann festhalten:

```text
Entscheidung #07

Datum:
2026-03-12

Problem:
Die Anwendung musste wissen, welches Dokument sie an den Assistenten senden soll.

Entscheidung:
Standardmäßig das Dokument verwenden, das der Nutzer geöffnet hat.

Grund:
Vermeiden, dass der Nutzer es noch einmal auswählen muss.

Nicht ändern:
Die manuelle Auswahl, die für andere Abläufe erhalten bleibt.
```

Das mag bürokratisch erscheinen.

Aber wenn das Projekt wächst, wird es zum Gedächtnis.

## Dokumentation als Brücke zwischen Intelligenzen

Wenn eine neue KI in das Projekt kommt, müssen wir ihr nicht improvisiert die ganze Geschichte erzählen.

Wir können ihr geben:

1. arquitectura.md
2. contrato.md
3. decisiones.md
4. relevantes Modul
5. aktuelle Aufgabe

Die Dokumentation wird dann zu einer Brücke zwischen verschiedenen Agenten.

Eine künstliche Intelligenz kann eine Aufgabe beenden.

Eine andere kann sie fortsetzen.

Das Projekt behält seine Kontinuität, auch wenn der Agent wechselt.

Das ist besonders wichtig, wenn wir mit kostenlosen Diensten oder mit Sitzungen arbeiten, deren Kontext begrenzt ist.

*Weiter in: „Entwicklung mit einem Team künstlicher Intelligenzen (4/4)“.*

</div>
