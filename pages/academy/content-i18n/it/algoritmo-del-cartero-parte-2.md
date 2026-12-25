---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "4. L'algoritmo del postino (2/5)"
tags:
- alfabetizacion-digital
- inteligencia-artificial
- metodologia
- algoritmo-del-cartero
- cognicion-distribuida
- zona-de-desarrollo-proximo
- pensamiento-critico
- agentes
- humanidades-digitales
---

<div align="justify">

# L'algoritmo del postino — parte 2 di 5

*Segue da: «L'algoritmo del postino (1/5)».*

## 4. Componenti e architettura funzionale

Il metodo si compone di quattro elementi. I primi tre sono i luoghi in cui accade qualcosa; il quarto è ciò che si muove tra di essi.

| Componente | Che cos'è | Che cosa apporta | Che cosa non può fare da solo |
| --- | --- | --- | --- |
| Il postino | La persona che opera il metodo | Problema, giudizio, esecuzione, decisione | Garantire la correttezza tecnica di ciò che non padroneggia |
| Gli agenti | Sistemi di IA con funzioni diverse | Proposte, implementazione, verifica critica, ricerca, spiegazione | Verificare nel mondo reale; assumersi responsabilità |
| Gli ambienti | Terminali, browser, piattaforme, organizzazioni | Risultati osservabili e verificabili | Decidere che cosa fare con ciò che si è osservato |
| I messaggi | Domande, istruzioni, ipotesi, codice, evidenze, correzioni | Ciò che circola | Preservare il proprio senso senza un portatore attento |

**Il postino.** È l'operatore centrale. Individua il problema, riconosce di quali capacità ha bisogno, distribuisce compiti, trasporta istruzioni e risposte, esegue ciò che richiede intervento umano, raccoglie evidenze, rileva contraddizioni, decide quali informazioni tornano a ciascun agente e giudica quando continuare o terminare. Non deve essere esperto della materia, ma deve conservare orientamento, giudizio critico e responsabilità.

**Gli agenti.** Possono avere ruoli differenziati: un'IA concettuale che formula soluzioni, una tecnica che le implementa, una revisora che le esamina, una ricercatrice che apporta informazioni, una pedagogica che traduce ciò che è complesso. I ruoli non richiedono sistemi diversi: una stessa IA può svolgerne più d'uno. Separarli può, tuttavia, favorire l'individuazione degli errori, perché ogni prospettiva si forma senza aver prodotto il risultato che esamina (vedi la sezione 10 sui limiti di questo vantaggio).

**Gli ambienti di esecuzione.** Sono gli spazi in cui un'istruzione si converte in azione e smette di essere testo: un terminale, un browser, un'applicazione, un'organizzazione. La loro funzione epistemica è essenziale. Un ambiente è l'unico componente che può dire, in modo indipendente dai modelli, se qualcosa funziona.

**I messaggi.** È importante distinguere quattro operazioni che spesso si confondono: **trasportare** un messaggio, **trasformarlo**, **eseguirlo** e **produrre un risultato**. Trasportare non è produrre conoscenza. Se il postino si limita a copiare e incollare, non c'è metodo, c'è un canale. Il metodo esiste quando tra il trasporto e l'esecuzione interviene un giudizio.

## 5. Funzionamento: circolazione, esecuzione, ritorno e iterazione

La logica generale si vede con chiarezza nello sviluppo di un sistema informatico:

1. Una persona pone un problema che non sa risolvere da sola.
2. Un'IA propone un'architettura o una soluzione.
3. Il postino trasporta le istruzioni nell'ambiente di esecuzione.
4. Il sistema produce un risultato.
5. Il postino raccoglie il risultato e le evidenze.
6. Un'altra IA esamina il risultato da una prospettiva diversa.
7. L'IA revisora individua errori, contraddizioni o miglioramenti.
8. Il postino trasporta quelle osservazioni all'IA costruttrice.
9. Si producono nuove proposte ed esecuzioni.
10. Il ciclo continua fino a raggiungere un risultato soddisfacente, verificabile e accettato dal responsabile umano.

Questa sequenza è una rappresentazione della logica generale, non una ricetta rigida. Nella pratica il processo non è lineare: ha iterazioni, ramificazioni, ritorni, interazioni tra più agenti, trasformazioni delle istruzioni e decisioni umane che modificano il percorso. Un errore scoperto al passo 5 può riportare il processo al passo 1, e una revisione può aprire due linee di lavoro parallele.

Ciò che dà struttura al processo non è l'ordine dei passi ma tre condizioni che si ripetono a ogni giro: che ci sia **confronto** (una prospettiva diversa), che ci sia **evidenza** (un risultato osservato in un ambiente) e che ci sia **decisione umana** (qualcuno responsabile di proseguire o fermarsi).

## 6. L'ampliamento delle capacità cognitive individuali

La virtù centrale del metodo è che permette a una persona di partecipare alla risoluzione di problemi che inizialmente superano le sue conoscenze, abilità o capacità tecniche. Non ha bisogno di acquisire prima tutte le competenze che il progetto richiede. Può organizzare un sistema di collaborazione in cui altre intelligenze apportino ciò che le manca.

Questo modifica il rapporto abituale tra conoscenza e azione. Nel modello convenzionale, una persona impara prima una disciplina e poi interviene nei suoi problemi: **prima sapere, poi fare**. Con l'algoritmo del postino può cominciare a intervenire organizzando capacità esterne mentre sviluppa a poco a poco la propria comprensione: **fare organizzando, e sapere man mano che si fa**.

Il metodo non elimina la necessità di imparare. Ciò che propone è trasformare la risoluzione del problema nel processo di apprendimento. Questa trasformazione non è automatica: dipende dal fatto che la persona chieda, verifichi e domandi spiegazioni. Se il postino si limita a eseguire, ottiene risultati senza comprensione, e allora il metodo amplia la sua portata ma non la sua conoscenza.

**Che cosa si amplia e che cosa no.** Conviene separare due cose che il linguaggio corrente mescola:

- **Ampliamento della portata:** ciò che la persona può ottenere con un sostegno. È osservabile: il sistema si costruisce oppure no.
- **Ampliamento della comprensione:** ciò che la persona capisce e potrebbe fare senza sostegno. È un'ipotesi che va messa alla prova, per esempio chiedendole di spiegare o modificare senza aiuto ciò che ha costruito.

Il metodo poggia senza dubbio sulla prima. La seconda è la sua promessa più preziosa e la meno dimostrata.

**Dialogo con altre idee.** La proposta entra in risonanza con varie tradizioni, senza derivare da nessuna:

- La **mente estesa** sostiene che certi processi cognitivi si appoggiano a risorse esterne che funzionano come parte del sistema che pensa (Clark e Chalmers, 1998).
- La **cognizione distribuita** studia come la conoscenza e il calcolo si ripartiscono tra persone, strumenti e ambienti, con la squadra di navigazione di una nave come caso classico (Hutchins, 1995).
- L'**ampliamento dell'intelletto umano** (*augmenting human intellect*) propone di progettare sistemi in cui esseri umani e strumenti formino un'unità di lavoro più capace (Engelbart, 1962).

La differenza rilevante è che qui i componenti che apportano capacità sono agenti che generano linguaggio e ragionano in modo approssimativo, non strumenti passivi. È questa differenza ad aprire le possibilità e anche i rischi.

*Continua in: «L'algoritmo del postino (3/5)».*

</div>
