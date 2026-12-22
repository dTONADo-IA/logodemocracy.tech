---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Criar seu primeiro projeto com inteligência artificial (2/4)"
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

# Criar seu primeiro projeto com inteligência artificial — parte 2 de 4

*Vem de: «Criar seu primeiro projeto com inteligência artificial (1/4)».*

## Passo 3 — Crie a estrutura do seu primeiro aplicativo

### Objetivo

Criar os arquivos básicos de um site.

Utilizaremos três tecnologias:

- HTML;
- CSS;
- JavaScript.

Você não precisa aprendê-las completamente antes de utilizá-las.

Vamos aprendê-las enquanto construímos.

### Ações

Dentro da pasta do projeto, crie:

```text
mi-proyecto/
├── index.html
├── style.css
└── script.js
```

Cada arquivo terá uma função diferente.

**HTML**

Define a estrutura e os conteúdos da página.

**CSS**

Define como ela se apresenta visualmente.

**JavaScript**

Permite incorporar comportamento e interação.

Podemos imaginar assim:

```text
HTML
↓
estrutura

CSS
↓
aparência

JavaScript
↓
comportamento
```

### Prompt de aprendizagem

```text
Estou criando meu primeiro site.

Quero utilizar três arquivos:

index.html
style.css
script.js

Explique-me que função cada um cumpre e como se relacionam entre si.

Depois, ajude-me a criar uma versão mínima de cada arquivo para que eu possa abrir o site em um navegador.

Quero que o código seja curto, claro e fácil de revisar.

Inclua comentários breves nas partes importantes do código para explicar o que cada bloco faz.

Não acrescente funcionalidades desnecessárias.

Quero compreender o que estamos construindo antes de continuar.
```

### Resultado

Você já tem a estrutura básica de um aplicativo web.

Ainda é muito simples.

Isso é exatamente o que queremos.

---

## Passo 4 — Faça sua primeira página funcionar

### Objetivo

Ver como uma ideia escrita se transforma em algo visível.

Agora vamos transformar a estrutura inicial em uma página.

### Ações

1. Abra `index.html`.
2. Adicione o conteúdo do seu projeto.
3. Conecte `style.css`.
4. Conecte `script.js`.
5. Abra a página em um navegador.
6. Observe o resultado.
7. Mude alguma parte.
8. Abra-a novamente.
9. Verifique o que mudou.

Neste momento acontece algo importante.

O código deixa de ser texto abstrato.

Começa a produzir um resultado.

Você pode mudar uma palavra e vê-la aparecer.

Pode modificar um estilo e observar como a página muda.

Pode adicionar uma interação e verificar como ela responde.

### Prompt de aprendizagem

```text
Quero converter minha ideia em uma primeira página web funcional.

Meu projeto é:

[DESCRIÇÃO DO PROJETO]

Ajude-me a implementar somente uma primeira versão mínima.

Quero trabalhar com:

index.html
style.css
script.js

Dê-me o código necessário para cada arquivo separadamente.

O código deve ser:

· curto;
· simples;
· modular;
· fácil de ler;
· fácil de modificar;
· fácil de revisar por outra inteligência artificial.

Inclua comentários breves para explicar os blocos importantes.

Não acrescente funcionalidades de que ainda não preciso.

Depois, explique-me como testar a página e o que eu deveria observar.
```

### Resultado

Você tem seu primeiro aplicativo funcionando localmente.

Este é um momento importante:

você já não está apenas utilizando tecnologia. Está construindo com ela.

---

## Passo 5 — Guarde sua primeira versão com o Git

### Objetivo

Aprender a conservar a história do nosso projeto.

A partir de agora, vamos partir do princípio de que qualquer mudança pode produzir um problema.

Por isso precisamos poder voltar atrás.

O Git nos permite registrar versões.

### Ações

1. Inicialize o Git no projeto.
2. Verifique quais arquivos ele reconhece.
3. Guarde a primeira versão.
4. Modifique o projeto.
5. Verifique o que mudou.
6. Guarde uma nova versão.
7. Observe a diferença entre ambas.

O princípio é simples:

```text
mudança
↓
verificação
↓
versão
↓
nova mudança
↓
nova versão
```

Isso permite experimentar sem sentir que cada modificação destrói o que havia antes.

### Prompt de aprendizagem

```text
Estou trabalhando no meu primeiro projeto e quero aprender Git do zero.

Estou utilizando o Termux.

Quero:

1. inicializar o Git;
2. verificar o estado do projeto;
3. salvar minha primeira versão;
4. modificar um arquivo;
5. verificar o que mudou;
6. salvar uma segunda versão.

Dê-me os comandos um por um.

Explique-me o que significa cada comando e o que eu deveria observar depois de executá-lo.

Não quero memorizar comandos.

Quero compreender que problema o Git resolve e por que cada passo é necessário.
```

### Resultado

Agora seu projeto tem memória.

Você pode experimentar sabendo que existe um histórico de mudanças.

---

## Passo 6 — Suba o projeto para o GitHub

### Objetivo

Guardar o projeto em um repositório remoto e aprender a trabalhar com ele.

Git e GitHub não são a mesma coisa.

O Git registra a história do projeto.

O GitHub permite hospedar e compartilhar esse repositório.

Podemos representá-lo assim:

```text
seu dispositivo
↓
Git
↓
GitHub
```

### Ações

1. Crie um repositório no GitHub.
2. Conecte seu projeto local a esse repositório.
3. Faça o primeiro push.
4. Verifique se os arquivos aparecem no GitHub.
5. Faça uma modificação local.
6. Guarde a mudança com o Git.
7. Suba-a novamente.
8. Verifique se o GitHub reflete a nova versão.

### Prompt de aprendizagem

```text
Quero aprender a utilizar o GitHub para guardar meu primeiro projeto.

Tenho um projeto local no Termux e já o estou gerenciando com o Git.

Quero aprender a:

1. criar um repositório no GitHub;
2. conectá-lo ao meu projeto local;
3. fazer o primeiro push;
4. verificar se os arquivos chegaram corretamente;
5. modificar o projeto;
6. criar uma nova versão;
7. enviá-la novamente ao GitHub.

Explique-me cada passo de maneira simples.

Quando eu precisar utilizar o terminal, dê-me o comando exato.

Não suponha que eu conheça o GitHub.

Se existir alguma diferença entre Git e GitHub que seja importante para entender o processo, explique-a brevemente.
```

### Resultado

Seu projeto já tem uma cópia remota e versionada.

Isso significa que você pode trabalhar com mais segurança.

---

## Passo 7 — Publique seu site com o Render

### Objetivo

Transformar o projeto que funciona em nosso dispositivo em um site acessível pela Internet.

Usaremos o Render como exemplo. Outras plataformas, como a Vercel, funcionam com a mesma lógica: conectam um repositório do GitHub e publicam o que ele contém.

Até agora:

```text
ideia
↓
código
↓
Git
↓
GitHub
```

Agora adicionamos:

```text
GitHub
↓
Render
↓
Internet
```

### Ações

1. Crie ou abra uma conta no Render.
2. Conecte o GitHub.
3. Selecione o repositório.
4. Configure o serviço necessário.
5. Faça a primeira implantação.
6. Aguarde a construção.
7. Abra a URL fornecida pelo Render.
8. Verifique se seu site funciona pela Internet.

Agora existe uma diferença fundamental.

Você já não tem apenas:

«uma pasta com arquivos».

Você tem:

um aplicativo que outras pessoas podem visitar.

### Prompt de aprendizagem

```text
Quero publicar meu primeiro site utilizando o GitHub e o Render.

Meu projeto atualmente:

· funciona localmente;
· está salvo com o Git;
· está hospedado no GitHub.

Quero conectá-lo ao Render e obter uma URL pública.

Atue como meu instrutor de implantação.

Explique-me:

1. o que significa implantar um aplicativo;
2. que relação existe entre o GitHub e o Render;
3. de que tipo de serviço preciso para meu projeto;
4. que configuração devo utilizar;
5. como verificar se a implantação funcionou;
6. como interpretar os erros se a implantação falhar.

Quero avançar passo a passo.

Não me dê instruções que dependam de configurações que ainda não verificamos.
```

### Resultado

Seu primeiro aplicativo está disponível na Internet.

Este é outro salto conceitual:

```text
código
↓
servidor
↓
Internet
↓
usuário
```

---

*Continua em: «Criar seu primeiro projeto com inteligência artificial (3/4)».*

</div>
