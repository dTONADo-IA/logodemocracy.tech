---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Creare con l'IA: dal testo al progetto (1/4)"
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

# Creare con l'IA: dal testo al progetto

## Domanda centrale

Come possiamo trasformare un'idea espressa in linguaggio umano in un progetto tecnologico reale utilizzando l'intelligenza artificiale?

## Idea centrale

Creare con l'intelligenza artificiale non consiste semplicemente nel chiedere a un'IA di scrivere codice.

Tra un'idea e un'applicazione funzionante esiste una catena di trasformazioni.

Una persona può cominciare dicendo:

> «Voglio creare uno strumento che aiuti le persone a imparare.»

Ma un'applicazione ha bisogno di qualcosa di molto più concreto.

Ha bisogno di:

- obiettivi;
- funzionalità;
- dati;
- file;
- algoritmi;
- codice;
- interfacce;
- servizi;
- prove;
- documentazione;
- infrastruttura.

L'intelligenza artificiale può aiutarci a percorrere questa strada.

Ma per farlo dobbiamo imparare a trasformare progressivamente un'idea astratta in istruzioni concrete, poi in codice e infine in un sistema che possa essere eseguito da un computer.

Possiamo rappresentare il processo così:

```text
idea
  ↓
problema
  ↓
funzionalità
  ↓
progettazione
  ↓
algoritmi
  ↓
codice
  ↓
test
  ↓
correzione
  ↓
integrazione
  ↓
applicazione
```

L'idea fondamentale è semplice:

Creare con l'IA significa imparare a tradurre progressivamente un'intenzione umana in un sistema che una macchina possa eseguire.

## Dall'idea al problema

Una delle prime difficoltà quando si sviluppa è che di solito cominciamo con un'idea troppo grande.

Per esempio:

> «Voglio creare una piattaforma educativa con l'intelligenza artificiale.»

Questa non è ancora una specifica tecnica.

Dobbiamo cominciare a chiedere:

- Quale problema vogliamo risolvere?
- Per chi?
- Che cosa dovrebbe poter fare l'utente?
- Che cosa dovrebbe succedere quando l'utente compie una determinata azione?
- Di quali informazioni ha bisogno il sistema?
- Quale risultato ci aspettiamo di ottenere?

L'IA può aiutarci a trasformare un'idea generale in domande più concrete.

Per esempio:

```text
Idea:
creare una piattaforma educativa.

Problema:
gli utenti hanno bisogno di imparare concetti
complessi in modo personalizzato.

Funzione:
l'utente può selezionare un documento.

Azione:
il sistema analizza il documento.

Risultato:
il tutor genera una domanda adattata
al livello dell'utente.
```

L'idea comincia a trasformarsi in comportamento.

## Un'applicazione è un insieme di comportamenti

Quando utilizziamo un'applicazione di solito vediamo un'interfaccia.

- Un pulsante.
- Una schermata.
- Un modulo.
- Un menu.

Ma dietro ogni elemento esiste un comportamento.

Se premiamo:

`[Enviar]`

possono succedere molte cose.

Il browser può:

- raccogliere i dati;
- trasformarli;
- inviarli al server;
- aspettare una risposta;
- ricevere informazioni;
- elaborarle;
- mostrarle all'utente.

Per questo un'applicazione si può intendere come un insieme di comportamenti coordinati.

Possiamo cominciare a pensare:

> «Che cosa dovrebbe succedere?»

prima di pensare:

> «Quale codice devo scrivere?»

Questa differenza è fondamentale.

## Che cos'è un algoritmo?

Prima del codice compare un altro concetto importante:

l'algoritmo.

Un algoritmo è una sequenza definita di passi per risolvere un problema o produrre un risultato.

Non abbiamo bisogno di cominciare con una matematica complessa.

Possiamo pensare a una ricetta.

Per esempio:

1. Ricevere un numero.
2. Controllare se è maggiore di 10.
3. Se è maggiore di 10, mostrare "alto".
4. Se no, mostrare "basso".

Questo descrive già un algoritmo.

L'algoritmo esprime la logica.

Il codice esprime quella logica in un linguaggio che il computer può eseguire.

Per questo possiamo distinguere:

```text
problema
   ↓
algoritmo
   ↓
codice
   ↓
esecuzione
```

L'intelligenza artificiale può aiutarci a passare da un livello al successivo.

## L'algoritmo non è il codice

Questa distinzione è particolarmente importante per un umanista.

Possiamo spiegare una soluzione senza saperla programmare.

Per esempio:

> «Ho bisogno che il sistema riceva una lista di documenti, li ordini per data e mostri per primi i più recenti.»

Questo contiene una logica.

L'IA può aiutarci a trasformarla in un algoritmo:

1. Ricevere i documenti.
2. Ottenere la data di ogni documento.
3. Confrontare le date.
4. Ordinare dalla maggiore alla minore.
5. Mostrare i documenti.

Poi può trasformare quell'algoritmo in codice.

Per esempio:

```js
documents.sort((a, b) => b.date - a.date);
```

Il codice è l'implementazione concreta di una logica.

Comprendere questa differenza permette di conversare con un'IA anche prima di saper programmare.

## Il codice è un modo di dare istruzioni

Possiamo pensare al codice come a un linguaggio con cui esprimiamo istruzioni che un computer può eseguire.

Per esempio:

```js
const nombre = "Ana";
console.log(nombre);
```

Qui stiamo dicendo, all'incirca:

> «Salva il testo "Ana" in una variabile chiamata nombre e poi mostralo.»

Il codice non è magia.

È un modo strutturato di esprimere operazioni.

Questa idea è importante perché permette di cambiare il nostro rapporto psicologico con la programmazione.

Non abbiamo bisogno di cominciare pensando:

> «Devo imparare una lingua completamente sconosciuta.»

Possiamo cominciare pensando:

> «Devo imparare a esprimere determinate istruzioni in modo che il computer possa eseguirle.»

L'intelligenza artificiale può aiutarci in questa traduzione.

## Parlare con l'IA prima di scrivere codice

Una delle migliori pratiche per iniziare uno sviluppo consiste nel non chiedere subito:

> «Scrivi il codice.»

È preferibile cominciare chiedendo:

> «Aiutami a progettare la soluzione.»

Possiamo chiedere all'IA di aiutarci a individuare:

- il problema;
- le funzionalità;
- i componenti;
- i dati necessari;
- gli algoritmi;
- i file;
- le dipendenze;
- le prove.

Questo permette di costruire prima una mappa.

Poi possiamo chiedere:

> «Ora trasforma questa soluzione in istruzioni tecniche.»

E soltanto dopo:

> «Implementa queste istruzioni.»

Il processo diventa:

```text
idea
 ↓
conversazione
 ↓
progettazione
 ↓
istruzioni
 ↓
codice
```

Questo riduce considerevolmente la possibilità di costruire qualcosa che non sappiamo perché esista.

## Dal testo ai file

Un'idea comincia come testo.

Ma un progetto ha bisogno di struttura.

Per esempio:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
├── README.md
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Ogni file svolge una funzione.

Possiamo chiedere a un'IA:

> «A partire da questa specifica, proponi una struttura iniziale dei file.»

L'IA può aiutarci a progettare quella struttura.

Poi possiamo costruire ogni pezzo progressivamente.

Questo è importante:

Non abbiamo bisogno di costruire tutto il progetto in una volta sola.

Possiamo costruirlo per pezzi.

*Continua in: «Creare con l'IA: dal testo al progetto (2/4)».*

</div>
