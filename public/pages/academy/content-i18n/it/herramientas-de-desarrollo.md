---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Strumenti di sviluppo (1/3)"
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

# Strumenti di sviluppo

## Domanda centrale

Quali strumenti deve comprendere un umanista per passare dall'utilizzare la tecnologia al costruire con essa?

## Idea centrale

Sviluppare software non consiste soltanto nell'imparare a programmare.

Prima di scrivere codice dobbiamo imparare a lavorare con gli strumenti che permettono di creare, modificare, provare, organizzare e pubblicare quel codice.

- Un terminale.
- Un editor di testo.
- Un repository.
- Un sistema di controllo di versione.
- Un server.
- Una piattaforma di distribuzione.
- Un browser.
- Un account nel cloud.
- Un'interfaccia a riga di comando.

All'inizio, questi strumenti possono sembrare scollegati tra loro.

Ma formano un sistema.

Comprendere questo sistema permette a una persona che non proviene dall'ingegneria di cominciare a costruire tecnologia in modo progressivo.

La domanda non è:

> «So programmare?»

La domanda iniziale è:

> «So lavorare con gli strumenti che permettono a un'idea di trasformarsi in qualcosa che funziona?»

## Il computer come strumento di lavoro

Quando utilizziamo un computer di solito pensiamo alle applicazioni che vediamo.

- Un browser.
- Un programma di videoscrittura.
- Un'applicazione di messaggistica.
- Una piattaforma di video.

Ma sotto quelle interfacce esiste un altro strato.

- File.
- Cartelle.
- Processi.
- Programmi.
- Server.
- Reti.
- Sistemi operativi.
- Configurazioni.

Per molto tempo, questi strati sono rimasti nascosti all'utente.

Questo ha reso più semplice utilizzare i computer.

Ma ha prodotto anche una conseguenza:

molte persone hanno imparato a usare la tecnologia senza imparare come funziona la tecnologia che stavano utilizzando.

L'alfabetizzazione digitale per umanisti cerca di attraversare in parte quello strato.

Non per trasformare tutte le persone in ingegneri.

Ma per dare loro una comprensione sufficiente per poter costruire.

## Il terminale

Uno dei primi strumenti che può risultare strano è il terminale.

Invece di fare clic su icone, scriviamo istruzioni.

Per esempio:

`pwd`

possiamo chiedere al computer di dirci dove siamo.

Con:

`ls`

possiamo osservare quali file esistono in quel luogo.

Con:

`cd proyecto`

possiamo entrare in una cartella.

Il terminale sembra meno amichevole di un'interfaccia grafica.

Ma ha una caratteristica potente:

permette di conversare direttamente con il sistema mediante istruzioni precise.

### Il terminale non è programmazione

È importante distinguere le due cose.

Utilizzare un terminale non significa necessariamente programmare.

Possiamo utilizzare comandi per:

- spostarci tra le cartelle;
- creare file;
- copiarli;
- eliminarli;
- installare strumenti;
- eseguire programmi;
- consultare informazioni;
- avviare server;
- collegarci a servizi esterni.

Il terminale è, in un certo senso, un'interfaccia di controllo.

Imparare a utilizzarlo permette di capire che il computer non è soltanto una collezione di finestre.

È un sistema che può ricevere istruzioni.

## Termux: portare il terminale sul telefono

Su Android esiste uno strumento particolarmente interessante per questo apprendimento:

Termux.

Termux permette di utilizzare un ambiente di terminale direttamente da un dispositivo Android.

Una precauzione pratica: conviene installarlo da F-Droid o da GitHub, che sono le fonti raccomandate dal progetto stesso. La versione di Google Play ha delle limitazioni, e non può essere mescolata con quella di F-Droid perché sono firmate con chiavi diverse.

Questo ha una conseguenza pedagogica importante.

Lo sviluppo smette di essere necessariamente associato a un computer tradizionale.

Possiamo cominciare a sperimentare con:

- file;
- comandi;
- programmi;
- server;
- Git;
- codice;
- automazioni.

Anche da un telefono o da un tablet.

L'obiettivo non è trasformare il dispositivo mobile in una postazione professionale di ingegneria.

L'obiettivo è comprendere qualcosa di più fondamentale:

possiamo interagire direttamente con il sistema che esegue i nostri strumenti.

## I file sono il materiale di costruzione

Prima di pensare a grandi programmi, dobbiamo comprendere qualcosa di molto più semplice:

un progetto è composto da file.

Un file può contenere:

- testo;
- codice;
- configurazione;
- dati;
- istruzioni;
- documentazione.

Una cartella permette di organizzare quei file.

Per esempio:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
└── README.md
```

Questo può sembrare banale.

Ma comprendere questa struttura è fondamentale.

Un progetto software non compare magicamente dentro un'applicazione.

È composto da pezzi che possiamo osservare, modificare e riorganizzare.

## L'editor di codice

Abbiamo bisogno anche di uno strumento per lavorare con quei file.

- Può essere un editor grafico.
- Può essere un editor dentro il terminale.
- Può essere un'applicazione mobile.

L'importante non è cominciare utilizzando lo strumento più sofisticato.

L'importante è poter fare qualcosa di molto più elementare:

aprire un file, comprenderlo, modificarlo e salvarlo.

Quando una persona comincia a farlo, avviene un cambiamento importante.

Il software smette di essere qualcosa che si limita a consumare.

Comincia a diventare qualcosa che può modificare.

## Git: ricordare le modifiche

Man mano che i nostri progetti crescono compare un problema.

Che cosa succede se modifichiamo qualcosa e poi smette di funzionare?

Che cosa succedeva prima?

Quale file abbiamo cambiato?

Quale parte abbiamo eliminato?

Come torniamo indietro?

Qui entra in scena Git.

Git permette di registrare la storia di un progetto.

Possiamo immaginarlo come una memoria dello sviluppo.

Invece di avere soltanto:

`proyecto-final/`

possiamo avere una storia di come siamo arrivati fin lì.

Questo permette di sperimentare con maggiore sicurezza.

Possiamo cambiare. Provare. Sbagliare. Tornare indietro. Tentare di nuovo.

Git trasforma lo sviluppo in un processo molto più reversibile.

## GitHub: salvare e condividere il progetto

Git e GitHub non sono esattamente la stessa cosa.

Git è uno strumento di controllo di versione.

GitHub è una piattaforma che permette di ospitare repository Git e di collaborare attorno a essi.

Un progetto può trovarsi sul nostro dispositivo e anche in un repository remoto.

Per esempio:

```text
dispositivo
     ↓
    Git
     ↓
  GitHub
```

Questo permette di disporre di una copia remota del progetto e facilita il lavoro con altre persone o con dispositivi diversi.

Cambia anche il nostro rapporto con il codice.

Il progetto smette di essere semplicemente una cartella persa nel nostro computer.

Può diventare un oggetto identificabile, versionato e condivisibile.

*Continua in: «Strumenti di sviluppo (2/3)».*

</div>
