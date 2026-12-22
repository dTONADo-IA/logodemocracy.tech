---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Criar seu primeiro projeto com inteligência artificial (3/4)"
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

# Criar seu primeiro projeto com inteligência artificial — parte 3 de 4

*Vem de: «Criar seu primeiro projeto com inteligência artificial (2/4)».*

## Passo 8 — Conecte seu aplicativo a uma inteligência artificial

### Objetivo

Agora vamos incorporar inteligência artificial dentro do projeto.

Até este momento, utilizamos IA para nos ajudar a desenvolver.

Agora a IA também será parte do aplicativo que estamos construindo.

Essa diferença é fundamental.

```text
IA como copiloto
↓
nos ajuda a construir

IA como componente
↓
faz parte do que construímos
```

### Ações

Dependendo do projeto escolhido, poderemos:

- criar ou utilizar um projeto no Google Cloud;
- revisar os créditos disponíveis;
- configurar o faturamento necessário;
- habilitar o serviço correspondente;
- configurar a autenticação;
- obter acesso a uma API;
- realizar uma primeira solicitação;
- receber uma resposta;
- mostrar essa resposta dentro do nosso aplicativo.

Neste passo aparecerão conceitos como:

- API;
- autenticação;
- credenciais;
- permissões;
- variáveis de ambiente;
- cotas;
- custos.

**Uma advertência importante sobre as chaves.** Uma chave de API nunca deve ser escrita no código executado no navegador (o HTML, o CSS ou o JavaScript do site), porque qualquer pessoa pode vê-la ao inspecionar a página. As chamadas à API devem passar por um servidor próprio que guarde a chave em uma variável de ambiente. Se o seu projeto é apenas um site estático, você precisará adicionar essa peça intermediária. Peça à IA que ajude você a projetá-la.

Não precisamos aprender todos de uma vez.

Iremos compreendendo-os porque precisamos utilizá-los.

### Prompt de aprendizagem

```text
Quero conectar meu aplicativo web a um serviço de inteligência artificial por meio de uma API.

Estou aprendendo desenvolvimento e preciso que você me guie passo a passo.

Meu projeto está atualmente:

· desenvolvido localmente;
· versionado com o Git;
· hospedado no GitHub;
· implantado no Render.

Quero utilizar o Google Cloud e os serviços de inteligência artificial disponíveis para minha conta.

Primeiro, ajude-me a determinar:

1. de que serviço preciso;
2. o que devo configurar;
3. de que credenciais ou permissões preciso;
4. que informações devem ser mantidas privadas;
5. como utilizar variáveis de ambiente;
6. como fazer uma primeira solicitação à API;
7. como receber a resposta;
8. como mostrá-la no meu aplicativo.

Não invente configurações.

Antes de cada passo, diga-me o que estamos tentando conseguir e por quê.

Quando precisarmos utilizar o terminal ou uma CLI, dê-me o comando exato e explique-me o que ele faz.
```

### Resultado

Seu site começa a se comunicar com uma inteligência artificial.

O aplicativo já não apenas apresenta informações.

Agora pode processar uma solicitação e receber uma resposta de um modelo de IA.

---

## Passo 9 — Desenvolva uma funcionalidade própria com a IA como copiloto

### Objetivo

Agora começa a parte mais importante do exercício.

Até este momento seguimos um caminho relativamente definido.

Agora você deve decidir o que quer que seu aplicativo faça.

A IA será seu copiloto.

Você define a intenção.

A inteligência artificial ajuda a traduzir essa intenção em decisões técnicas e código.

### Ações

1. Decida uma nova funcionalidade.
2. Explique-a em linguagem natural.
3. Peça à IA que transforme sua ideia em uma especificação.
4. Peça que identifique os arquivos que será necessário modificar.
5. Peça instruções técnicas.
6. Implemente as mudanças.
7. Teste a funcionalidade.
8. Leia os erros.
9. Corrija.
10. Guarde uma nova versão com o Git.
11. Suba-a para o GitHub.
12. Implante novamente.

Podemos representar o processo assim:

```text
ideia
↓
especificação
↓
instruções
↓
código
↓
teste
↓
erro
↓
correção
↓
Git
↓
GitHub
↓
Render
```

Este ciclo pode se repetir muitas vezes.

E é precisamente aí que começa o verdadeiro desenvolvimento.

### Prompt de aprendizagem

```text
Quero desenvolver uma nova funcionalidade para meu aplicativo.

A funcionalidade que quero é:

[DESCREVA AQUI A SUA IDEIA]

Atue como meu copiloto de desenvolvimento.

Não quero que você simplesmente escreva código.

Quero que você me ajude a desenvolver a funcionalidade seguindo este processo:

1. compreender minha intenção;
2. convertê-la em uma especificação técnica;
3. identificar quais arquivos devem ser modificados;
4. explicar o que deveria mudar em cada arquivo;
5. propor uma implementação simples;
6. escrever unicamente o código necessário;
7. indicar-me como testá-lo;
8. ajudar-me a interpretar os erros;
9. corrigi-los se aparecerem.

Mantenha o código modular, curto e fácil de revisar.

Não reescreva arquivos completos se só precisarmos modificar uma pequena parte.

Inclua comentários breves nos blocos importantes.

Não acrescente funcionalidades que eu não tenha solicitado.

Antes de modificar o código, explique-me o que vamos fazer e espere minha confirmação.
```

### Resultado

Agora você está desenvolvendo uma funcionalidade própria.

A inteligência artificial já não é apenas uma ferramenta que responde a perguntas.

Torna-se um copiloto dentro de um processo de desenvolvimento.

---

## Passo 10 — Publique seu primeiro aplicativo

### Objetivo

Fechar o ciclo completo.

Já não estamos aprendendo ferramentas isoladamente.

Estamos integrando-as.

### Ações

Antes de publicar a versão final:

1. teste o aplicativo;
2. verifique as funcionalidades principais;
3. revise os erros;
4. verifique que não existam credenciais expostas;
5. guarde uma versão estável com o Git;
6. suba a versão para o GitHub;
7. implante novamente no Render;
8. abra a URL pública;
9. teste o aplicativo em outro dispositivo;
10. compartilhe o resultado com outra pessoa.

A sequência completa é:

```text
IDEIA
↓
TERMUX
↓
ARQUIVOS
↓
HTML + CSS + JAVASCRIPT
↓
GIT
↓
GITHUB
↓
RENDER
↓
API
↓
GOOGLE CLOUD
↓
INTELIGÊNCIA ARTIFICIAL
↓
APLICATIVO
↓
USUÁRIO
```

E por trás de tudo isso existe um processo muito mais importante:

```text
pergunta
↓
ideia
↓
ação
↓
resultado
↓
erro
↓
interpretação
↓
correção
↓
aprendizagem
↓
nova ação
```

---

## O que você acaba de aprender

É possível que, ao começar, você tenha pensado que este exercício consistia em aprender:

- Termux;
- Git;
- GitHub;
- Render;
- HTML;
- CSS;
- JavaScript;
- APIs;
- Google Cloud;
- inteligência artificial.

Mas esse não era realmente o objetivo.

O objetivo era experimentar um processo completo de desenvolvimento.

Agora você sabe que um aplicativo pode começar com uma ideia expressa em linguagem natural.

Essa ideia pode se transformar em uma especificação.

A especificação pode se transformar em código.

O código pode ser organizado em arquivos.

Os arquivos podem ser versionados.

As versões podem ser armazenadas no GitHub.

O projeto pode ser implantado em um servidor.

O servidor pode se comunicar com uma API.

A API pode se conectar a um modelo de inteligência artificial.

E todo esse sistema pode acabar transformado em um aplicativo que outra pessoa pode utilizar.

---

*Continua em: «Criar seu primeiro projeto com inteligência artificial (4/4)».*

</div>
