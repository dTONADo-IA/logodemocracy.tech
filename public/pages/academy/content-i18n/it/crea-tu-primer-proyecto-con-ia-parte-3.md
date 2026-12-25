---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Creare il tuo primo progetto con l'intelligenza artificiale (3/4)"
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

# Creare il tuo primo progetto con l'intelligenza artificiale — parte 3 di 4

*Segue da: «Creare il tuo primo progetto con l'intelligenza artificiale (2/4)».*

## Passo 8 — Collega la tua applicazione a un'intelligenza artificiale

### Obiettivo

Ora incorporeremo l'intelligenza artificiale all'interno del progetto.

Fino a questo momento abbiamo utilizzato l'IA per aiutarci a sviluppare.

Ora l'IA farà anche parte dell'applicazione che stiamo costruendo.

Questa differenza è fondamentale.

```text
IA come copilota
↓
ci aiuta a costruire

IA come componente
↓
fa parte di ciò che costruiamo
```

### Azioni

A seconda del progetto scelto, potremo:

- creare o utilizzare un progetto su Google Cloud;
- controllare i crediti disponibili;
- configurare la fatturazione necessaria;
- abilitare il servizio corrispondente;
- configurare l'autenticazione;
- ottenere l'accesso a un'API;
- effettuare una prima richiesta;
- ricevere una risposta;
- mostrare quella risposta all'interno della nostra applicazione.

In questo passo compariranno concetti come:

- API;
- autenticazione;
- credenziali;
- permessi;
- variabili d'ambiente;
- quote;
- costi.

**Un avvertimento importante sulle chiavi.** Una chiave API non deve mai essere scritta nel codice che viene eseguito nel browser (l'HTML, il CSS o il JavaScript del sito), perché chiunque può vederla ispezionando la pagina. Le chiamate all'API devono passare per un server proprio che conservi la chiave in una variabile d'ambiente. Se il tuo progetto è solo un sito statico, dovrai aggiungere questo pezzo intermedio. Chiedi all'IA di aiutarti a progettarlo.

Non abbiamo bisogno di impararli tutti in una volta.

Li comprenderemo man mano, perché abbiamo bisogno di utilizzarli.

### Prompt di apprendimento

```text
Voglio collegare la mia applicazione web a un servizio di intelligenza artificiale tramite un'API.

Sto imparando a sviluppare e ho bisogno che tu mi guidi passo dopo passo.

Il mio progetto è attualmente:

· sviluppato in locale;
· versionato con Git;
· ospitato su GitHub;
· distribuito su Render.

Voglio usare Google Cloud e i servizi di intelligenza artificiale disponibili per il mio account.

Per prima cosa aiutami a determinare:

1. di quale servizio ho bisogno;
2. che cosa devo configurare;
3. di quali credenziali o permessi ho bisogno;
4. quali informazioni devono restare private;
5. come usare le variabili d'ambiente;
6. come effettuare una prima richiesta all'API;
7. come ricevere la risposta;
8. come mostrarla nella mia applicazione.

Non inventare configurazioni.

Prima di ogni passaggio, dimmi che cosa stiamo cercando di ottenere e perché.

Quando avremo bisogno di usare il terminale o una CLI, dammi il comando esatto e spiegami che cosa fa.
```

### Risultato

Il tuo sito comincia a comunicare con un'intelligenza artificiale.

L'applicazione non si limita più a presentare informazioni.

Ora può elaborare una richiesta e ricevere una risposta da un modello di IA.

---

## Passo 9 — Sviluppa una funzionalità tua con l'IA come copilota

### Obiettivo

Ora comincia la parte più importante dell'esercizio.

Fino a questo momento abbiamo seguito un percorso relativamente definito.

Ora devi decidere che cosa vuoi che faccia la tua applicazione.

L'IA sarà la tua copilota.

Tu definisci l'intenzione.

L'intelligenza artificiale aiuta a tradurre quell'intenzione in decisioni tecniche e codice.

### Azioni

1. Decidi una nuova funzionalità.
2. Spiegala in linguaggio naturale.
3. Chiedi all'IA di trasformare la tua idea in una specifica.
4. Chiedile di identificare i file che sarà necessario modificare.
5. Chiedi istruzioni tecniche.
6. Implementa le modifiche.
7. Prova la funzionalità.
8. Leggi gli errori.
9. Correggi.
10. Salva una nuova versione con Git.
11. Caricala su GitHub.
12. Distribuisci di nuovo.

Possiamo rappresentare il processo così:

```text
idea
↓
specifica
↓
istruzioni
↓
codice
↓
test
↓
errore
↓
correzione
↓
Git
↓
GitHub
↓
Render
```

Questo ciclo può ripetersi molte volte.

Ed è proprio lì che comincia il vero sviluppo.

### Prompt di apprendimento

```text
Voglio sviluppare una nuova funzionalità per la mia applicazione.

La funzionalità che voglio è:

[DESCRIVI QUI LA TUA IDEA]

Agisci come il mio copilota di sviluppo.

Non voglio che tu ti limiti a scrivere codice.

Voglio che mi aiuti a sviluppare la funzionalità seguendo questo processo:

1. comprendere la mia intenzione;
2. trasformarla in una specifica tecnica;
3. individuare quali file devono essere modificati;
4. spiegare che cosa dovrebbe cambiare in ogni file;
5. proporre un'implementazione semplice;
6. scrivere unicamente il codice necessario;
7. indicarmi come testarlo;
8. aiutarmi a interpretare gli errori;
9. correggerli se compaiono.

Mantieni il codice modulare, breve e facile da rivedere.

Non riscrivere file interi se dobbiamo modificarne solo una piccola parte.

Includi brevi commenti nei blocchi importanti.

Non aggiungere funzionalità che non ti ho chiesto.

Prima di modificare il codice, spiegami che cosa faremo e aspetta la mia conferma.
```

### Risultato

Ora stai sviluppando una funzionalità tua.

L'intelligenza artificiale non è più soltanto uno strumento che risponde a domande.

Diventa una copilota all'interno di un processo di sviluppo.

---

## Passo 10 — Pubblica la tua prima applicazione

### Obiettivo

Chiudere il ciclo completo.

Non stiamo più imparando strumenti isolatamente.

Li stiamo integrando.

### Azioni

Prima di pubblicare la versione finale:

1. prova l'applicazione;
2. verifica le funzionalità principali;
3. controlla gli errori;
4. verifica che non ci siano credenziali esposte;
5. salva una versione stabile con Git;
6. carica la versione su GitHub;
7. distribuisci di nuovo su Render;
8. apri l'URL pubblico;
9. prova l'applicazione da un altro dispositivo;
10. condividi il risultato con un'altra persona.

La sequenza completa è:

```text
IDEA
↓
TERMUX
↓
FILE
↓
HTML + CSS + JAVASCRIPT
↓
GIT
↓
GITHUB
↓
RENDER
↓
API
↓
GOOGLE CLOUD
↓
INTELLIGENZA ARTIFICIALE
↓
APPLICAZIONE
↓
UTENTE
```

E dietro a tutto questo esiste un processo molto più importante:

```text
domanda
↓
idea
↓
azione
↓
risultato
↓
errore
↓
interpretazione
↓
correzione
↓
apprendimento
↓
nuova azione
```

---

## Ciò che hai appena imparato

È possibile che all'inizio tu abbia pensato che questo esercizio consistesse nell'imparare:

- Termux;
- Git;
- GitHub;
- Render;
- HTML;
- CSS;
- JavaScript;
- API;
- Google Cloud;
- intelligenza artificiale.

Ma non era davvero questo l'obiettivo.

L'obiettivo era sperimentare un processo completo di sviluppo.

Ora sai che un'applicazione può cominciare con un'idea espressa in linguaggio naturale.

Quell'idea può trasformarsi in una specifica.

La specifica può diventare codice.

Il codice può essere organizzato in file.

I file possono essere versionati.

Le versioni possono essere archiviate su GitHub.

Il progetto può essere distribuito su un server.

Il server può comunicare con un'API.

L'API può collegarsi a un modello di intelligenza artificiale.

E tutto questo sistema può finire per diventare un'applicazione che un'altra persona può utilizzare.

---

*Continua in: «Creare il tuo primo progetto con l'intelligenza artificiale (4/4)».*

</div>
