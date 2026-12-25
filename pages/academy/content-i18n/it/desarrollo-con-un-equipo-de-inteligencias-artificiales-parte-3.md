---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Sviluppo con un team di intelligenze artificiali (3/4)"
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

# Sviluppo con un team di intelligenze artificiali — parte 3 di 4

*Segue da: «Sviluppo con un team di intelligenze artificiali (2/4)».*

## L'IA ha bisogno di contesto, ma il contesto deve essere organizzato

Non si tratta semplicemente di fornire all'IA enormi quantità di informazioni.

Più contesto non significa sempre un contesto migliore.

Un progetto può contenere migliaia di righe di codice.

Fornire tutto indiscriminatamente può rendere più difficile il compito.

Dobbiamo selezionare:

- che cosa deve sapere;
- che cosa non ha bisogno di sapere;
- quale file deve modificare;
- quale contratto deve rispettare;
- quale comportamento non deve cambiare.

Per questo possiamo pensare al contesto come a uno strumento di progettazione.

La domanda non è:

> «Come le do tutte le informazioni?»

Ma:

> «Quali sono le informazioni minime necessarie perché possa prendere una buona decisione?»

## Il protocollo di collaborazione

Possiamo trasformare tutto questo in una procedura.

1. **Definire l'obiettivo.** L'umanista spiega che cosa vuole ottenere.
2. **Consultare il capo progetto.** L'IA analizza il problema e propone una soluzione.
3. **Stabilire o aggiornare il contratto.** Si definiscono le regole che le diverse parti dovranno rispettare.
4. **Preparare il contesto.** Si forniscono all'IA:
    - obiettivo;
    - architettura rilevante;
    - contratto;
    - file necessari;
    - vincoli;
    - decisioni precedenti.
5. **Generare istruzioni tecniche.** Il capo progetto produce istruzioni concrete per lo sviluppatore.
6. **Implementare.** Lo sviluppatore modifica il codice.
7. **Sottoporre ad audit.** Un'altra IA rivede l'implementazione.
8. **Valutare la sufficienza.** Un'IA indipendente determina se le osservazioni emerse richiedono un'azione immediata.
9. **Provare.** Il sistema viene eseguito.
10. **Documentare.** Le decisioni importanti vengono incorporate nei documenti del progetto.
11. **Continuare.** Il progetto avanza verso il problema successivo.

Possiamo rappresentarlo così:

```text
intenzione umana
       ↓
capo progetto
       ↓
contratto + istruzioni
       ↓
sviluppatore
       ↓
codice
       ↓
auditor
       ↓
valutatore di sufficienza
       ↓
test
       ↓
documentazione
       ↓
nuovo contesto
       ↓
ciclo successivo
```

## L'umanista come direttore del sistema

Questa metodologia cambia profondamente il ruolo dell'utente.

L'umanista non diventa necessariamente il programmatore principale.

Può diventare il direttore del processo di costruzione.

La sua responsabilità consiste nel tenere vive domande come:

- Che cosa stiamo cercando di risolvere?
- Perché lo stiamo facendo?
- Quale parte del sistema stiamo modificando?
- Quale contratto dobbiamo rispettare?
- Che cosa potrebbe rompersi?
- Come sappiamo che funziona?
- Quale problema viene dopo?

L'IA apporta capacità tecniche.

L'essere umano apporta:

- scopo;
- giudizio;
- contesto;
- priorità;
- valori;
- decisioni.

La collaborazione funziona quando queste capacità si completano a vicenda.

## Verificare non significa diffidare di tutto

Sottoporre ad audit un'intelligenza artificiale non significa dare per scontato che tutto ciò che produce sia sbagliato.

Significa riconoscere che può sbagliare.

Un'IA può:

- interpretare male un'istruzione;
- inventare una funzione;
- utilizzare un'API in modo scorretto;
- modificare un file sbagliato;
- rompere una dipendenza;
- dimenticare un vincolo;
- dare per scontata una decisione che non abbiamo mai preso.

Per questo abbiamo bisogno di verifica.

Ma non dobbiamo nemmeno cadere nell'estremo opposto:

rivedere all'infinito ogni dettaglio fino a impedire che il progetto vada avanti.

L'audit deve essere subordinato all'obiettivo.

## Il criterio di sufficienza

Una domanda particolarmente utile durante lo sviluppo è:

> «Che cosa dobbiamo dimostrare prima di continuare?»

Supponiamo di stare costruendo una funzione.

Possiamo stabilire:

Criteri per continuare:

- ✓ la funzione raggiunge l'obiettivo;
- ✓ non rompe le funzioni esistenti;
- ✓ rispetta il contratto;
- ✓ supera i test;
- ✓ non introduce un problema di sicurezza evidente.

Se queste condizioni sono soddisfatte, possiamo continuare.

Sarà sempre possibile trovare un ulteriore miglioramento.

Ma migliorare non è lo stesso che aver bisogno di correggere.

Lo sviluppo richiede di imparare a distinguere i due casi.

## Intelligenze diverse, prospettive diverse

Uno dei vantaggi di utilizzare più IA è che possiamo chiedere loro di osservare lo stesso problema da prospettive diverse.

Per esempio:

- **IA architetto:** «Questa soluzione è coerente con l'architettura?»
- **IA sviluppatrice:** «Come implementiamo questa soluzione?»
- **IA auditor:** «Quali problemi ha questa implementazione?»
- **IA di sicurezza:** «Quali vulnerabilità potrebbe introdurre?»
- **IA di esperienza utente:** «Quali problemi potrebbe incontrare l'utente?»
- **IA di sufficienza:** «Qualcuno di questi problemi impedisce di continuare?»

Non abbiamo bisogno di utilizzarle sempre tutte.

L'importante è comprendere il principio:

una stessa soluzione può essere valutata secondo criteri diversi.

## L'intelligenza artificiale come team

Questo permette di immaginare un nuovo modo di sviluppare.

Invece di:

umano → IA → codice

possiamo costruire:

```text
                           ┌── IA architetta
                           │
essere umano → obiettivo   ├── IA sviluppatrice
                           │
                           ├── IA auditor
                           │
                           └── IA valutatrice
```

L'umanista coordina.

Le intelligenze artificiali svolgono funzioni diverse.

I contratti mantengono la coerenza.

I documenti mantengono la memoria.

I test permettono di verificare il risultato.

La combinazione produce un sistema di lavoro.

## L'errore più pericoloso: dimenticare come si è arrivati fin qui

Quando lavoriamo in modo iterativo con l'IA può comparire un fenomeno strano.

L'IA modifica qualcosa.

Poi un'altra IA modifica qualcos'altro.

Poi noi chiediamo una nuova funzione.

Poi compare un errore.

E nessuno ricorda esattamente perché una determinata parte del sistema funziona in quel modo.

Per questo è importante conservare le decisioni rilevanti.

Un documento delle decisioni può registrare:

```text
Decisione #07

Data:
2026-03-12

Problema:
L'applicazione aveva bisogno di sapere quale documento inviare all'assistente.

Decisione:
Usare per impostazione predefinita il documento che l'utente ha aperto.

Motivo:
Evitare che l'utente debba selezionarlo di nuovo.

Non modificare:
La selezione manuale, che resta disponibile per altri flussi.
```

Questo può sembrare burocratico.

Ma quando il progetto cresce, diventa memoria.

## La documentazione come ponte tra intelligenze

Quando una nuova IA entra nel progetto, non abbiamo bisogno di raccontarle tutta la storia in modo improvvisato.

Possiamo fornirle:

1. arquitectura.md
2. contrato.md
3. decisiones.md
4. modulo rilevante
5. compito attuale

La documentazione diventa allora un ponte tra agenti diversi.

Un'intelligenza artificiale può terminare un compito.

Un'altra può continuarlo.

Il progetto mantiene la continuità anche se cambia l'agente.

Questo è particolarmente importante quando lavoriamo con servizi gratuiti o con sessioni che hanno limiti di contesto.

*Continua in: «Sviluppo con un team di intelligenze artificiali (4/4)».*

</div>
