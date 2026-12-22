---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Criar seu primeiro projeto com inteligência artificial (1/4)"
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

# Criar seu primeiro projeto com inteligência artificial

### Ideia central

Você não precisa aprender primeiro tudo o que é necessário para desenvolver software.

Pode começar com uma ideia e aprender, passo a passo, as ferramentas de que precisa para transformá-la em algo que funciona.

Este exercício propõe fazer exatamente isso:

> **Construir e publicar um site utilizando inteligência artificial como copiloto.**

Durante o processo, você aprenderá a utilizar um terminal, criar arquivos, escrever código, utilizar o Git, guardar versões no GitHub, implantar um aplicativo no Render, conectá-lo a uma API de inteligência artificial e utilizar serviços do Google Cloud.

Mas essas ferramentas não serão o objetivo principal.

O objetivo será **construir algo**.

A tecnologia aparecerá no caminho porque você precisa dela para avançar.

---

## O desafio

Imagine que você tem uma ideia para uma ferramenta digital.

Pode ser algo muito simples:

- uma ferramenta educacional;
- uma calculadora;
- um pequeno jogo;
- um formulário;
- uma ferramenta para estudar;
- um gerador de textos;
- um aplicativo para resolver um problema cotidiano;
- uma ferramenta para organizar informações;
- uma interface para conversar com uma inteligência artificial.

Não importa muito qual seja a ideia.

O importante é que ela tenha uma característica:

> **deve poder se transformar progressivamente em um aplicativo que funcione.**

Não vamos começar aprendendo programação.

Vamos começar nos perguntando:

> **O que quero construir?**

E depois iremos aprendendo o necessário para construí-lo.

---

## Uma oportunidade para experimentar

Desenvolver tecnologia pode implicar custos.

Precisamos de servidores, armazenamento, processamento, APIs e, quando utilizamos inteligência artificial, acesso a modelos que exigem infraestrutura computacional.

O Google Cloud dispõe de programas de crédito promocional para novos usuários e projetos elegíveis. Quando uma conta dispõe de créditos, eles podem ser utilizados para experimentar determinados serviços de infraestrutura e de inteligência artificial sem ter de assumir imediatamente todo o custo de utilização.

As condições dessas promoções podem mudar e dependem da conta e do programa vigente.

Por isso, antes de começar, revise as condições atuais da sua conta.

A ideia deste exercício é aproveitar essa oportunidade para fazer algo concreto:

> **utilizar infraestrutura real para desenvolver e publicar seu primeiro aplicativo com a ajuda de inteligência artificial.**

Não se trata apenas de experimentar uma IA.

Trata-se de descobrir que você pode passar de:

**uma ideia**

a

**um projeto**

e finalmente a

**um aplicativo acessível pela Internet.**

---

## Como vamos trabalhar

Durante todo o exercício utilizaremos inteligência artificial como copiloto.

Isso significa que não esperamos que a pessoa conheça previamente todas as ferramentas.

Quando aparecer algo que não compreendemos, podemos perguntar.

Quando aparecer um erro, podemos investigá-lo.

Quando precisarmos de um comando, podemos solicitá-lo.

Quando precisarmos compreender um arquivo, podemos pedir uma explicação.

Quando precisarmos implementar uma função, podemos solicitar ajuda.

Mas existe uma regra fundamental:

> **A inteligência artificial pode nos ajudar a construir. Nós continuamos sendo responsáveis por compreender o que estamos construindo.**

Por isso trabalharemos de maneira progressiva.

Cada passo terá:

1. uma meta;
2. ações concretas;
3. um resultado observável;
4. um prompt para trabalhar com inteligência artificial.

---

## Passo 1 — Decida o que você quer construir

### Objetivo

Transformar uma ideia geral em uma primeira descrição de um aplicativo.

Ainda não precisamos saber como programá-lo.

Precisamos saber o que queremos que ele faça.

### Ações

1. Escolha um problema simples que você queira resolver.
2. Imagine um aplicativo que possa ajudar a resolvê-lo.
3. Descreva o que ele deveria poder fazer.
4. Decida quem utilizaria esse aplicativo.
5. Escreva uma descrição breve da sua ideia.

Por exemplo:

> Quero criar uma página que permita a um estudante inserir um conceito e receber uma explicação simples acompanhada de exemplos.

Ainda não sabemos como fazer isso.

Não importa.

Temos algo muito mais importante:

**uma intenção.**

### Prompt de aprendizagem

```text
Quero desenvolver meu primeiro projeto tecnológico utilizando inteligência artificial como copiloto.

Minha ideia é:

[ESCREVA AQUI A SUA IDEIA]

Atue como chefe de projeto e me ajude a transformar esta ideia em uma especificação inicial muito simples.

Não escreva código ainda.

Ajude-me a identificar:

1. qual é o problema que quero resolver;
2. quem utilizaria o aplicativo;
3. o que ele deveria poder fazer;
4. qual seria a funcionalidade mínima que permitiria considerar que o projeto funciona;
5. o que poderíamos acrescentar posteriormente.

Estou aprendendo desenvolvimento tecnológico e não sou programador profissional.

Explique-me os conceitos técnicos quando aparecerem e evite pressupor conhecimentos que ainda não tenho.
```

### Resultado

Ao terminar este passo, você deveria ter uma descrição clara do seu projeto.

Você ainda não programou.

Mas já começou a desenvolver.

---

## Passo 2 — Abra seu espaço de desenvolvimento com o Termux

### Objetivo

Aprender a interagir diretamente com o sistema por meio de um terminal.

Você não precisa memorizar muitos comandos.

Precisa começar a compreender o que está fazendo.

### Ações

Abra o Termux e aprenda a realizar algumas operações básicas. Se você ainda não o tem, convém instalá-lo a partir do F-Droid ou do GitHub, que são as fontes recomendadas pelo próprio projeto; a versão do Google Play tem limitações e não pode ser misturada com a do F-Droid.

As operações são:

- verificar onde você está;
- listar arquivos;
- criar uma pasta;
- entrar em uma pasta;
- voltar à pasta anterior;
- criar arquivos;
- consultar informações.

Por exemplo:

```text
pwd
```

permite saber onde estamos.

```text
ls
```

permite observar o que existe no lugar atual.

```text
mkdir mi-proyecto
```

cria uma pasta.

```text
cd mi-proyecto
```

entra nela.

O terminal deixa de ser uma tela misteriosa.

Começa a se tornar nosso espaço de trabalho.

### Prompt de aprendizagem

```text
Quero aprender a utilizar o Termux como espaço de desenvolvimento.

Atue como meu professor de terminal.

Estou começando do zero e quero aprender fazendo.

Preciso criar uma pasta para meu primeiro projeto e aprender a:

1. saber onde estou;
2. listar arquivos;
3. criar uma pasta;
4. entrar em uma pasta;
5. sair de uma pasta;
6. criar arquivos;
7. consultar informações básicas.

Dê-me os comandos um por um.

Depois de cada comando, explique-me brevemente:

· o que ele faz;
· o que deveria aparecer;
· o que significa o resultado.

Não me entregue todos os comandos de uma só vez. Quero avançar passo a passo e conferir cada resultado antes de continuar.
```

### Resultado

Agora você tem uma pasta que representa fisicamente seu projeto.

A ideia começa a ter uma existência concreta.

---

*Continua em: «Criar seu primeiro projeto com inteligência artificial (2/4)».*

</div>
