---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Creare il tuo primo progetto con l'intelligenza artificiale (2/4)"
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

# Creare il tuo primo progetto con l'intelligenza artificiale — parte 2 di 4

*Segue da: «Creare il tuo primo progetto con l'intelligenza artificiale (1/4)».*

## Passo 3 — Crea la struttura della tua prima applicazione

### Obiettivo

Creare i file di base di un sito web.

Utilizzeremo tre tecnologie:

- HTML;
- CSS;
- JavaScript.

Non hai bisogno di impararle completamente prima di utilizzarle.

Le impareremo mentre costruiamo.

### Azioni

Dentro la cartella del progetto crea:

```text
mi-proyecto/
├── index.html
├── style.css
└── script.js
```

Ogni file avrà una funzione diversa.

**HTML**

Definisce la struttura e i contenuti della pagina.

**CSS**

Definisce come si presenta visivamente.

**JavaScript**

Permette di incorporare comportamento e interazione.

Possiamo immaginarlo così:

```text
HTML
↓
struttura

CSS
↓
aspetto

JavaScript
↓
comportamento
```

### Prompt di apprendimento

```text
Sto creando il mio primo sito web.

Voglio usare tre file:

index.html
style.css
script.js

Spiegami quale funzione svolge ciascuno e come si collegano tra loro.

Poi aiutami a creare una versione minima di ogni file in modo che io possa aprire il sito in un browser.

Voglio che il codice sia breve, chiaro e facile da rivedere.

Includi brevi commenti nelle parti importanti del codice per spiegare che cosa fa ogni blocco.

Non aggiungere funzionalità non necessarie.

Voglio capire che cosa stiamo costruendo prima di continuare.
```

### Risultato

Hai già la struttura di base di un'applicazione web.

È ancora molto semplice.

È esattamente ciò che vogliamo.

---

## Passo 4 — Fai funzionare la tua prima pagina

### Obiettivo

Vedere come un'idea scritta si trasforma in qualcosa di visibile.

Ora trasformeremo la struttura iniziale in una pagina.

### Azioni

1. Apri `index.html`.
2. Aggiungi il contenuto del tuo progetto.
3. Collega `style.css`.
4. Collega `script.js`.
5. Apri la pagina in un browser.
6. Osserva il risultato.
7. Cambia qualche parte.
8. Aprila di nuovo.
9. Verifica che cosa è cambiato.

In questo momento succede qualcosa di importante.

Il codice smette di essere testo astratto.

Comincia a produrre un risultato.

Puoi cambiare una parola e vederla apparire.

Puoi modificare uno stile e osservare come cambia la pagina.

Puoi aggiungere un'interazione e verificare come risponde.

### Prompt di apprendimento

```text
Voglio trasformare la mia idea in una prima pagina web funzionante.

Il mio progetto è:

[DESCRIZIONE DEL PROGETTO]

Aiutami a implementare solo una prima versione minima.

Voglio lavorare con:

index.html
style.css
script.js

Dammi separatamente il codice necessario per ogni file.

Il codice deve essere:

· breve;
· semplice;
· modulare;
· facile da leggere;
· facile da modificare;
· facile da rivedere per un'altra intelligenza artificiale.

Includi brevi commenti per spiegare i blocchi importanti.

Non aggiungere funzionalità di cui non ho ancora bisogno.

Poi spiegami come testare la pagina e che cosa dovrei osservare.
```

### Risultato

Hai la tua prima applicazione funzionante in locale.

Questo è un momento importante:

non stai più soltanto utilizzando la tecnologia. Stai costruendo con essa.

---

## Passo 5 — Salva la tua prima versione con Git

### Obiettivo

Imparare a conservare la storia del nostro progetto.

Da ora in poi partiremo dal presupposto che qualsiasi cambiamento può produrre un problema.

Per questo dobbiamo poter tornare indietro.

Git ci permette di registrare versioni.

### Azioni

1. Inizializza Git nel progetto.
2. Verifica quali file riconosce.
3. Salva la prima versione.
4. Modifica il progetto.
5. Verifica che cosa è cambiato.
6. Salva una nuova versione.
7. Osserva la differenza tra le due.

Il principio è semplice:

```text
modifica
↓
verifica
↓
versione
↓
nuova modifica
↓
nuova versione
```

Questo permette di sperimentare senza sentire che ogni modifica distrugge ciò che c'era prima.

### Prompt di apprendimento

```text
Sto lavorando al mio primo progetto e voglio imparare Git da zero.

Sto usando Termux.

Voglio:

1. inizializzare Git;
2. verificare lo stato del progetto;
3. salvare la mia prima versione;
4. modificare un file;
5. verificare che cosa è cambiato;
6. salvare una seconda versione.

Dammi i comandi uno per uno.

Spiegami che cosa significa ogni comando e che cosa dovrei osservare dopo averlo eseguito.

Non voglio memorizzare comandi.

Voglio capire quale problema risolve Git e perché ogni passaggio è necessario.
```

### Risultato

Ora il tuo progetto ha memoria.

Puoi sperimentare sapendo che esiste una storia delle modifiche.

---

## Passo 6 — Carica il progetto su GitHub

### Obiettivo

Salvare il progetto in un repository remoto e imparare a lavorarci.

Git e GitHub non sono la stessa cosa.

Git registra la storia del progetto.

GitHub permette di ospitare e condividere quel repository.

Possiamo rappresentarlo così:

```text
il tuo dispositivo
↓
Git
↓
GitHub
```

### Azioni

1. Crea un repository su GitHub.
2. Collega il tuo progetto locale a quel repository.
3. Esegui il primo push.
4. Verifica che i file compaiano su GitHub.
5. Fai una modifica in locale.
6. Salva la modifica con Git.
7. Caricala di nuovo.
8. Verifica che GitHub rifletta la nuova versione.

### Prompt di apprendimento

```text
Voglio imparare a usare GitHub per salvare il mio primo progetto.

Ho un progetto locale in Termux e lo sto già gestendo con Git.

Voglio imparare a:

1. creare un repository su GitHub;
2. collegarlo al mio progetto locale;
3. fare il primo push;
4. verificare che i file siano arrivati correttamente;
5. modificare il progetto;
6. creare una nuova versione;
7. caricarla di nuovo su GitHub.

Spiegami ogni passaggio in modo semplice.

Quando avrò bisogno di usare il terminale, dammi il comando esatto.

Non dare per scontato che io conosca GitHub.

Se tra Git e GitHub c'è qualche differenza importante per capire il processo, spiegala brevemente.
```

### Risultato

Il tuo progetto ha ormai una copia remota e versionata.

Questo significa che puoi lavorare con maggiore sicurezza.

---

## Passo 7 — Pubblica il tuo sito con Render

### Obiettivo

Trasformare il progetto che funziona sul nostro dispositivo in un sito accessibile da Internet.

Useremo Render come esempio. Altre piattaforme, come Vercel, funzionano con la stessa logica: collegano un repository di GitHub e pubblicano ciò che contiene.

Finora:

```text
idea
↓
codice
↓
Git
↓
GitHub
```

Ora aggiungiamo:

```text
GitHub
↓
Render
↓
Internet
```

### Azioni

1. Crea o apri un account su Render.
2. Collega GitHub.
3. Seleziona il repository.
4. Configura il servizio necessario.
5. Esegui la prima distribuzione.
6. Attendi la build.
7. Apri l'URL fornito da Render.
8. Verifica che il tuo sito funzioni da Internet.

Ora esiste una differenza fondamentale.

Non hai più soltanto:

«una cartella con dei file».

Hai:

un'applicazione che altre persone possono visitare.

### Prompt di apprendimento

```text
Voglio pubblicare il mio primo sito web usando GitHub e Render.

Il mio progetto attualmente:

· funziona in locale;
· è salvato con Git;
· è ospitato su GitHub.

Voglio collegarlo a Render e ottenere un URL pubblico.

Agisci come il mio istruttore di deployment.

Spiegami:

1. che cosa significa fare il deployment di un'applicazione;
2. che relazione c'è tra GitHub e Render;
3. di che tipo di servizio ho bisogno per il mio progetto;
4. quale configurazione devo usare;
5. come verificare se il deployment ha funzionato;
6. come interpretare gli errori se il deployment fallisce.

Voglio procedere passo dopo passo.

Non darmi istruzioni che dipendano da configurazioni che non abbiamo ancora verificato.
```

### Risultato

La tua prima applicazione è disponibile su Internet.

Questo è un altro salto concettuale:

```text
codice
↓
server
↓
Internet
↓
utente
```

---

*Continua in: «Creare il tuo primo progetto con l'intelligenza artificiale (3/4)».*

</div>
