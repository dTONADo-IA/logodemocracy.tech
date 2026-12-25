---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Creare con l'IA: dal testo al progetto (2/4)"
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

# Creare con l'IA: dal testo al progetto — parte 2 di 4

*Segue da: «Creare con l'IA: dal testo al progetto (1/4)».*

## I codici conversano tra loro

Un'applicazione raramente consiste in un unico file.

Di solito esistono diversi componenti.

Per esempio:

```text
frontend
   ↓
API
   ↓
backend
   ↓
database
```

Ogni componente svolge un compito.

Ma ha anche bisogno di comunicare con gli altri.

Il frontend può inviare:

```json
{
  "text": "Hola"
}
```

Il backend può rispondere:

```json
{
  "response": "Ciao. In cosa posso aiutarti?"
}
```

Perché questo funzioni, entrambi i componenti devono rispettare determinate regole.

Qui compare un concetto che svilupperemo a fondo in «Sviluppo con un team di intelligenze artificiali»: il contratto.

Il contratto definisce come conversano le diverse parti del sistema.

## Il contratto come lingua comune

Immaginiamo che un'IA sviluppi il frontend e un'altra sviluppi il backend.

Se non hanno un accordo, una può costruire:

`POST /api/message`

mentre l'altra si aspetta:

`POST /api/chat`

Una può inviare:

```json
{
  "text": "..."
}
```

e l'altra aspettarsi:

```json
{
  "message": "..."
}
```

Il codice può essere scritto perfettamente da entrambe le parti.

Ma il sistema non funzionerà.

Il problema è che non stanno parlando la stessa lingua.

Per questo dobbiamo documentare:

- nomi;
- formati;
- endpoint;
- parametri;
- risposte;
- errori;
- versioni.

Il contratto permette che parti diverse si sviluppino in modo relativamente indipendente e riescano comunque a conversare.

## Costruire per blocchi

Una raccomandazione fondamentale quando lavoriamo con l'IA è evitare di costruire senza necessità file giganteschi o blocchi enormi di codice.

È preferibile costruire componenti relativamente piccoli.

Per esempio:

```text
autenticacion.js
usuarios.js
documentos.js
chat.js
api.js
```

invece di concentrare tutta la logica in un unico file gigantesco.

Questo ha diversi vantaggi.

Un blocco piccolo:

- è più facile da comprendere;
- è più facile da provare;
- è più facile da modificare;
- è più facile da spiegare;
- è più facile da far revisionare a un'IA;
- permette di localizzare gli errori con maggiore precisione.

La modularità non giova soltanto al programmatore.

Giova anche all'intelligenza artificiale che sta collaborando con noi.

## La regola della piccola modifica

Quando stiamo sviluppando con l'IA, una pratica particolarmente utile consiste nel fare modifiche piccole.

Invece di chiedere:

> «Riscrivi tutta l'applicazione e aggiungi autenticazione, pagamenti, profili, intelligenza artificiale e pannello di amministrazione.»

possiamo dividere:

1. Creare l'autenticazione.
2. Provare l'autenticazione.
3. Integrare i profili.
4. Provare i profili.
5. Creare il pannello.
6. Provare il pannello.

Ogni modifica produce un nuovo stato del sistema.

Se qualcosa smette di funzionare, sappiamo approssimativamente dove cercare.

Questo permette anche di utilizzare Git per conservare la storia.

## Codice breve e revisionabile

Il codice non dovrebbe essere inutilmente lungo.

Quando un blocco contiene troppe responsabilità, diventa difficile sapere che cosa sta facendo.

Per esempio, una funzione che:

- interroga un database;
- convalida l'utente;
- trasforma dati;
- genera una risposta;
- registra errori;
- invia un'e-mail;

può funzionare.

Ma può anche risultare difficile da comprendere e modificare.

È preferibile separare le responsabilità quando ha senso:

```text
validarUsuario()
      ↓
obtenerDatos()
      ↓
transformarDatos()
      ↓
generarRespuesta()
```

Questo permette che ogni pezzo possa essere revisionato singolarmente.

La domanda non è:

> «Quanto codice posso scrivere?»

Ma:

> «Come posso costruire qualcosa di abbastanza piccolo da poterlo comprendere e mantenere?»

## I commenti spiegano il codice

I commenti svolgono una funzione particolarmente importante quando lavoriamo con l'IA.

Possiamo scrivere:

```js
// Verifichiamo che l'utente abbia una sessione attiva
// prima di consentire l'accesso al documento.
if (user.isAuthenticated) {
    openDocument();
}
```

Il commento non cambia il funzionamento del programma.

Ma spiega l'intenzione.

Questo è particolarmente utile quando un'IA torna a revisionare il codice settimane dopo.

Può osservare:

`if (user.isAuthenticated)`

e capire che cosa fa.

Ma il commento può spiegare:

perché quella condizione è necessaria.

Per questo è consigliabile utilizzare i commenti per spiegare:

- intenzione;
- decisioni;
- vincoli;
- comportamenti non evidenti;
- ragioni per mantenere una determinata logica.

Non è necessario commentare ogni riga.

Un buon commento spiega ciò che non risulta evidente soltanto leggendo il codice.

## Codice che si può leggere

Un'applicazione non deve soltanto poter essere eseguita.

Dovrebbe anche poter essere compresa.

Per questo è importante:

- utilizzare nomi chiari;
- separare le responsabilità;
- evitare funzioni inutilmente lunghe;
- mantenere strutture coerenti;
- commentare le decisioni importanti;
- documentare i contratti.

Per esempio:

`const usuarioActual = obtenerUsuarioActual();`

è più comprensibile di:

`const x = getData();`

Il codice diventa così una forma di comunicazione tra persone e macchine.

E, in un progetto assistito dall'IA, anche tra diverse intelligenze artificiali.

## La memoria esterna del progetto

Come abbiamo visto in precedenza, un'IA può perdere il contesto.

Per questo il progetto ha bisogno di memoria fuori dalla conversazione.

Possiamo utilizzare:

```text
/docs
    arquitectura.md
    contrato.md
    decisiones.md
    instrucciones.md
    modulo-usuarios.md
```

Questi documenti permettono di ricostruire il contesto.

Possiamo dire a una nuova IA:

> «Leggi prima arquitectura.md e contrato.md. Poi esamina modulo-usuarios.md. Non modificare ancora nulla. Spiegami come intendi il sistema.»

Questo è molto diverso dal cominciare una conversazione da zero.

La documentazione diventa una specie di memoria esterna condivisa.

## Un documento per ogni decisione importante

Non tutto ha bisogno di essere documentato.

Ma alcune decisioni dovrebbero restare registrate.

Per esempio:

```text
Decisione:

Il frontend non accederà direttamente al database.

Motivo:

Ogni operazione passerà dal backend per centralizzare
l'autenticazione e il controllo dei permessi.
```

Questo può evitare che un'IA successiva proponga una soluzione incompatibile.

La documentazione permette di dire:

> «Non stiamo partendo da zero. Esiste già una decisione.»

## Il progetto come conversazione cumulativa

Possiamo pensare allo sviluppo assistito dall'IA come a una conversazione che si accumula su supporti diversi.

Una parte sta nella conversazione con l'IA; un'altra nei file; un'altra in Git; un'altra nei contratti; un'altra nella documentazione; un'altra nelle prove.

Non abbiamo bisogno di affidarci a un'unica conversazione per conservare tutta la storia.

La conversazione può cambiare.

La documentazione rimane.

*Continua in: «Creare con l'IA: dal testo al progetto (3/4)».*

</div>
