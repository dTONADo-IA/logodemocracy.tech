---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "6. Re Filosofo: tutor cognitivo per lo sviluppo del pensiero critico (1/2)"
tags:
  - rey-filosofo
  - pensamiento-critico
  - aprendizaje
  - metacognicion
  - zona-de-desarrollo-proximo
  - personalizacion
  - ciudadania
  - academia
  - inteligencia-artificial
---

<div align="justify">

# Re Filosofo: tutor cognitivo per lo sviluppo del pensiero critico

## Domanda centrale

Come può un'intelligenza artificiale aiutare una persona a comprendere meglio ciò che legge, senza pensare al posto suo e senza conservare su di lei cose che lei non possa vedere né discutere?

## Idea centrale

Il Re Filosofo è il **tutor cognitivo personalizzato** di LogoDemocracy. Accompagna la comprensione della lettura: aiuta a capire un testo, a individuare ciò che presuppone e a tornarci con una comprensione migliore. Si adatta alla persona a partire dall'evidenza che lei stessa produce leggendo, e non a partire da etichette.

La sua promessa è scritta nell'interfaccia stessa:

> evidenza → mappa di apprendimento → zona di sviluppo prossimale → adattamento

e l'adattamento deve poter essere **spiegato e tracciato**. Tutto ciò che il sistema crede su di te si può leggere, discutere e cancellare. Non è un voto: è un'ipotesi.

Il nome viene da Platone: ne *La Repubblica*, le città smetteranno di soffrire i loro mali quando governeranno i filosofi, o quando chi governa filosoferà davvero. LogoDemocracy esplora un'altra possibilità: che qualsiasi persona impari a pensare con quella cura. Per questo la schermata iniziale dice «Il Re Filosofo sei tu» e dichiara un'intenzione: *non vogliamo catturare la tua attenzione, vogliamo restituirtela*.

---

## 1. Che cos'è oggi e che cosa è proposta

**In funzione oggi (beta).**

- **Il tutor**, disponibile nell'Accademia (dove conosce il documento che leggi), nella pagina del Re Filosofo e da SOPHIA e LOGOS.
- **Cinque microtest** facoltativi che aprono il tuo profilo.
- **L'ipotesi di apprendimento:** si calcola con l'evidenza, si spiega a parole, si può contestare e si può cancellare.
- **La Biblioteca personale:** corsi di cinque documenti su ciò che vuoi imparare.
- **Quattro schede:** Home, Il mio profilo di apprendimento, La mia biblioteca e Il mio account.
- **Evidenza da altri moduli:** la matematica di Principia si aggiunge già alla tua ipotesi.

**Proposta, non ancora in funzione.**

- Verificare la comprensione rispetto alle idee chiave di ogni documento con una regola fissa. Oggi decide l'IA, e viene comunicato così.
- Fumetti: autori indipendenti e biblioteche aperte, letti nell'Accademia e collegati a questa stessa evidenza.
- Registrare se comprendi meglio con le immagini o con il testo.
- Che «In che cosa somiglia?» e gli altri moduli forniscano evidenza. Oggi non lo fanno.

## 2. Come conversa il tutor

Segue un contratto di risposta, che mira a produrre comprensione e non a esibire conoscenza:

- Spiega con chiarezza, con esempi quando aiutano, e non usa di norma il metodo socratico: se la domanda è diretta, risponde in modo diretto.
- Di norma risponde in due-cinque frasi brevi, e si dilunga solo se serve.
- **Non scrive codice.** Se glielo chiedono, rimanda a un altro strumento, anche se può aiutare a pensare il problema.
- Da SOPHIA conosce i punti di attenzione dell'analisi, ma non i suoi punteggi: il sistema elimina i campi di valutazione interna prima di darglieli. Da LOGOS sa che il suo compito è aiutare a comprendere un disaccordo e non a decidere chi ha ragione.

Ogni risposta può essere accompagnata da una spiegazione del **perché ti ha risposto così**, calcolata con regole e non con l'IA.

## 3. La scala di aiuto

Nell'Accademia, ogni domanda su un documento apre un **episodio di comprensione**, che termina quando spieghi l'idea con parole tue. Nel frattempo puoi chiedere aiuto per gradini, dal meno al più:

| Ciò che chiedi | Ciò che fa il tutor | Livello di aiuto |
|---|---|---|
| Spiegare con parole tue | Confronta la tua spiegazione con il testo | 0 |
| Una domanda o un indizio | Orienta senza dare la spiegazione completa | 1 |
| Un esempio, un confronto, l'idea generale o passo dopo passo | Sostiene senza risolvere tutto | 2 |
| «Spiegamelo per intero» | Dà la spiegazione completa | 3 |

Il livello dell'episodio è l'aiuto massimo che hai ricevuto prima di riuscire a spiegare l'idea. Lo calcola il server dal proprio registro, non il browser né il modello. Che il tutor decida se sei riuscito o no a spiegare (*riuscito, parziale, non riuscito*) è un'**inferenza dell'IA**, e così ti viene indicato.

Sotto «Verifica la tua comprensione», alla fine di ogni documento, puoi spiegare l'idea centrale con parole tue e inviarla al tutor; quel risultato si aggiunge alla tua ipotesi.

## 4. L'ipotesi di apprendimento

È il pezzo centrale. Si costruisce con tre tipi di evidenza: i **microtest** (che la aprono), ciò che accade nel **leggere con il tutor** (che la sostiene o la corregge) e ciò che **tu dici** su di essa. L'ipotesi non viene salvata: si ricalcola sempre dall'evidenza con un motore deterministico. La stessa evidenza produce sempre lo stesso risultato, e se cancelli evidenza, l'ipotesi cambia.

Ci sono due tipi di ipotesi:

**Di forma:** come affronti un contenuto. I microtest misurano tre dimensioni: come entri in un contenuto (esempio, principio, analogia o sequenza), come ricostruisci a che cosa serve una parte e come individui ciò che un ragionamento dà per presupposto. Il microtest propone; la pratica decide. Se i tuoi episodi di lettura riusciti indicano una forma di ingresso diversa da quella che hai segnato nel test, l'ipotesi passa a *in revisione*: **il tutor segue la pratica, non il questionario**.

**Di zona di sviluppo prossimale:** di quanto aiuto hai bisogno per spiegare un'idea. Ogni episodio chiuso ricade in una zona: *autonomia* (ci sei riuscito senza aiuto), *zona di sviluppo prossimale* (con aiuto di livello 1 o 2), *sostegno alto* (con aiuto completo) o *fuori portata* (non ci sei riuscito nemmeno con l'aiuto completo). Si calcola per documento e in modo globale, sugli ultimi risultati.

Gli stati sono parole, mai numeri: *iniziale, sostenuta, in revisione* e *contestata da te*. Ogni ipotesi porta il suo **perché** in un linguaggio semplice, con l'evidenza che la sostiene.

*Continua in: «Re Filosofo: tutor cognitivo per lo sviluppo del pensiero critico (2/2)».*

</div>
