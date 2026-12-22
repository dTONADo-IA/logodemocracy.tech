---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Desenvolvimento com uma equipe de inteligências artificiais (1/4)"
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

# Desenvolvimento com uma equipe de inteligências artificiais

## Pergunta central

Como podemos utilizar várias inteligências artificiais para desenvolver software quando nós mesmos não possuímos todos os conhecimentos técnicos necessários?

## Ideia central

Uma das maiores possibilidades que a inteligência artificial oferece a um humanista não consiste simplesmente em pedir que ela escreva código.

Consiste em poder construir um **sistema de colaboração entre diferentes inteligências artificiais**, atribuindo a elas funções, responsabilidades e critérios distintos.

Uma inteligência artificial pode atuar como:

- chefe de projeto;
- arquiteta;
- desenvolvedora;
- auditora;
- revisora;
- especialista;
- testadora;
- documentadora.

O humanista pode então ocupar uma posição diferente.

Não precisa saber realizar pessoalmente cada uma das tarefas.

Precisa aprender a:

- definir o que quer construir;
- dividir o problema;
- atribuir responsabilidades;
- estabelecer acordos;
- fornecer contexto;
- revisar resultados;
- detectar erros;
- decidir quando avançar;
- decidir quando parar.

A inteligência artificial pode compensar parte do déficit técnico do usuário.

Mas, para que essa compensação funcione, precisamos construir uma **estrutura de colaboração**.

A ideia fundamental pode ser resumida assim:

> Você não precisa que uma única inteligência artificial saiba fazer tudo. Precisa aprender a organizar inteligências artificiais diferentes em torno de um problema.

## O problema do humanista diante do desenvolvimento

Uma pessoa que vem das humanidades pode ter uma ideia perfeitamente clara do que quer construir.

Pode compreender:

- o problema;
- os usuários;
- os objetivos;
- a experiência que quer produzir;
- as perguntas que precisa resolver;
- as consequências que quer gerar.

Mas pode não conhecer:

- a arquitetura necessária;
- as linguagens de programação;
- as APIs;
- os bancos de dados;
- os protocolos;
- os servidores;
- os sistemas de autenticação;
- as ferramentas de implantação.

Tradicionalmente, essa diferença obrigava a recorrer a um especialista.

A inteligência artificial modifica parcialmente essa situação.

Agora podemos dizer:

> «Tenho esta ideia e preciso transformá-la em um sistema funcional. Ajude-me a descobrir de quais conhecimentos técnicos preciso.»

A IA pode transformar uma intenção humana em uma série de problemas técnicos.

E depois pode nos ajudar a resolvê-los.

Isso não elimina a necessidade de aprender.

Muda aquilo que precisamos aprender.

## O chefe de projeto e o desenvolvedor

Uma das metodologias mais úteis consiste em separar funções.

Podemos pedir a uma inteligência artificial que assuma o papel de **chefe de projeto**.

A outra podemos atribuir o papel de **desenvolvedor**.

O processo pode funcionar assim:

```text
Humanista
    ↓
Define o objetivo
    ↓
IA — Chefe de projeto
    ↓
Projeta a solução
    ↓
Produz instruções técnicas
    ↓
IA — Desenvolvedor
    ↓
Implementa o código
    ↓
IA — Chefe de projeto
    ↓
Revisa a implementação
```

Isso resolve um problema importante.

O humanista pode não saber escrever diretamente:

> "Modifique este endpoint, altere este middleware e adicione esta validação..."

Mas pode, sim, explicar:

> «Quero que, quando o usuário clicar neste botão, o documento que ele está vendo seja enviado automaticamente ao tutor.»

O chefe de projeto pode transformar essa intenção em instruções técnicas.

Depois, o desenvolvedor pode implementar essas instruções.

O usuário não precisa conhecer previamente todos os detalhes técnicos.

Precisa ser capaz de descrever com clareza o resultado que quer obter e avaliar se o resultado efetivamente o alcança.

## A separação de papéis

A separação de papéis tem uma vantagem fundamental.

Reduz o risco de que uma mesma inteligência artificial:

- projete uma solução;
- escreva o código;
- avalie seu próprio código;
- declare que tudo está correto.

Uma IA que revisa sua própria solução pode tender a considerá-la razoável: observou-se que os modelos de linguagem podem preferir os textos que eles mesmos geram aos escritos por outros (Panickssery, Bowman e Feng, 2024).

Separar as funções permite introduzir uma certa distância crítica.

Essa distância tem um limite. Se o chefe de projeto, o desenvolvedor e o auditor são o mesmo modelo com instruções diferentes, compartilham seus vieses e seus pontos cegos, e separar os papéis não equivale a ter perspectivas independentes. Convém variar o modelo ou o contexto que cada papel recebe e, sobretudo, confrontar com testes que sejam executados no mundo real. Este princípio é desenvolvido em «O Algoritmo do Carteiro».

Por exemplo:

### IA 1 — Chefe de projeto

Sua responsabilidade é:

- compreender o objetivo;
- analisar o problema;
- definir a arquitetura;
- estabelecer quais arquivos devem ser modificados;
- produzir instruções técnicas;
- revisar o resultado.

### IA 2 — Desenvolvedor

Sua responsabilidade é:

- interpretar as instruções;
- modificar os arquivos;
- produzir código;
- explicar as mudanças realizadas;
- informar possíveis problemas.

### IA 3 — Auditor

Sua responsabilidade é diferente.

Não deve tentar construir a solução.

Deve perguntar:

- as instruções foram interpretadas corretamente?
- o código cumpre o objetivo?
- existem erros?
- alguma funcionalidade existente foi quebrada?
- os contratos foram respeitados?
- foi introduzida complexidade desnecessária?
- o resultado é bom o suficiente para continuar?

## Nem todas as IAs devem buscar a perfeição

Aqui aparece uma questão especialmente importante.

Uma inteligência artificial pode ser extremamente exigente quando revisa código.

Pode encontrar:

- pequenas inconsistências;
- melhorias possíveis;
- refatorações;
- alternativas arquitetônicas;
- problemas hipotéticos;
- casos extremos.

Todas essas observações podem ser tecnicamente interessantes.

Mas isso não significa que todas sejam importantes.

Existe uma diferença entre:

> «O código poderia ser melhorado.»

e:

> «O código não cumpre sua função.»

Em um projeto real, buscar permanentemente a solução perfeita pode impedir o avanço.

Por isso, pode ser útil incorporar uma terceira inteligência artificial cuja função seja precisamente avaliar o critério de suficiência.

Podemos perguntar:

> «Este problema impede continuar ou é simplesmente uma melhoria possível?»

Dessa maneira, temos três perspectivas:

```text
Chefe de projeto
      ↓
o que precisamos construir?

Desenvolvedor
      ↓
como podemos implementá-lo?

Auditor
      ↓
funciona e cumpre o necessário?

Avaliador de suficiência
      ↓
precisamos corrigi-lo agora ou podemos continuar?
```

A pergunta nem sempre é:

> «É perfeito?»

Pode ser:

> «É bom o suficiente para o próximo passo?»

*Continua em: «Desenvolvimento com uma equipe de inteligências artificiais (2/4)».*

</div>
