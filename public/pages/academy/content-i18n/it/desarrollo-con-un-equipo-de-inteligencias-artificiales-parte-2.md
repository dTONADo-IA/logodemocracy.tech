---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Sviluppo con un team di intelligenze artificiali (2/4)"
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

# Sviluppo con un team di intelligenze artificiali — parte 2 di 4

*Segue da: «Sviluppo con un team di intelligenze artificiali (1/4)».*

## Il contratto tra intelligenze

Quando più intelligenze artificiali lavorano su uno stesso progetto compare un problema fondamentale:

hanno bisogno di condividere certe regole.

Un'IA può ricevere un'istruzione.

Un'altra può riceverne un'altra.

Una terza può interpretare il progetto in modo diverso.

Se ognuna intende il sistema in un modo diverso, possono cominciare a produrre codice incompatibile.

Qui compare il concetto di contratto.

Un contratto è un insieme di accordi che stabilisce come devono comportarsi le diverse parti di un sistema.

Può specificare:

- nomi;
- strutture;
- formati;
- input;
- output;
- responsabilità;
- versioni;
- interfacce;
- regole che non devono essere modificate.

Per esempio:

Il frontend invierà:

```json
{
  "text": "...",
  "userId": "..."
}
```

Il backend risponderà:

```json
{
  "summary": "...",
  "level": "low"
}
```

Finché tutte le parti rispettano questo accordo, possono comunicare.

Se un'intelligenza cambia:

`summary`

con:

`resumen`

senza aggiornare il resto del sistema, un'altra parte può smettere di funzionare.

Il problema non sta necessariamente nel codice.

Sta nel fatto che si è rotto il contratto.

## Il contratto permette ai codici di conversare

Possiamo pensare al contratto come a una lingua comune.

Immaginiamo due persone che devono lavorare insieme, ma ognuna utilizza parole diverse per riferirsi alle stesse cose.

Il coordinamento diventa difficile.

Nel software succede qualcosa di simile.

Un modulo può dire:

`userId`

e un altro aspettarsi:

`user_id`

Un modulo può restituire:

`report`

e un altro aspettarsi:

`result`

Un contratto stabilisce:

> «Comunicheremo così.»

Per questo, quando lavoriamo con più intelligenze artificiali, il contratto non è soltanto una questione tecnica.

È anche uno strumento cognitivo.

Permette di mantenere una rappresentazione comune del sistema.

## Il contratto come memoria esterna

Qui compare un'altra difficoltà fondamentale dell'intelligenza artificiale.

Le intelligenze artificiali hanno limiti rispetto al contesto che possono mantenere disponibile durante un'interazione.

Una conversazione può crescere.

Un progetto può contenere centinaia di file.

Una sessione può terminare.

Una nuova IA può cominciare a lavorare senza conoscere le decisioni precedenti.

Quando manca il contesto compare un rischio:

l'IA può cominciare a riempire gli spazi vuoti con supposizioni.

Può inventare:

- nomi di file;
- strutture;
- funzioni;
- endpoint;
- comportamenti;
- decisioni architetturali.

Non necessariamente perché stia cercando di ingannarci.

Semplicemente non dispone delle informazioni necessarie.

Per questo possiamo utilizzare documenti esterni come una forma di memoria del progetto.

Tra questi, il contratto occupa un posto centrale.

## La memoria di lavoro e il contesto

Possiamo immaginare che un'IA lavori con una determinata quantità di informazioni disponibili in ogni momento.

Se le mostriamo:

- l'obiettivo;
- l'architettura;
- il contratto;
- i file rilevanti;
- le decisioni precedenti;

la sua capacità di lavorare in modo coerente aumenta.

Se eliminiamo quel contesto, aumenta la possibilità che debba inferire cose che noi avevamo già deciso.

Per questo, una regola pratica è:

Se una decisione è importante, non fidarti del fatto che l'IA la ricorderà indefinitamente.

Scrivila.

Se una regola è importante:

trasformala in un documento.

Se una struttura deve essere mantenuta:

trasformala in un contratto.

Se una funzione ha un'intenzione specifica:

documenta quell'intenzione.

La documentazione diventa così una specie di memoria esterna del progetto.

## Anche i documenti fanno parte del sistema

Quando sviluppiamo un progetto con l'intelligenza artificiale, i documenti non sono necessariamente accessori.

Possono diventare parte dell'infrastruttura cognitiva dello sviluppo.

Possiamo avere, per esempio:

```text
/docs
   ├── arquitectura.md
   ├── contrato.md
   ├── decisiones.md
   ├── modulos.md
   ├── api.md
   └── instrucciones.md
```

Ogni documento può rispondere a una domanda diversa.

- **Architettura:** Come è costruito il sistema?
- **Contratto:** Come devono comunicare i suoi componenti?
- **Decisioni:** Perché è stata presa una determinata decisione?
- **Moduli:** Quale responsabilità ha ogni parte?
- **API:** Quali input e output esistono?
- **Istruzioni:** Che cosa deve fare la prossima persona o IA?

Questo permette a una nuova intelligenza artificiale di unirsi al progetto senza dover ricostruire tutta la sua storia da zero.

## Documentare l'intenzione del codice

Esiste un'altra forma di documentazione particolarmente importante.

Non dobbiamo spiegare soltanto:

> «Che cosa fa questo codice?»

Dobbiamo spiegare anche:

> «Perché esiste questo codice?»

Queste due domande non sono uguali.

Per esempio:

```js
if (user.isAuthenticated) {
    ...
}
```

Possiamo documentare che questo codice:

> «verifica se l'utente è autenticato.»

Ma può essere importante documentare anche:

> «Questa validazione esiste perché determinate funzioni devono essere disponibili soltanto per gli utenti autenticati.»

La seconda spiegazione contiene l'intenzione.

Questo è importante perché un'IA può osservare il codice e concludere che una parte sembra non necessaria.

Può allora eliminarla.

Ma se conosce l'intenzione, può comprendere che quella parte svolge una funzione deliberata.

## Il codice può sopravvivere; l'intenzione può scomparire

I progetti si evolvono.

Una persona scrive codice.

Poi un'altra persona lo modifica.

Poi un'IA lo rivede.

Poi un'altra IA ne fa il refactoring.

Con il tempo può succedere qualcosa di pericoloso:

il codice rimane, ma nessuno ricorda perché è stato progettato in quel modo.

Per questo è utile conservare tre livelli:

```text
Che cosa fa?
      ↓
Come lo fa?
      ↓
Perché lo fa?
```

Il primo livello descrive il comportamento.

Il secondo spiega l'implementazione.

Il terzo conserva l'intenzione.

Tutti e tre sono utili per lavorare con l'intelligenza artificiale.

## La documentazione riduce le allucinazioni

Quando un'IA non conosce qualcosa, può cercare di inferirlo.

Se noi le forniamo informazioni esplicite, riduciamo la necessità di inferenza.

Per esempio, invece di dire:

> «Modifica il sistema di autenticazione.»

possiamo fornirle:

```text
Contratto di autenticazione v1.2

1. L'utente si identifica tramite userId.
2. Il frontend non memorizza mai la password.
3. Il backend convalida la sessione.
4. L'endpoint /api/auth restituisce...
5. Non modificare questi nomi senza aggiornare il contratto.
```

L'IA ha allora meno spazio per inventare.

Questo non elimina completamente gli errori.

Ma cambia le condizioni in cui lavora.

La documentazione funziona come un vincolo sullo spazio delle interpretazioni possibili.

*Continua in: «Sviluppo con un team di intelligenze artificiali (3/4)».*

</div>
