---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Sviluppo con un team di intelligenze artificiali (1/4)"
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

# Sviluppo con un team di intelligenze artificiali

## Domanda centrale

Come possiamo utilizzare più intelligenze artificiali per sviluppare software quando noi stessi non possediamo tutte le conoscenze tecniche necessarie?

## Idea centrale

Una delle maggiori possibilità che l'intelligenza artificiale offre a un umanista non consiste semplicemente nel chiederle di scrivere codice.

Consiste nel poter costruire un **sistema di collaborazione tra diverse intelligenze artificiali**, assegnando loro funzioni, responsabilità e criteri distinti.

Un'intelligenza artificiale può agire come:

- capo progetto;
- architetto;
- sviluppatore;
- auditor;
- revisore;
- specialista;
- tester;
- documentatore.

L'umanista può allora occupare una posizione diversa.

Non ha bisogno di saper svolgere personalmente ognuno dei compiti.

Ha bisogno di imparare a:

- definire che cosa vuole costruire;
- dividere il problema;
- assegnare responsabilità;
- stabilire accordi;
- fornire contesto;
- rivedere i risultati;
- individuare errori;
- decidere quando andare avanti;
- decidere quando fermarsi.

L'intelligenza artificiale può compensare una parte del deficit tecnico dell'utente.

Ma perché questa compensazione funzioni, dobbiamo costruire una **struttura di collaborazione**.

L'idea fondamentale si può riassumere così:

> Non hai bisogno che una sola intelligenza artificiale sappia fare tutto. Hai bisogno di imparare a organizzare intelligenze artificiali diverse attorno a un problema.

## Il problema dell'umanista di fronte allo sviluppo

Una persona che viene dalle discipline umanistiche può avere un'idea perfettamente chiara di ciò che vuole costruire.

Può comprendere:

- il problema;
- gli utenti;
- gli obiettivi;
- l'esperienza che vuole produrre;
- le domande a cui deve rispondere;
- le conseguenze che vuole generare.

Ma può non conoscere:

- l'architettura necessaria;
- i linguaggi di programmazione;
- le API;
- i database;
- i protocolli;
- i server;
- i sistemi di autenticazione;
- gli strumenti di distribuzione.

Tradizionalmente, questa differenza obbligava a ricorrere a uno specialista.

L'intelligenza artificiale modifica parzialmente questa situazione.

Ora possiamo dire:

> «Ho questa idea e ho bisogno di trasformarla in un sistema funzionante. Aiutami a scoprire di quali conoscenze tecniche ho bisogno.»

L'IA può trasformare un'intenzione umana in una serie di problemi tecnici.

E poi può aiutarci a risolverli.

Questo non elimina la necessità di imparare.

Cambia ciò che abbiamo bisogno di imparare.

## Il capo progetto e lo sviluppatore

Una delle metodologie più utili consiste nel separare le funzioni.

Possiamo chiedere a un'intelligenza artificiale di assumere il ruolo di **capo progetto**.

A un'altra possiamo assegnare il ruolo di **sviluppatore**.

Il processo può funzionare così:

```text
Umanista
    ↓
Definisce l'obiettivo
    ↓
IA — Capo progetto
    ↓
Progetta la soluzione
    ↓
Produce istruzioni tecniche
    ↓
IA — Sviluppatore
    ↓
Implementa il codice
    ↓
IA — Capo progetto
    ↓
Rivede l'implementazione
```

Questo risolve un problema importante.

L'umanista può non saper scrivere direttamente:

> "Modifica questo endpoint, cambia questo middleware e aggiungi questa validazione..."

Ma può invece spiegare:

> «Voglio che, quando l'utente preme questo pulsante, il documento che sta guardando venga inviato automaticamente al tutor.»

Il capo progetto può trasformare questa intenzione in istruzioni tecniche.

Poi lo sviluppatore può implementare queste istruzioni.

L'utente non ha bisogno di conoscere in anticipo tutti i dettagli tecnici.

Deve essere capace di descrivere con chiarezza il risultato che vuole ottenere e di valutare se il risultato lo raggiunge effettivamente.

## La separazione dei ruoli

La separazione dei ruoli ha un vantaggio fondamentale.

Riduce il rischio che una stessa intelligenza artificiale:

- progetti una soluzione;
- scriva il codice;
- valuti il proprio codice;
- dichiari che tutto è corretto.

Un'IA che rivede la propria soluzione può tendere a considerarla ragionevole: è stato osservato che i modelli linguistici possono preferire i testi che essi stessi generano rispetto a quelli scritti da altri (Panickssery, Bowman e Feng, 2024).

Separare le funzioni permette di introdurre una certa distanza critica.

Questa distanza ha un limite. Se il capo progetto, lo sviluppatore e l'auditor sono lo stesso modello con istruzioni diverse, condividono i loro bias e i loro punti ciechi, e separare i ruoli non equivale ad avere prospettive indipendenti. Conviene variare il modello o il contesto che riceve ogni ruolo e, soprattutto, confrontare con prove che si eseguano nel mondo reale. Questo principio è sviluppato in «L'algoritmo del postino».

Per esempio:

### IA 1 — Capo progetto

La sua responsabilità è:

- comprendere l'obiettivo;
- analizzare il problema;
- definire l'architettura;
- stabilire quali file devono essere modificati;
- produrre istruzioni tecniche;
- rivedere il risultato.

### IA 2 — Sviluppatore

La sua responsabilità è:

- interpretare le istruzioni;
- modificare i file;
- produrre codice;
- spiegare le modifiche effettuate;
- segnalare possibili problemi.

### IA 3 — Auditor

La sua responsabilità è diversa.

Non deve cercare di costruire la soluzione.

Deve chiedere:

- le istruzioni sono state interpretate correttamente?
- il codice raggiunge l'obiettivo?
- ci sono errori?
- si è rotta qualche funzionalità esistente?
- sono stati rispettati i contratti?
- è stata introdotta complessità non necessaria?
- il risultato è abbastanza buono per continuare?

## Non tutte le IA devono cercare la perfezione

Qui compare una questione particolarmente importante.

Un'intelligenza artificiale può essere estremamente esigente quando rivede il codice.

Può trovare:

- piccole incoerenze;
- miglioramenti possibili;
- refactoring;
- alternative architetturali;
- problemi ipotetici;
- casi estremi.

Tutte queste osservazioni possono essere tecnicamente interessanti.

Ma questo non significa che siano tutte importanti.

Esiste una differenza tra:

> «Il codice potrebbe essere migliorato.»

e:

> «Il codice non svolge la sua funzione.»

In un progetto reale, cercare continuamente la soluzione perfetta può impedire di andare avanti.

Per questo può essere utile aggiungere una terza intelligenza artificiale la cui funzione sia proprio valutare il criterio di sufficienza.

Possiamo chiederle:

> «Questo problema impedisce di continuare o è semplicemente un miglioramento possibile?»

In questo modo abbiamo tre prospettive:

```text
Capo progetto
      ↓
che cosa dobbiamo costruire?

Sviluppatore
      ↓
come possiamo implementarlo?

Auditor
      ↓
funziona e soddisfa ciò che è necessario?

Valutatore di sufficienza
      ↓
dobbiamo correggerlo adesso o possiamo continuare?
```

La domanda non è sempre:

> «È perfetto?»

Può essere:

> «È abbastanza buono per il passo successivo?»

*Continua in: «Sviluppo con un team di intelligenze artificiali (2/4)».*

</div>
