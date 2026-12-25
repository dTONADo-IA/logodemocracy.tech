---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Creare con l'IA: dal testo al progetto (3/4)"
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

# Creare con l'IA: dal testo al progetto — parte 3 di 4

*Segue da: «Creare con l'IA: dal testo al progetto (2/4)».*

## Provare prima di proseguire

Un errore comune consiste nel costruire molte cose prima di verificare se le prime funzionano.

È meglio utilizzare cicli brevi:

```text
costruire
   ↓
testare
   ↓
osservare
   ↓
correggere
   ↓
testare di nuovo
```

Per esempio:

> «Prima facciamo funzionare il pulsante.»

Poi:

> «Ora facciamo in modo che invii i dati.»

Poi:

> «Ora mostriamo la risposta.»

Poi:

> «Ora aggiungiamo la gestione degli errori.»

Ogni fase aggiunge complessità in modo controllato.

## Gli errori fanno parte dello sviluppo

Quando compare:

`404`

non significa semplicemente:

> «Qualcosa è andato storto.»

Significa che abbiamo delle informazioni.

Possiamo chiedere:

> «Che cosa significa questo 404 in questo contesto?»

Se compare:

`500`

possiamo chiedere:

> «Quale parte del server ha prodotto questo errore?»

Se compare:

`SyntaxError`

possiamo chiedere:

> «Quale parte del codice ha un problema di sintassi?»

L'IA può aiutarci a interpretare questi messaggi.

Ma dobbiamo imparare a fornire il contesto adeguato:

1. che cosa stavamo cercando di fare;
2. quale comando abbiamo eseguito;
3. che cosa è successo;
4. quale errore è comparso;
5. quale codice è collegato.

La qualità dell'aiuto dipende in gran misura dalla qualità del contesto.

## Chiedere codice a un'IA in modo utile

Una richiesta vaga può produrre una risposta vaga.

Invece di:

> «Fammi un'applicazione.»

possiamo dire:

> «Voglio costruire un'applicazione web semplice. L'utente deve poter caricare un documento, inviarlo a un backend e ricevere una risposta generata da un modello di IA. Prima voglio definire l'architettura. Non scrivere ancora codice.»

Poi:

> «Ora proponi la struttura dei file.»

Poi:

> «Ora definisci il contratto tra frontend e backend.»

Poi:

> «Ora genera soltanto il file app.js.»

Poi:

> «Spiegami che cosa fa ogni blocco prima di continuare.»

L'IA smette di essere soltanto un generatore.

Diventa una compagna di costruzione.

## Il prompt come istruzione di lavoro

A questo punto possiamo capire meglio che cos'è un buon prompt.

Non è necessariamente una frase ingegnosa.

Può essere un documento di lavoro.

Per esempio:

```text
RUOLO:
Agisci come sviluppatore frontend.

OBIETTIVO:
Implementare il pulsante "Approfondisci".

CONTESTO:
Il documento attivo è già caricato nell'applicazione.

CONTRATTO:
Il backend riceve { text, userId }.

VINCOLI:
Non modificare il sistema di selezione dei file.

COMPITO:
Modificare unicamente archive.js.

RISULTATO ATTESO:
Quando si preme "Approfondisci", usare automaticamente
il documento attualmente caricato.

PRIMA DI SCRIVERE:
Spiega che cosa modificherai.
```

Questo tipo di istruzione riduce l'ambiguità.

L'IA riceve:

- ruolo;
- obiettivo;
- contesto;
- contratto;
- vincoli;
- compito;
- risultato atteso.

Questo somiglia molto di più a un ordine di lavoro che a una domanda.

## Dal grande progetto al passo successivo

Un progetto può essere enorme.

Ma l'azione successiva può essere piccola.

Possiamo avere come obiettivo:

> «Costruire una piattaforma educativa.»

Ma il passo successivo può essere:

> «Creare una pagina che mostri il titolo del corso.»

Poi:

> «Aggiungere una lista di documenti.»

Poi:

> «Permettere di aprire un documento.»

Poi:

> «Aggiungere il pulsante Approfondire.»

Poi:

> «Collegare il pulsante al backend.»

Lo sviluppo appare come una sequenza di piccoli passi.

Questo riduce la sensazione di trovarsi davanti a una montagna impossibile.

## L'IA può costruire, ma dobbiamo guidare noi

Un'IA può scrivere centinaia di righe di codice in pochi secondi.

Questo non significa che dobbiamo chiedergliele.

A volte l'istruzione migliore è:

> «Non scrivere ancora. Aiutami a pensare.»

Poi:

> «Ora proponi una soluzione.»

Poi:

> «Ora dividila in compiti.»

Poi:

> «Implementiamo soltanto il primo.»

Quest'ordine è importante.

La velocità di generazione dell'IA può essere molto maggiore della nostra capacità di comprendere ciò che è stato generato.

Per questo dobbiamo controllare la velocità del processo.

## La misura della nostra comprensione

Esiste una regola pedagogica importante:

Non dovremmo avanzare molto più in fretta di quanto riusciamo a comprendere.

Se un'IA genera 2.000 righe di codice e noi non sappiamo che cosa fanno, abbiamo prodotto codice, ma non necessariamente abbiamo imparato.

Invece, se genera 50 righe, le esaminiamo, le eseguiamo, ne comprendiamo la funzione e poi ne aggiungiamo altre 50, la nostra conoscenza cresce insieme al progetto.

L'obiettivo non è soltanto finire.

È imparare a costruire.

## Una metodologia pratica

Possiamo riassumere il processo di creazione con l'IA in dieci passi:

1. **Esprimere.** Descrivi l'idea in linguaggio umano.
2. **Delimitare.** Definisci quale problema concreto vuoi risolvere.
3. **Scomporre.** Dividi il problema in piccole funzionalità.
4. **Progettare.** Chiedi all'IA di proporre un'architettura.
5. **Stabilire il contratto.** Definisci come comunicheranno i diversi componenti.
6. **Documentare.** Registra architettura, decisioni e intenzioni importanti.
7. **Implementare.** Costruisci un pezzo piccolo.
8. **Provare.** Verifica che funzioni davvero.
9. **Far revisionare.** Chiedi a un'altra IA di esaminare il risultato.
10. **Integrare.** Incorpora il pezzo nel sistema e continua.

Possiamo rappresentarlo così:

```text
idea
 ↓
problema
 ↓
funzionalità
 ↓
architettura
 ↓
contratto
 ↓
documentazione
 ↓
codice
 ↓
test
 ↓
audit
 ↓
integrazione
 ↓
funzionalità successiva
```

## Un esempio completo

Immaginiamo di voler costruire una piccola applicazione che permetta di conversare con un documento.

Cominciamo con un'idea:

> «Voglio poter fare domande su un documento.»

La trasformiamo in funzionalità:

1. caricare il documento;
2. mostrare il documento;
3. scrivere la domanda;
4. inviare la domanda;
5. ricevere la risposta;
6. mostrare la risposta.

Poi definiamo i componenti:

```text
browser
    ↓
frontend
    ↓
backend
    ↓
modello di IA
```

Definiamo un contratto:

```json
{
  "document": "...",
  "question": "..."
}
```

e una risposta:

```json
{
  "answer": "..."
}
```

Poi creiamo la struttura:

```text
document-chat/
├── index.html
├── styles.css
├── app.js
├── server.js
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Costruiamo prima l'interfaccia.

La proviamo.

Poi costruiamo il backend.

Lo proviamo.

Poi colleghiamo i due.

Proviamo di nuovo.

Infine colleghiamo il modello di IA.

Ogni passo produce qualcosa di osservabile.

Così un'idea finisce per trasformarsi in un sistema.

*Continua in: «Creare con l'IA: dal testo al progetto (4/4)».*

</div>
