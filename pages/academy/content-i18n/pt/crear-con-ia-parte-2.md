---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Criar com IA: do texto ao projeto (2/4)"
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

# Criar com IA: do texto ao projeto — parte 2 de 4

*Vem de: «Criar com IA: do texto ao projeto (1/4)».*

## Os códigos conversam entre si

Um aplicativo raramente consiste em um único arquivo.

Normalmente existem diferentes componentes.

Por exemplo:

```text
frontend
   ↓
API
   ↓
backend
   ↓
banco de dados
```

Cada componente realiza uma tarefa.

Mas também precisa se comunicar com os demais.

O frontend pode enviar:

```json
{
  "text": "Hola"
}
```

O backend pode responder:

```json
{
  "response": "Olá. Em que posso ajudar você?"
}
```

Para que isso funcione, ambos os componentes devem respeitar determinadas regras.

Aqui aparece um conceito que desenvolveremos a fundo em «Desenvolvimento com uma equipe de inteligências artificiais»: o contrato.

O contrato define como conversam as diferentes partes do sistema.

## O contrato como idioma comum

Imaginemos que uma IA desenvolve o frontend e outra desenvolve o backend.

Se não têm um acordo, uma pode construir:

`POST /api/message`

enquanto a outra espera:

`POST /api/chat`

Uma pode enviar:

```json
{
  "text": "..."
}
```

e a outra esperar:

```json
{
  "message": "..."
}
```

O código pode estar perfeitamente escrito em ambos os lados.

Mas o sistema não funcionará.

O problema é que elas não estão falando o mesmo idioma.

Por isso devemos documentar:

- nomes;
- formatos;
- endpoints;
- parâmetros;
- respostas;
- erros;
- versões.

O contrato permite que diferentes partes possam ser desenvolvidas de maneira relativamente independente e, ainda assim, conversar.

## Construir por blocos

Uma recomendação fundamental quando trabalhamos com IA é evitar construir arquivos gigantescos ou blocos enormes de código sem necessidade.

É preferível construir componentes relativamente pequenos.

Por exemplo:

```text
autenticacion.js
usuarios.js
documentos.js
chat.js
api.js
```

em vez de concentrar toda a lógica em um único arquivo gigantesco.

Isso tem várias vantagens.

Um bloco pequeno:

- é mais fácil de compreender;
- é mais fácil de testar;
- é mais fácil de modificar;
- é mais fácil de explicar;
- é mais fácil de ser revisado por uma IA;
- permite localizar erros com maior precisão.

A modularidade não beneficia apenas o programador.

Também beneficia a inteligência artificial que está colaborando conosco.

## A regra da mudança pequena

Quando estamos desenvolvendo com IA, uma prática especialmente útil consiste em fazer mudanças pequenas.

Em vez de pedir:

> «Reescreva todo o aplicativo e acrescente autenticação, pagamentos, perfis, inteligência artificial e painel administrativo.»

podemos dividir:

1. Criar autenticação.
2. Testar autenticação.
3. Integrar perfis.
4. Testar perfis.
5. Criar painel.
6. Testar painel.

Cada modificação produz um novo estado do sistema.

Se algo deixa de funcionar, sabemos aproximadamente onde procurar.

Isso também permite utilizar o Git para conservar a história.

## Código curto e revisável

O código não deveria ser desnecessariamente longo.

Quando um bloco contém responsabilidades demais, torna-se difícil saber o que ele está fazendo.

Por exemplo, uma função que:

- consulta um banco de dados;
- valida o usuário;
- transforma dados;
- gera uma resposta;
- registra erros;
- envia um e-mail;

pode funcionar.

Mas também pode ser difícil de compreender e modificar.

É preferível separar responsabilidades quando fizer sentido:

```text
validarUsuario()
      ↓
obtenerDatos()
      ↓
transformarDatos()
      ↓
generarRespuesta()
```

Isso permite que cada peça possa ser revisada individualmente.

A pergunta não é:

> «Quanto código posso escrever?»

E sim:

> «Como posso construir algo suficientemente pequeno para compreendê-lo e mantê-lo?»

## Os comentários explicam o código

Os comentários cumprem uma função especialmente importante quando trabalhamos com IA.

Podemos escrever:

```js
// Verificamos se o usuário tem uma sessão ativa
// antes de permitir o acesso ao documento.
if (user.isAuthenticated) {
    openDocument();
}
```

O comentário não muda o funcionamento do programa.

Mas explica a intenção.

Isso é especialmente útil quando uma IA volta a revisar o código semanas depois.

Ela pode observar:

`if (user.isAuthenticated)`

e compreender o que faz.

Mas o comentário pode explicar:

por que essa condição é necessária.

Por isso é recomendável utilizar comentários para explicar:

- intenção;
- decisões;
- restrições;
- comportamentos não evidentes;
- razões para manter determinada lógica.

Não é necessário comentar cada linha.

Um bom comentário explica aquilo que não fica evidente apenas lendo o código.

## Código que se pode ler

Um aplicativo não deve apenas poder ser executado.

Também deveria poder ser compreendido.

Por isso é importante:

- utilizar nomes claros;
- separar responsabilidades;
- evitar funções desnecessariamente longas;
- manter estruturas coerentes;
- comentar decisões importantes;
- documentar contratos.

Por exemplo:

`const usuarioActual = obtenerUsuarioActual();`

é mais compreensível do que:

`const x = getData();`

O código se torna, assim, uma forma de comunicação entre pessoas e máquinas.

E, em um projeto assistido por IA, também entre diferentes inteligências artificiais.

## A memória externa do projeto

Como vimos anteriormente, uma IA pode perder contexto.

Por isso o projeto precisa de memória fora da conversa.

Podemos utilizar:

```text
/docs
    arquitectura.md
    contrato.md
    decisiones.md
    instrucciones.md
    modulo-usuarios.md
```

Esses documentos permitem reconstruir o contexto.

Podemos dizer a uma nova IA:

> «Leia primeiro arquitectura.md e contrato.md. Depois revise modulo-usuarios.md. Não modifique nada ainda. Explique como você entende o sistema.»

Isso é muito diferente de começar uma conversa do zero.

A documentação se torna uma espécie de memória externa compartilhada.

## Um documento para cada decisão importante

Nem tudo precisa ser documentado.

Mas algumas decisões deveriam ficar registradas.

Por exemplo:

```text
Decisão:

O frontend não acessará diretamente o banco de dados.

Motivo:

Toda operação passará pelo backend para centralizar
a autenticação e o controle de permissões.
```

Isso pode evitar que uma IA posterior proponha uma solução incompatível.

A documentação permite dizer:

> «Não estamos começando do zero. Já existe uma decisão.»

## O projeto como conversa acumulativa

Podemos pensar o desenvolvimento assistido por IA como uma conversa que se acumula em diferentes suportes.

Uma parte está na conversa com a IA; outra nos arquivos; outra no Git; outra nos contratos; outra na documentação; outra nos testes.

Não precisamos confiar em uma única conversa para conservar toda a história.

A conversa pode mudar.

A documentação permanece.

*Continua em: «Criar com IA: do texto ao projeto (3/4)».*

</div>
