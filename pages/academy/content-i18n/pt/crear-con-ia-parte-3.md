---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Criar com IA: do texto ao projeto (3/4)"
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

# Criar com IA: do texto ao projeto — parte 3 de 4

*Vem de: «Criar com IA: do texto ao projeto (2/4)».*

## Testar antes de seguir

Um erro comum consiste em construir muitas coisas antes de verificar se as primeiras funcionam.

É melhor utilizar ciclos curtos:

```text
construir
   ↓
testar
   ↓
observar
   ↓
corrigir
   ↓
testar novamente
```

Por exemplo:

> «Primeiro vamos fazer o botão funcionar.»

Depois:

> «Agora vamos fazer com que ele envie os dados.»

Depois:

> «Agora vamos mostrar a resposta.»

Depois:

> «Agora vamos acrescentar o tratamento de erros.»

Cada etapa acrescenta complexidade de maneira controlada.

## Os erros fazem parte do desenvolvimento

Quando aparece:

`404`

não significa simplesmente:

> «Algo deu errado.»

Significa que temos informação.

Podemos perguntar:

> «O que significa este 404 neste contexto?»

Se aparece:

`500`

podemos perguntar:

> «Que parte do servidor produziu este erro?»

Se aparece:

`SyntaxError`

podemos perguntar:

> «Que parte do código tem um problema de sintaxe?»

A IA pode nos ajudar a interpretar essas mensagens.

Mas devemos aprender a fornecer o contexto adequado:

1. o que estávamos tentando fazer;
2. que comando executamos;
3. o que aconteceu;
4. que erro apareceu;
5. que código está relacionado.

A qualidade da ajuda depende em grande medida da qualidade do contexto.

## Pedir código a uma IA de maneira útil

Um pedido vago pode produzir uma resposta vaga.

Em vez de:

> «Faça um aplicativo para mim.»

podemos dizer:

> «Quero construir um aplicativo web simples. O usuário deve poder carregar um documento, enviá-lo a um backend e receber uma resposta gerada por um modelo de IA. Primeiro quero definir a arquitetura. Não escreva código ainda.»

Depois:

> «Agora proponha a estrutura de arquivos.»

Depois:

> «Agora defina o contrato entre frontend e backend.»

Depois:

> «Agora gere somente o arquivo app.js.»

Depois:

> «Explique o que cada bloco faz antes de continuar.»

A IA deixa de ser apenas uma geradora.

Torna-se uma companheira de construção.

## O prompt como instrução de trabalho

Neste ponto podemos compreender melhor o que é um bom prompt.

Não é necessariamente uma frase engenhosa.

Pode ser um documento de trabalho.

Por exemplo:

```text
PAPEL:
Atue como desenvolvedor frontend.

OBJETIVO:
Implementar o botão "Aprofundar".

CONTEXTO:
O documento ativo já está carregado no aplicativo.

CONTRATO:
O backend recebe { text, userId }.

RESTRIÇÕES:
Não modificar o sistema de seleção de arquivos.

TAREFA:
Modificar unicamente archive.js.

RESULTADO ESPERADO:
Ao clicar em "Aprofundar", utilizar automaticamente
o documento atualmente carregado.

ANTES DE ESCREVER:
Explique o que você vai modificar.
```

Esse tipo de instrução reduz a ambiguidade.

A IA recebe:

- papel;
- objetivo;
- contexto;
- contrato;
- restrições;
- tarefa;
- resultado esperado.

Isso se parece muito mais com uma ordem de serviço do que com uma pergunta.

## Do projeto grande ao próximo passo

Um projeto pode ser enorme.

Mas a próxima ação pode ser pequena.

Podemos ter como objetivo:

> «Construir uma plataforma educacional.»

Mas o próximo passo pode ser:

> «Criar uma página que mostre o título do curso.»

Depois:

> «Acrescentar uma lista de documentos.»

Depois:

> «Permitir abrir um documento.»

Depois:

> «Acrescentar o botão Aprofundar.»

Depois:

> «Conectar o botão ao backend.»

O desenvolvimento aparece como uma sequência de pequenos passos.

Isso reduz a sensação de estar diante de uma montanha impossível.

## A IA pode construir, mas nós devemos conduzir

Uma IA pode escrever centenas de linhas de código em segundos.

Isso não significa que devamos pedi-las.

Às vezes a melhor instrução é:

> «Não escreva ainda. Ajude-me a pensar.»

Depois:

> «Agora proponha uma solução.»

Depois:

> «Agora divida-a em tarefas.»

Depois:

> «Vamos implementar somente a primeira.»

Essa ordem é importante.

A velocidade de geração da IA pode ser muito maior do que a nossa capacidade de compreender o que foi gerado.

Por isso devemos controlar a velocidade do processo.

## O tamanho da nossa compreensão

Existe uma regra pedagógica importante:

Não deveríamos avançar muito mais rápido do que conseguimos compreender.

Se uma IA gera 2.000 linhas de código e nós não sabemos o que elas fazem, produzimos código, mas não necessariamente aprendemos.

Por outro lado, se gera 50 linhas, nós as revisamos, as executamos, compreendemos a sua função e depois acrescentamos outras 50, o nosso conhecimento cresce junto com o projeto.

O objetivo não é apenas terminar.

É aprender a construir.

## Uma metodologia prática

Podemos resumir o processo de criação com IA em dez passos:

1. **Expressar.** Descreva a ideia em linguagem humana.
2. **Delimitar.** Defina que problema concreto você quer resolver.
3. **Decompor.** Divida o problema em funcionalidades pequenas.
4. **Projetar.** Peça à IA que proponha uma arquitetura.
5. **Contratar.** Defina como os diferentes componentes se comunicarão.
6. **Documentar.** Registre arquitetura, decisões e intenções importantes.
7. **Implementar.** Construa uma peça pequena.
8. **Testar.** Verifique que ela realmente funciona.
9. **Auditar.** Peça a outra IA que revise o resultado.
10. **Integrar.** Incorpore a peça ao sistema e continue.

Podemos representá-lo assim:

```text
ideia
 ↓
problema
 ↓
funcionalidade
 ↓
arquitetura
 ↓
contrato
 ↓
documentação
 ↓
código
 ↓
teste
 ↓
auditoria
 ↓
integração
 ↓
próxima funcionalidade
```

## Um exemplo completo

Imaginemos que queremos construir um pequeno aplicativo que permita conversar com um documento.

Começamos com uma ideia:

> «Quero poder fazer perguntas sobre um documento.»

Nós a convertemos em funcionalidades:

1. carregar documento;
2. mostrar documento;
3. escrever pergunta;
4. enviar pergunta;
5. receber resposta;
6. mostrar resposta.

Depois definimos componentes:

```text
navegador
    ↓
frontend
    ↓
backend
    ↓
modelo de IA
```

Definimos um contrato:

```json
{
  "document": "...",
  "question": "..."
}
```

e uma resposta:

```json
{
  "answer": "..."
}
```

Depois criamos a estrutura:

```text
document-chat/
├── index.html
├── styles.css
├── app.js
├── server.js
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Construímos primeiro a interface.

Nós a testamos.

Depois construímos o backend.

Nós o testamos.

Depois conectamos ambos.

Testamos novamente.

Por fim, conectamos o modelo de IA.

Cada passo produz algo observável.

Assim, uma ideia acaba se convertendo em um sistema.

*Continua em: «Criar com IA: do texto ao projeto (4/4)».*

</div>
