---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Creare il tuo primo progetto con l'intelligenza artificiale (1/4)"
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

# Creare il tuo primo progetto con l'intelligenza artificiale

### Idea centrale

Non hai bisogno di imparare prima tutto ciò che serve per sviluppare software.

Puoi cominciare con un'idea e imparare, passo dopo passo, gli strumenti di cui hai bisogno per trasformarla in qualcosa che funziona.

Questo esercizio propone di fare proprio così:

> **Costruire e pubblicare un sito web utilizzando l'intelligenza artificiale come copilota.**

Durante il processo imparerai a utilizzare un terminale, creare file, scrivere codice, utilizzare Git, salvare versioni su GitHub, distribuire un'applicazione su Render, collegarla a un'API di intelligenza artificiale e utilizzare servizi di Google Cloud.

Ma questi strumenti non saranno l'obiettivo principale.

L'obiettivo sarà **costruire qualcosa**.

La tecnologia comparirà lungo il cammino perché ne hai bisogno per andare avanti.

---

## La sfida

Immagina di avere un'idea per uno strumento digitale.

Può essere qualcosa di molto semplice:

- uno strumento educativo;
- una calcolatrice;
- un piccolo gioco;
- un modulo;
- uno strumento per studiare;
- un generatore di testi;
- un'applicazione per risolvere un problema quotidiano;
- uno strumento per organizzare informazioni;
- un'interfaccia per conversare con un'intelligenza artificiale.

Non importa troppo quale sia l'idea.

L'importante è che abbia una caratteristica:

> **deve potersi trasformare progressivamente in un'applicazione che funzioni.**

Non cominceremo imparando a programmare.

Cominceremo chiedendoci:

> **Che cosa voglio costruire?**

E poi impareremo man mano ciò che serve per costruirlo.

---

## Un'opportunità per sperimentare

Sviluppare tecnologia può comportare dei costi.

Abbiamo bisogno di server, archiviazione, elaborazione, API e, quando utilizziamo l'intelligenza artificiale, di accesso a modelli che richiedono infrastruttura informatica.

Google Cloud dispone di programmi di credito promozionale per nuovi utenti e progetti idonei. Quando un account dispone di crediti, questi possono essere utilizzati per sperimentare determinati servizi di infrastruttura e di intelligenza artificiale senza doversi far carico immediatamente dell'intero costo di utilizzo.

Le condizioni di queste promozioni possono cambiare e dipendono dall'account e dal programma in vigore.

Per questo, prima di cominciare, controlla le condizioni attuali del tuo account.

L'idea di questo esercizio è approfittare di questa opportunità per fare qualcosa di concreto:

> **utilizzare un'infrastruttura reale per sviluppare e pubblicare la tua prima applicazione con l'aiuto dell'intelligenza artificiale.**

Non si tratta soltanto di provare un'IA.

Si tratta di scoprire che puoi passare da:

**un'idea**

a

**un progetto**

e infine a

**un'applicazione accessibile da Internet.**

---

## Come lavoreremo

Per tutto l'esercizio utilizzeremo l'intelligenza artificiale come copilota.

Questo significa che non ci aspettiamo che la persona conosca in anticipo tutti gli strumenti.

Quando compare qualcosa che non comprendiamo, possiamo chiedere.

Quando compare un errore, possiamo indagarlo.

Quando abbiamo bisogno di un comando, possiamo richiederlo.

Quando abbiamo bisogno di comprendere un file, possiamo chiedere una spiegazione.

Quando abbiamo bisogno di implementare una funzione, possiamo chiedere aiuto.

Ma esiste una regola fondamentale:

> **L'intelligenza artificiale può aiutarci a costruire. Noi continuiamo a essere responsabili di comprendere che cosa stiamo costruendo.**

Per questo lavoreremo in modo progressivo.

Ogni passo avrà:

1. un traguardo;
2. azioni concrete;
3. un risultato osservabile;
4. un prompt per lavorare con l'intelligenza artificiale.

---

## Passo 1 — Decidi che cosa vuoi costruire

### Obiettivo

Trasformare un'idea generale in una prima descrizione di un'applicazione.

Non abbiamo ancora bisogno di sapere come programmarla.

Abbiamo bisogno di sapere che cosa vogliamo che faccia.

### Azioni

1. Scegli un problema semplice che vuoi risolvere.
2. Immagina un'applicazione che possa aiutare a risolverlo.
3. Descrivi che cosa dovrebbe poter fare.
4. Decidi chi utilizzerebbe questa applicazione.
5. Scrivi una breve descrizione della tua idea.

Per esempio:

> Voglio creare una pagina che permetta a uno studente di inserire un concetto e ricevere una spiegazione semplice accompagnata da esempi.

Non sappiamo ancora come farlo.

Non importa.

Abbiamo qualcosa di molto più importante:

**un'intenzione.**

### Prompt di apprendimento

```text
Voglio sviluppare il mio primo progetto tecnologico usando l'intelligenza artificiale come copilota.

La mia idea è:

[SCRIVI QUI LA TUA IDEA]

Agisci come capo progetto e aiutami a trasformare questa idea in una specifica iniziale molto semplice.

Non scrivere ancora codice.

Aiutami a individuare:

1. qual è il problema che voglio risolvere;
2. chi userebbe l'applicazione;
3. che cosa dovrebbe poter fare;
4. quale sarebbe la funzionalità minima che permetterebbe di considerare funzionante il progetto;
5. che cosa potremmo aggiungere in seguito.

Sto imparando lo sviluppo tecnologico e non sono un programmatore professionista.

Spiegami i concetti tecnici quando compaiono ed evita di dare per scontate conoscenze che ancora non ho.
```

### Risultato

Alla fine di questo passo dovresti avere una descrizione chiara del tuo progetto.

Non hai ancora programmato.

Ma hai già cominciato a sviluppare.

---

## Passo 2 — Apri il tuo spazio di sviluppo con Termux

### Obiettivo

Imparare a interagire direttamente con il sistema attraverso un terminale.

Non hai bisogno di memorizzare molti comandi.

Hai bisogno di cominciare a comprendere che cosa stai facendo.

### Azioni

Apri Termux e impara a eseguire alcune operazioni di base. Se non ce l'hai ancora, conviene installarlo da F-Droid o GitHub, che sono le fonti raccomandate dal progetto stesso; la versione di Google Play ha delle limitazioni e non può essere mescolata con quella di F-Droid.

Le operazioni sono:

- verificare dove ti trovi;
- elencare i file;
- creare una cartella;
- entrare in una cartella;
- tornare alla cartella precedente;
- creare file;
- consultare informazioni.

Per esempio:

```text
pwd
```

permette di sapere dove ci troviamo.

```text
ls
```

permette di osservare che cosa esiste nel luogo attuale.

```text
mkdir mi-proyecto
```

crea una cartella.

```text
cd mi-proyecto
```

entra al suo interno.

Il terminale smette di essere una schermata misteriosa.

Comincia a diventare il nostro spazio di lavoro.

### Prompt di apprendimento

```text
Voglio imparare a usare Termux come ambiente di sviluppo.

Agisci come il mio insegnante di terminale.

Sto cominciando da zero e voglio imparare facendo.

Ho bisogno di creare una cartella per il mio primo progetto e di imparare a:

1. sapere dove mi trovo;
2. elencare i file;
3. creare una cartella;
4. entrare in una cartella;
5. uscire da una cartella;
6. creare file;
7. consultare informazioni di base.

Dammi i comandi uno per uno.

Dopo ogni comando spiegami brevemente:

· che cosa fa;
· che cosa dovrebbe apparire;
· che cosa significa il risultato.

Non darmi tutti i comandi in una volta sola. Voglio procedere passo dopo passo e verificare ogni risultato prima di continuare.
```

### Risultato

Ora hai una cartella che rappresenta fisicamente il tuo progetto.

L'idea comincia ad avere un'esistenza concreta.

---

*Continua in: «Creare il tuo primo progetto con l'intelligenza artificiale (2/4)».*

</div>
