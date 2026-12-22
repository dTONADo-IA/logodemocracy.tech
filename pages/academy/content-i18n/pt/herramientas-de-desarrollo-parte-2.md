---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Ferramentas de Desenvolvimento (2/3)"
tags:
- alfabetizacion-digital
- desarrollo
- terminal
- termux
- github
- render
- cli
- herramientas
- humanidades-digitales
---

<div align="justify">

# Ferramentas de Desenvolvimento — parte 2 de 3

*Vem de: «Ferramentas de Desenvolvimento (1/3)».*

## A nuvem não é mágica

Quando ouvimos expressões como:

> «Está na nuvem.»

parece que os nossos arquivos simplesmente desapareceram em algum lugar abstrato.

Mas não.

A nuvem continua sendo infraestrutura informática.

São computadores. Servidores. Redes. Sistemas de armazenamento. Serviços.

A diferença fundamental é que não são necessariamente computadores que nós possuímos fisicamente.

Compreender isso ajuda a eliminar parte do mistério que cerca o desenvolvimento moderno.

## Render: converter código em um aplicativo acessível

Podemos ter um projeto funcionando no nosso dispositivo.

Mas isso não significa que outra pessoa possa acessá-lo pela Internet.

Para isso precisamos implantá-lo.

Plataformas como Render ou Vercel permitem conectar o nosso projeto a uma infraestrutura que pode executar o nosso aplicativo e torná-lo acessível pela Internet.

Podemos imaginar o processo:

```text
código
  ↓
GitHub
  ↓
Render
  ↓
servidor
  ↓
Internet
  ↓
usuário
```

Isso representa um salto conceitual importante.

O nosso código deixa de existir somente no nosso dispositivo.

Começa a existir como um serviço que outras pessoas podem utilizar.

## O servidor

Um servidor não é uma espécie de computador completamente diferente.

É, fundamentalmente, um computador que está disponível para atender solicitações.

Quando alguém visita uma página web, o seu dispositivo faz uma solicitação.

Um servidor recebe essa solicitação.

Processa algo.

E devolve uma resposta.

Podemos simplificar assim:

```text
usuário
   ↓
solicitação
   ↓
servidor
   ↓
processamento
   ↓
resposta
   ↓
usuário
```

Compreender esse ciclo é uma das primeiras grandes portas para o desenvolvimento web.

## CLI: falar com os serviços

CLI significa Command Line Interface, ou interface de linha de comando.

Muitas plataformas tecnológicas fornecem ferramentas CLI.

### CLI como linguagem de intermediação

Uma das consequências mais importantes das interfaces de linha de comando é que elas permitem reduzir a dependência de interfaces gráficas complexas.

Uma plataforma como o Google Cloud pode conter centenas de opções, menus e configurações. Um banco de dados pode ter uma interface própria. Um serviço pode exigir aprender uma plataforma completa antes de poder utilizá-lo.

A CLI permite outra estratégia.

Podemos perguntar a uma inteligência artificial:

> «Quero realizar X. Estou utilizando este serviço. Que comando preciso executar?»

A IA pode nos ajudar a transformar a nossa intenção em uma instrução executável.

Dessa maneira, a pessoa não precisa começar aprendendo toda a interface da plataforma. Pode começar pelo problema que quer resolver.

A IA funciona então como uma camada de tradução entre a linguagem humana e a linguagem operacional das ferramentas digitais.

O processo pode se repetir:

```text
intenção → IA → comando → execução → resultado → interpretação → próximo comando
```

Isso permite aprender enquanto se constrói.

Isso permite fazer pelo terminal coisas que também poderíamos fazer por meio de uma interface gráfica.

Por exemplo:

`gcloud ...`

permite interagir com o Google Cloud por meio de comandos.

Isso pode ser utilizado para:

- configurar projetos;
- autenticar contas;
- administrar serviços;
- consultar recursos;
- implantar aplicativos;
- trabalhar com APIs;
- configurar determinados serviços de inteligência artificial.

A vantagem é que começamos a compreender que muitas das ações que parecem «mágicas» dentro de uma plataforma web são simplesmente instruções que podemos executar de maneira explícita.

## Google Cloud e as credenciais

Quando trabalhamos com inteligência artificial por meio de serviços na nuvem, aparece outro conceito fundamental:

as credenciais.

Um serviço precisa saber quem está realizando uma determinada operação e que permissões tem.

Por isso podemos encontrar:

- projetos;
- contas;
- autenticação;
- permissões;
- chaves;
- APIs;
- cotas;
- faturamento.

Por exemplo, para utilizar determinados serviços do Google Cloud, podemos precisar configurar um projeto e habilitar as APIs correspondentes.

O terminal permite realizar muitas dessas operações por meio de ferramentas CLI.

Isso pode parecer complexo no começo.

Mas por trás existe uma ideia simples:

um serviço precisa saber quem você é, o que quer utilizar e se tem autorização para isso.

## O crédito e o custo

Trabalhar com serviços de inteligência artificial também introduz uma dimensão que um humanista deve compreender:

a infraestrutura tem custos.

Um aplicativo pode utilizar:

- processamento;
- armazenamento;
- tráfego;
- modelos de inteligência artificial;
- bancos de dados;
- servidores.

Por isso é importante distinguir entre:

ter acesso a uma ferramenta e poder utilizá-la indefinidamente sem custo.

Os créditos promocionais, as cotas gratuitas e os planos sem custo podem ser muito úteis para aprender e experimentar.

Mas fazem parte de um sistema econômico.

Compreendê-lo também é alfabetização digital.

## As variáveis de ambiente

Quando um aplicativo precisa de uma senha, uma chave de API ou uma credencial, não deveríamos escrevê-la diretamente dentro do código.

Podemos utilizar variáveis de ambiente.

Por exemplo:

`API_KEY=...`

A ideia fundamental é separar:

o código dos segredos necessários para executá-lo.

Isso introduz uma prática essencial de segurança.

Nunca devemos publicar acidentalmente credenciais privadas em um repositório público.

Se uma credencial chegar a ser publicada por engano, apagar o arquivo não basta: o Git conserva a história e a chave continua ali. É preciso **revogá-la** no serviço que a emitiu e criar uma nova. Quanto antes isso for feito, menor é o risco.

## O navegador como laboratório

O navegador também não é apenas uma ferramenta para consumir conteúdo.

Pode se tornar um laboratório.

Podemos abrir as ferramentas de desenvolvedor e observar:

- HTML;
- CSS;
- JavaScript;
- solicitações de rede;
- respostas;
- erros;
- armazenamento;
- console.

Isso permite observar o que acontece por trás de uma página web.

Uma página deixa de ser uma superfície completamente fechada.

Começamos a observar os seus componentes.

## Os erros são informação

Uma das mudanças psicológicas mais importantes ao começar a desenvolver consiste em mudar a nossa relação com os erros.

Um erro não significa necessariamente:

> «Não sei fazer isto.»

Pode significar:

> «O sistema acaba de me dar informações sobre o que eu fiz.»

Uma mensagem como `SyntaxError` está nos dizendo que existe um problema de sintaxe.

Um erro `404` indica que um recurso não foi encontrado.

Um erro `500` indica que ocorreu um problema no servidor.

Os erros são sinais.

Aprender a lê-los é uma habilidade fundamental.

*Continua em: «Ferramentas de Desenvolvimento (3/3)».*

</div>
