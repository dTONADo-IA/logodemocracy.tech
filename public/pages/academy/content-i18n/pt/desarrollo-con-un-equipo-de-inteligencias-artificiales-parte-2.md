---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Desenvolvimento com uma equipe de inteligências artificiais (2/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- agentes
- roles
- arquitectura-de-colaboracion
- contratos
- auditoria
- humanidades-digitales
---

<div align="justify">

# Desenvolvimento com uma equipe de inteligências artificiais — parte 2 de 4

*Vem de: «Desenvolvimento com uma equipe de inteligências artificiais (1/4)».*

## O contrato entre inteligências

Quando várias inteligências artificiais trabalham em um mesmo projeto, aparece um problema fundamental:

elas precisam compartilhar certas regras.

Uma IA pode receber uma instrução.

Outra pode receber outra.

Uma terceira pode interpretar o projeto de maneira diferente.

Se cada uma entende o sistema de uma maneira distinta, elas podem começar a produzir código incompatível.

Aqui aparece o conceito de contrato.

Um contrato é um conjunto de acordos que estabelece como devem se comportar as diferentes partes de um sistema.

Pode especificar:

- nomes;
- estruturas;
- formatos;
- entradas;
- saídas;
- responsabilidades;
- versões;
- interfaces;
- regras que não devem ser modificadas.

Por exemplo:

O frontend enviará:

```json
{
  "text": "...",
  "userId": "..."
}
```

O backend responderá:

```json
{
  "summary": "...",
  "level": "low"
}
```

Enquanto todas as partes respeitarem esse acordo, poderão se comunicar.

Se uma inteligência muda:

`summary`

por:

`resumen`

sem atualizar o resto do sistema, outra parte pode deixar de funcionar.

O problema não está necessariamente no código.

Está no fato de que o contrato foi quebrado.

## O contrato permite que os códigos conversem

Podemos pensar no contrato como um idioma comum.

Imaginemos duas pessoas que devem trabalhar juntas, mas cada uma utiliza palavras diferentes para se referir às mesmas coisas.

A coordenação se torna difícil.

Em software acontece algo parecido.

Um módulo pode dizer:

`userId`

e outro esperar:

`user_id`

Um módulo pode devolver:

`report`

e outro esperar:

`result`

Um contrato estabelece:

> «É assim que vamos nos comunicar.»

Por isso, quando trabalhamos com várias inteligências artificiais, o contrato não é apenas uma questão técnica.

É também uma ferramenta cognitiva.

Permite manter uma representação comum do sistema.

## O contrato como memória externa

Aqui aparece outra dificuldade fundamental da inteligência artificial.

As inteligências artificiais têm limites quanto ao contexto que podem manter disponível durante uma interação.

Uma conversa pode crescer.

Um projeto pode conter centenas de arquivos.

Uma sessão pode terminar.

Uma nova IA pode começar a trabalhar sem conhecer as decisões anteriores.

Quando falta contexto, aparece um risco:

a IA pode começar a preencher os espaços vazios com suposições.

Pode inventar:

- nomes de arquivos;
- estruturas;
- funções;
- endpoints;
- comportamentos;
- decisões arquitetônicas.

Não necessariamente porque esteja tentando nos enganar.

Ela simplesmente não dispõe da informação necessária.

Por isso podemos utilizar documentos externos como uma forma de memória do projeto.

Entre eles, o contrato ocupa um lugar central.

## A memória de trabalho e o contexto

Podemos imaginar que uma IA trabalha com uma determinada quantidade de informação disponível a cada momento.

Se mostramos a ela:

- o objetivo;
- a arquitetura;
- o contrato;
- os arquivos relevantes;
- as decisões anteriores;

sua capacidade de trabalhar com coerência aumenta.

Se eliminamos esse contexto, aumenta a possibilidade de que ela tenha de inferir coisas que nós já havíamos decidido.

Por isso, uma regra prática é:

Se uma decisão é importante, não confie que a IA vai se lembrar dela indefinidamente.

Escreva-a.

Se uma regra é importante:

transforme-a em um documento.

Se uma estrutura deve ser mantida:

transforme-a em um contrato.

Se uma função tem uma intenção específica:

documente essa intenção.

A documentação se torna, assim, uma espécie de memória externa do projeto.

## Os documentos também são parte do sistema

Quando desenvolvemos um projeto com inteligência artificial, os documentos não são necessariamente acessórios.

Podem se tornar parte da infraestrutura cognitiva do desenvolvimento.

Podemos ter, por exemplo:

```text
/docs
   ├── arquitectura.md
   ├── contrato.md
   ├── decisiones.md
   ├── modulos.md
   ├── api.md
   └── instrucciones.md
```

Cada documento pode responder a uma pergunta diferente.

- **Arquitetura:** Como o sistema está construído?
- **Contrato:** Como seus componentes devem se comunicar?
- **Decisões:** Por que determinada decisão foi tomada?
- **Módulos:** Que responsabilidade tem cada parte?
- **API:** Que entradas e saídas existem?
- **Instruções:** O que a próxima pessoa ou IA deve fazer?

Isso permite que uma nova inteligência artificial se incorpore ao projeto sem ter de reconstruir toda a sua história do zero.

## Documentar a intenção do código

Existe outra forma de documentação especialmente importante.

Não devemos explicar apenas:

> «O que este código faz?»

Também devemos explicar:

> «Por que este código existe?»

Essas duas perguntas não são iguais.

Por exemplo:

```js
if (user.isAuthenticated) {
    ...
}
```

Podemos documentar que este código:

> «verifica se o usuário está autenticado.»

Mas também pode ser importante documentar:

> «Esta validação existe porque determinadas funções só devem estar disponíveis para usuários autenticados.»

A segunda explicação contém a intenção.

Isso é importante porque uma IA pode observar o código e concluir que uma parte parece desnecessária.

Pode então eliminá-la.

Mas, se conhece a intenção, pode compreender que essa parte cumpre uma função deliberada.

## O código pode sobreviver; a intenção pode desaparecer

Os projetos evoluem.

Uma pessoa escreve código.

Depois outra pessoa o modifica.

Depois uma IA o revisa.

Depois outra IA o refatora.

Com o tempo, pode acontecer algo perigoso:

o código permanece, mas ninguém se lembra de por que foi projetado dessa maneira.

Por isso é útil conservar três níveis:

```text
O que faz?
      ↓
Como faz?
      ↓
Por que faz?
```

O primeiro nível descreve o comportamento.

O segundo explica a implementação.

O terceiro conserva a intenção.

Os três são úteis para trabalhar com inteligência artificial.

## A documentação reduz as alucinações

Quando uma IA não conhece algo, pode tentar inferi-lo.

Se nós lhe fornecemos informação explícita, reduzimos a necessidade de inferência.

Por exemplo, em vez de dizer:

> «Modifique o sistema de autenticação.»

podemos fornecer a ela:

```text
Contrato de autenticação v1.2

1. O usuário se identifica por meio de userId.
2. O frontend nunca armazena a senha.
3. O backend valida a sessão.
4. O endpoint /api/auth devolve...
5. Não modificar estes nomes sem atualizar o contrato.
```

A IA tem então menos espaço para inventar.

Isso não elimina completamente os erros.

Mas muda as condições em que ela trabalha.

A documentação funciona como uma restrição sobre o espaço de interpretações possíveis.

*Continua em: «Desenvolvimento com uma equipe de inteligências artificiais (3/4)».*

</div>
