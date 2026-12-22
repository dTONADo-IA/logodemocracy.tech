---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Ferramentas de Desenvolvimento (1/3)"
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

# Ferramentas de Desenvolvimento

## Pergunta central

Que ferramentas um humanista precisa compreender para passar de utilizar tecnologia a construir com ela?

## Ideia central

Desenvolver software não consiste apenas em aprender a programar.

Antes de escrever código, precisamos aprender a trabalhar com as ferramentas que permitem criar, modificar, testar, organizar e publicar esse código.

- Um terminal.
- Um editor de texto.
- Um repositório.
- Um sistema de controle de versões.
- Um servidor.
- Uma plataforma de implantação.
- Um navegador.
- Uma conta na nuvem.
- Uma interface de linha de comando.

No início, essas ferramentas podem parecer desconectadas entre si.

Mas formam um sistema.

Compreender esse sistema permite que uma pessoa que não vem da engenharia possa começar a construir tecnologia de maneira progressiva.

A pergunta não é:

> «Sei programar?»

A pergunta inicial é:

> «Sei trabalhar com as ferramentas que permitem que uma ideia se converta em algo que funciona?»

## O computador como ferramenta de trabalho

Quando utilizamos um computador, normalmente pensamos nos aplicativos que vemos.

- Um navegador.
- Um processador de textos.
- Um aplicativo de mensagens.
- Uma plataforma de vídeos.

Mas por baixo dessas interfaces existe outra camada.

- Arquivos.
- Pastas.
- Processos.
- Programas.
- Servidores.
- Redes.
- Sistemas operacionais.
- Configurações.

Durante muito tempo, essas camadas estiveram ocultas para o usuário.

Isso fez com que utilizar computadores fosse mais simples.

Mas também produziu uma consequência:

muitas pessoas aprenderam a usar tecnologia sem aprender como funciona a tecnologia que estavam utilizando.

A alfabetização digital para humanistas busca atravessar parcialmente essa camada.

Não para converter todas as pessoas em engenheiros.

Mas para lhes dar compreensão suficiente para poder construir.

## O terminal

Uma das primeiras ferramentas que podem parecer estranhas é o terminal.

Em vez de clicar em ícones, escrevemos instruções.

Por exemplo:

`pwd`

podemos pedir ao computador que nos diga onde estamos.

Com:

`ls`

podemos observar que arquivos existem nesse lugar.

Com:

`cd proyecto`

podemos entrar em uma pasta.

O terminal parece menos amigável do que uma interface gráfica.

Mas tem uma característica poderosa:

permite conversar diretamente com o sistema por meio de instruções precisas.

### O terminal não é programação

É importante distinguir as duas coisas.

Utilizar um terminal não significa necessariamente programar.

Podemos utilizar comandos para:

- navegar entre pastas;
- criar arquivos;
- copiá-los;
- eliminá-los;
- instalar ferramentas;
- executar programas;
- consultar informações;
- iniciar servidores;
- conectar-nos a serviços externos.

O terminal é, em certo sentido, uma interface de controle.

Aprender a utilizá-lo permite compreender que o computador não é apenas uma coleção de janelas.

É um sistema que pode receber instruções.

## Termux: levar o terminal ao telefone

No Android existe uma ferramenta especialmente interessante para essa aprendizagem:

Termux.

O Termux permite utilizar um ambiente de terminal diretamente em um dispositivo Android.

Uma precaução prática: convém instalá-lo a partir do F-Droid ou do GitHub, que são as fontes recomendadas pelo próprio projeto. A versão do Google Play tem limitações e não pode ser misturada com a do F-Droid, porque estão assinadas com chaves diferentes.

Isso tem uma consequência pedagógica importante.

O desenvolvimento deixa de estar necessariamente associado a um computador tradicional.

Podemos começar a experimentar com:

- arquivos;
- comandos;
- programas;
- servidores;
- Git;
- código;
- automações.

Até mesmo em um telefone ou um tablet.

O objetivo não é converter o dispositivo móvel em uma estação profissional de engenharia.

O objetivo é compreender algo mais fundamental:

podemos interagir diretamente com o sistema que executa as nossas ferramentas.

## Os arquivos são o material de construção

Antes de pensar em grandes programas, precisamos compreender algo muito mais simples:

um projeto é composto de arquivos.

Um arquivo pode conter:

- texto;
- código;
- configuração;
- dados;
- instruções;
- documentação.

Uma pasta permite organizar esses arquivos.

Por exemplo:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
└── README.md
```

Isso pode parecer trivial.

Mas compreender essa estrutura é fundamental.

Um projeto de software não aparece magicamente dentro de um aplicativo.

É composto de peças que podemos observar, modificar e reorganizar.

## O editor de código

Precisamos também de uma ferramenta para trabalhar com esses arquivos.

- Pode ser um editor gráfico.
- Pode ser um editor dentro do terminal.
- Pode ser um aplicativo móvel.

O importante não é começar utilizando a ferramenta mais sofisticada.

O importante é poder fazer algo muito mais básico:

abrir um arquivo, compreendê-lo, modificá-lo e salvá-lo.

Quando uma pessoa começa a fazer isso, ocorre uma mudança importante.

O software deixa de ser algo que ela apenas consome.

Começa a se converter em algo que ela pode modificar.

## Git: lembrar as mudanças

À medida que os nossos projetos crescem, aparece um problema.

O que acontece se modificamos algo e depois deixa de funcionar?

O que acontecia antes?

Que arquivo mudamos?

Que parte eliminamos?

Como voltamos atrás?

Aqui aparece o Git.

O Git permite registrar a história de um projeto.

Podemos imaginá-lo como uma memória do desenvolvimento.

Em vez de ter somente:

`proyecto-final/`

podemos ter uma história de como chegamos até ali.

Isso permite experimentar com maior segurança.

Podemos mudar. Testar. Errar. Voltar atrás. Tentar novamente.

O Git transforma o desenvolvimento em um processo muito mais reversível.

## GitHub: guardar e compartilhar o projeto

Git e GitHub não são exatamente a mesma coisa.

O Git é uma ferramenta de controle de versões.

O GitHub é uma plataforma que permite hospedar repositórios Git e colaborar em torno deles.

Um projeto pode estar no nosso dispositivo e também em um repositório remoto.

Por exemplo:

```text
dispositivo
     ↓
    Git
     ↓
  GitHub
```

Isso permite dispor de uma cópia remota do projeto e facilita trabalhar com outras pessoas ou com diferentes dispositivos.

Também muda a nossa relação com o código.

O projeto deixa de ser simplesmente uma pasta perdida no nosso computador.

Pode se tornar um objeto identificável, versionado e compartilhável.

*Continua em: «Ferramentas de Desenvolvimento (2/3)».*

</div>
