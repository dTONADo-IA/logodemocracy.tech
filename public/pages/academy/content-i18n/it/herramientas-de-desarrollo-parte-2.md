---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Strumenti di sviluppo (2/3)"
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

# Strumenti di sviluppo — parte 2 di 3

*Segue da: «Strumenti di sviluppo (1/3)».*

## Il cloud non è magia

Quando sentiamo espressioni come:

> «È nel cloud.»

sembra che i nostri file siano semplicemente scomparsi verso qualche luogo astratto.

Ma non è così.

Il cloud resta infrastruttura informatica.

Sono computer. Server. Reti. Sistemi di archiviazione. Servizi.

La differenza fondamentale è che non sono necessariamente computer che possediamo fisicamente.

Comprendere questo aiuta a eliminare parte del mistero che circonda lo sviluppo moderno.

## Render: trasformare il codice in un'applicazione accessibile

Possiamo avere un progetto funzionante sul nostro dispositivo.

Ma questo non significa che un'altra persona possa accedervi da Internet.

Per questo dobbiamo distribuirlo.

Piattaforme come Render o Vercel permettono di collegare il nostro progetto a un'infrastruttura che può eseguire la nostra applicazione e renderla accessibile da Internet.

Possiamo immaginare il processo:

```text
codice
  ↓
GitHub
  ↓
Render
  ↓
server
  ↓
Internet
  ↓
utente
```

Questo rappresenta un salto concettuale importante.

Il nostro codice smette di esistere soltanto sul nostro dispositivo.

Comincia a esistere come un servizio che altre persone possono utilizzare.

## Il server

Un server non è una specie di computer completamente diverso.

È, fondamentalmente, un computer disponibile a rispondere a delle richieste.

Quando qualcuno visita una pagina web, il suo dispositivo effettua una richiesta.

Un server riceve quella richiesta.

Elabora qualcosa.

E restituisce una risposta.

Possiamo semplificarlo così:

```text
utente
   ↓
richiesta
   ↓
server
   ↓
elaborazione
   ↓
risposta
   ↓
utente
```

Comprendere questo ciclo è una delle prime grandi porte verso lo sviluppo web.

## CLI: parlare con i servizi

CLI significa Command Line Interface, cioè interfaccia a riga di comando.

Molte piattaforme tecnologiche forniscono strumenti CLI.

### La CLI come linguaggio di intermediazione

Una delle conseguenze più importanti delle interfacce a riga di comando è che permettono di ridurre la dipendenza da interfacce grafiche complesse.

Una piattaforma come Google Cloud può contenere centinaia di opzioni, menu e configurazioni. Un database può avere un'interfaccia propria. Un servizio può richiedere di imparare un'intera piattaforma prima di poterlo utilizzare.

La CLI permette un'altra strategia.

Possiamo chiedere a un'intelligenza artificiale:

> «Voglio fare X. Sto utilizzando questo servizio. Quale comando devo eseguire?»

L'IA può aiutarci a trasformare la nostra intenzione in un'istruzione eseguibile.

In questo modo, la persona non ha bisogno di cominciare imparando tutta l'interfaccia della piattaforma. Può cominciare dal problema che vuole risolvere.

L'IA funziona allora come uno strato di traduzione tra il linguaggio umano e il linguaggio operativo degli strumenti digitali.

Il processo si può ripetere:

```text
intenzione → IA → comando → esecuzione → risultato → interpretazione → comando successivo
```

Questo permette di imparare mentre si costruisce.

Questo permette di fare dal terminale cose che potremmo fare anche mediante un'interfaccia grafica.

Per esempio:

`gcloud ...`

permette di interagire con Google Cloud mediante comandi.

Questo si può utilizzare per:

- configurare progetti;
- autenticare account;
- amministrare servizi;
- consultare risorse;
- distribuire applicazioni;
- lavorare con le API;
- configurare determinati servizi di intelligenza artificiale.

Il vantaggio è che cominciamo a capire che molte delle azioni che sembrano «magiche» dentro una piattaforma web sono semplicemente istruzioni che possiamo eseguire in modo esplicito.

## Google Cloud e le credenziali

Quando lavoriamo con l'intelligenza artificiale mediante servizi nel cloud compare un altro concetto fondamentale:

le credenziali.

Un servizio ha bisogno di sapere chi sta effettuando una determinata operazione e quali permessi ha.

Per questo possiamo incontrare:

- progetti;
- account;
- autenticazione;
- permessi;
- chiavi;
- API;
- quote;
- fatturazione.

Per esempio, per utilizzare determinati servizi di Google Cloud possiamo aver bisogno di configurare un progetto e abilitare le API corrispondenti.

Il terminale permette di effettuare molte di queste operazioni mediante strumenti CLI.

Questo può sembrare complesso all'inizio.

Ma dietro c'è un'idea semplice:

un servizio ha bisogno di sapere chi sei, che cosa vuoi utilizzare e se hai l'autorizzazione per farlo.

## Il credito e il costo

Lavorare con servizi di intelligenza artificiale introduce anche una dimensione che un umanista deve comprendere:

l'infrastruttura ha dei costi.

Un'applicazione può utilizzare:

- elaborazione;
- archiviazione;
- traffico;
- modelli di intelligenza artificiale;
- database;
- server.

Per questo è importante distinguere tra:

avere accesso a uno strumento e poterlo utilizzare indefinitamente senza costi.

I crediti promozionali, le quote gratuite e i piani senza costi possono essere molto utili per imparare e sperimentare.

Ma fanno parte di un sistema economico.

Anche comprenderlo è alfabetizzazione digitale.

## Le variabili d'ambiente

Quando un'applicazione ha bisogno di una password, di una chiave API o di una credenziale, non dovremmo scriverla direttamente dentro il codice.

Possiamo utilizzare le variabili d'ambiente.

Per esempio:

`API_KEY=...`

L'idea fondamentale è separare:

il codice dai segreti necessari per eseguirlo.

Questo introduce una pratica essenziale di sicurezza.

Non dobbiamo mai pubblicare accidentalmente credenziali private in un repository pubblico.

Se una credenziale viene pubblicata per errore, cancellare il file non basta: Git conserva la storia e la chiave resta lì. Bisogna **revocarla** nel servizio che l'ha emessa e crearne una nuova. Prima lo si fa, minore è il rischio.

## Il browser come laboratorio

Nemmeno il browser è soltanto uno strumento per consumare contenuti.

Può diventare un laboratorio.

Possiamo aprire gli strumenti per sviluppatori e osservare:

- HTML;
- CSS;
- JavaScript;
- richieste di rete;
- risposte;
- errori;
- archiviazione;
- console.

Questo permette di osservare che cosa accade dietro una pagina web.

Una pagina smette di essere una superficie completamente chiusa.

Cominciamo a osservarne i componenti.

## Gli errori sono informazioni

Uno dei cambiamenti psicologici più importanti quando si comincia a sviluppare consiste nel cambiare il nostro rapporto con gli errori.

Un errore non significa necessariamente:

> «Non so farlo.»

Può significare:

> «Il sistema mi ha appena dato informazioni su ciò che ho fatto.»

Un messaggio come `SyntaxError` ci sta dicendo che esiste un problema di sintassi.

Un errore `404` indica che una risorsa non è stata trovata.

Un errore `500` indica che si è verificato un problema nel server.

Gli errori sono segnali.

Imparare a leggerli è un'abilità fondamentale.

*Continua in: «Strumenti di sviluppo (3/3)».*

</div>
