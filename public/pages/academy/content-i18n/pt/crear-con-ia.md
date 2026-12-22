---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Criar com IA: do texto ao projeto (1/4)"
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

# Criar com IA: do texto ao projeto

## Pergunta central

Como podemos transformar uma ideia expressa em linguagem humana em um projeto tecnológico real utilizando inteligência artificial?

## Ideia central

Criar com inteligência artificial não consiste simplesmente em pedir a uma IA que escreva código.

Entre uma ideia e um aplicativo funcionando existe uma cadeia de transformações.

Uma pessoa pode começar dizendo:

> «Quero criar uma ferramenta que ajude as pessoas a aprender.»

Mas um aplicativo precisa de algo muito mais concreto.

Precisa de:

- objetivos;
- funcionalidades;
- dados;
- arquivos;
- algoritmos;
- código;
- interfaces;
- serviços;
- testes;
- documentação;
- infraestrutura.

A inteligência artificial pode nos ajudar a percorrer esse caminho.

Mas, para isso, precisamos aprender a transformar progressivamente uma ideia abstrata em instruções concretas, depois em código e finalmente em um sistema que possa ser executado por um computador.

Podemos representar o processo assim:

```text
ideia
  ↓
problema
  ↓
funcionalidades
  ↓
design
  ↓
algoritmos
  ↓
código
  ↓
teste
  ↓
correção
  ↓
integração
  ↓
aplicativo
```

A ideia fundamental é simples:

Criar com IA significa aprender a traduzir progressivamente uma intenção humana em um sistema que uma máquina possa executar.

## Da ideia ao problema

Uma das primeiras dificuldades ao desenvolver é que normalmente começamos com uma ideia grande demais.

Por exemplo:

> «Quero criar uma plataforma educacional com inteligência artificial.»

Isso ainda não é uma especificação técnica.

Precisamos começar a perguntar:

- Que problema queremos resolver?
- Para quem?
- O que o usuário deveria poder fazer?
- O que deveria acontecer quando o usuário realiza determinada ação?
- De que informações o sistema precisa?
- Que resultado esperamos obter?

A IA pode nos ajudar a transformar uma ideia geral em perguntas mais concretas.

Por exemplo:

```text
Ideia:
criar uma plataforma educacional.

Problema:
os usuários precisam aprender conceitos
complexos de maneira personalizada.

Função:
o usuário pode selecionar um documento.

Ação:
o sistema analisa o documento.

Resultado:
o tutor gera uma pergunta adaptada
ao nível do usuário.
```

A ideia começa a se converter em comportamento.

## Um aplicativo é um conjunto de comportamentos

Quando utilizamos um aplicativo, normalmente vemos uma interface.

- Um botão.
- Uma tela.
- Um formulário.
- Um menu.

Mas por trás de cada elemento existe algum comportamento.

Se pressionamos:

`[Enviar]`

podem acontecer muitas coisas.

O navegador pode:

- recolher os dados;
- transformá-los;
- enviá-los ao servidor;
- esperar uma resposta;
- receber informações;
- processá-las;
- mostrá-las ao usuário.

Por isso um aplicativo pode ser entendido como um conjunto de comportamentos coordenados.

Podemos começar a pensar:

> «O que deveria acontecer?»

antes de pensar:

> «Que código preciso escrever?»

Essa diferença é fundamental.

## O que é um algoritmo?

Antes do código aparece outro conceito importante:

o algoritmo.

Um algoritmo é uma sequência definida de passos para resolver um problema ou produzir um resultado.

Não precisamos começar com matemática complexa.

Podemos pensar em uma receita.

Por exemplo:

1. Receber um número.
2. Verificar se é maior que 10.
3. Se for maior que 10, mostrar "alto".
4. Se não, mostrar "baixo".

Isso já descreve um algoritmo.

O algoritmo expressa a lógica.

O código expressa essa lógica em uma linguagem que o computador pode executar.

Por isso podemos distinguir:

```text
problema
   ↓
algoritmo
   ↓
código
   ↓
execução
```

A inteligência artificial pode nos ajudar a passar de um nível ao seguinte.

## O algoritmo não é o código

Essa distinção é especialmente importante para um humanista.

Podemos explicar uma solução sem saber programá-la.

Por exemplo:

> «Preciso que o sistema receba uma lista de documentos, ordene-os por data e mostre primeiro os mais recentes.»

Isso contém uma lógica.

A IA pode nos ajudar a convertê-la em um algoritmo:

1. Receber os documentos.
2. Obter a data de cada documento.
3. Comparar as datas.
4. Ordenar da maior para a menor.
5. Mostrar os documentos.

Depois pode converter esse algoritmo em código.

Por exemplo:

```js
documents.sort((a, b) => b.date - a.date);
```

O código é a implementação concreta de uma lógica.

Compreender essa diferença permite conversar com uma IA mesmo antes de saber programar.

## O código é uma forma de dar instruções

Podemos pensar o código como uma linguagem por meio da qual expressamos instruções que um computador pode executar.

Por exemplo:

```js
const nombre = "Ana";
console.log(nombre);
```

Aqui estamos dizendo, aproximadamente:

> «Guarde o texto "Ana" em uma variável chamada nome e depois mostre-o.»

O código não é mágica.

É uma forma estruturada de expressar operações.

Essa ideia é importante porque permite mudar a nossa relação psicológica com a programação.

Não precisamos começar pensando:

> «Tenho de aprender um idioma completamente desconhecido.»

Podemos começar pensando:

> «Tenho de aprender a expressar determinadas instruções de maneira que o computador possa executá-las.»

A inteligência artificial pode nos ajudar com essa tradução.

## Falar com a IA antes de escrever código

Uma das melhores práticas para começar um desenvolvimento consiste em não pedir imediatamente:

> «Escreva o código.»

É preferível começar pedindo:

> «Ajude-me a projetar a solução.»

Podemos pedir à IA que nos ajude a identificar:

- o problema;
- as funcionalidades;
- os componentes;
- os dados necessários;
- os algoritmos;
- os arquivos;
- as dependências;
- os testes.

Isso permite construir primeiro um mapa.

Depois podemos pedir:

> «Agora transforme esta solução em instruções técnicas.»

E somente depois:

> «Implemente estas instruções.»

O processo passa a ser:

```text
ideia
 ↓
conversa
 ↓
design
 ↓
instruções
 ↓
código
```

Isso reduz consideravelmente a possibilidade de construir algo que não sabemos por que existe.

## Do texto aos arquivos

Uma ideia começa sendo texto.

Mas um projeto precisa de estrutura.

Por exemplo:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
├── README.md
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Cada arquivo cumpre uma função.

Podemos pedir a uma IA:

> «A partir desta especificação, proponha uma estrutura inicial de arquivos.»

A IA pode nos ajudar a projetar essa estrutura.

Depois podemos construir cada peça progressivamente.

Isto é importante:

Não precisamos construir todo o projeto de uma só vez.

Podemos construí-lo por peças.

*Continua em: «Criar com IA: do texto ao projeto (2/4)».*

</div>
