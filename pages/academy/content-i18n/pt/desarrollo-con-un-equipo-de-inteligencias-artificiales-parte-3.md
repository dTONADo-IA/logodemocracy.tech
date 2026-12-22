---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Desenvolvimento com uma equipe de inteligências artificiais (3/4)"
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

# Desenvolvimento com uma equipe de inteligências artificiais — parte 3 de 4

*Vem de: «Desenvolvimento com uma equipe de inteligências artificiais (2/4)».*

## A IA precisa de contexto, mas o contexto deve estar organizado

Não se trata simplesmente de entregar à IA enormes quantidades de informação.

Mais contexto nem sempre significa melhor contexto.

Um projeto pode conter milhares de linhas de código.

Entregar tudo indiscriminadamente pode dificultar a tarefa.

Precisamos selecionar:

- o que ela deve saber;
- o que não precisa saber;
- qual arquivo deve modificar;
- qual contrato deve respeitar;
- qual comportamento não deve mudar.

Por isso podemos pensar no contexto como uma ferramenta de design.

A pergunta não é:

> «Como dou a ela toda a informação?»

E sim:

> «Qual é a informação mínima necessária para que ela possa tomar uma boa decisão?»

## O protocolo de colaboração

Podemos transformar tudo isso em um procedimento.

1. **Definir o objetivo.** O humanista explica o que quer conseguir.
2. **Consultar o chefe de projeto.** A IA analisa o problema e propõe uma solução.
3. **Estabelecer ou atualizar o contrato.** Definem-se as regras que as diferentes partes deverão respeitar.
4. **Preparar o contexto.** São entregues à IA:
    - objetivo;
    - arquitetura relevante;
    - contrato;
    - arquivos necessários;
    - restrições;
    - decisões anteriores.
5. **Gerar instruções técnicas.** O chefe de projeto produz instruções concretas para o desenvolvedor.
6. **Implementar.** O desenvolvedor modifica o código.
7. **Auditar.** Outra IA revisa a implementação.
8. **Avaliar a suficiência.** Uma IA independente determina se as observações encontradas exigem ação imediata.
9. **Testar.** O sistema é executado.
10. **Documentar.** As decisões importantes são incorporadas aos documentos do projeto.
11. **Continuar.** O projeto avança para o próximo problema.

Podemos representá-lo assim:

```text
intenção humana
       ↓
chefe de projeto
       ↓
contrato + instruções
       ↓
desenvolvedor
       ↓
código
       ↓
auditor
       ↓
avaliador de suficiência
       ↓
teste
       ↓
documentação
       ↓
novo contexto
       ↓
próximo ciclo
```

## O humanista como diretor do sistema

Esta metodologia muda profundamente o papel do usuário.

O humanista não se torna necessariamente o programador principal.

Pode se tornar o diretor do processo de construção.

Sua responsabilidade consiste em manter perguntas como:

- O que estamos tentando resolver?
- Por que estamos fazendo isso?
- Que parte do sistema estamos modificando?
- Que contrato devemos respeitar?
- O que poderia quebrar?
- Como sabemos que funciona?
- Que problema vem depois?

A IA contribui com capacidades técnicas.

O ser humano contribui com:

- propósito;
- critério;
- contexto;
- prioridades;
- valores;
- decisões.

A colaboração funciona quando essas capacidades se complementam.

## Verificar não significa desconfiar de tudo

Auditar uma inteligência artificial não significa supor que tudo o que ela produz está errado.

Significa reconhecer que ela pode se equivocar.

Uma IA pode:

- interpretar mal uma instrução;
- inventar uma função;
- utilizar uma API incorretamente;
- modificar um arquivo errado;
- quebrar uma dependência;
- esquecer uma restrição;
- presumir uma decisão que nunca tomamos.

Por isso precisamos de verificação.

Mas também não devemos cair no extremo contrário:

revisar infinitamente cada detalhe até impedir que o projeto avance.

A auditoria deve estar subordinada ao objetivo.

## O critério de suficiência

Uma pergunta especialmente útil durante o desenvolvimento é:

> «O que precisamos demonstrar antes de continuar?»

Suponhamos que estamos construindo uma função.

Podemos estabelecer:

Critérios para continuar:

- ✓ a função cumpre o objetivo;
- ✓ não quebra as funções existentes;
- ✓ respeita o contrato;
- ✓ passa nos testes;
- ✓ não introduz um problema de segurança evidente.

Se essas condições são cumpridas, podemos continuar.

Sempre será possível encontrar uma melhoria adicional.

Mas melhorar não é o mesmo que precisar corrigir.

O desenvolvimento exige aprender a distinguir os dois casos.

## Diferentes inteligências, diferentes perspectivas

Uma das vantagens de utilizar várias IAs é que podemos pedir que observem o mesmo problema a partir de perspectivas diferentes.

Por exemplo:

- **IA arquiteta:** «Esta solução é coerente com a arquitetura?»
- **IA desenvolvedora:** «Como implementamos esta solução?»
- **IA auditora:** «Que problemas tem esta implementação?»
- **IA de segurança:** «Que vulnerabilidades poderia introduzir?»
- **IA de experiência do usuário:** «Que problemas o usuário poderia encontrar?»
- **IA de suficiência:** «Algum destes problemas impede continuar?»

Não precisamos utilizar todas sempre.

O importante é compreender o princípio:

uma mesma solução pode ser avaliada segundo diferentes critérios.

## A inteligência artificial como equipe

Isso permite imaginar uma nova forma de desenvolvimento.

Em vez de:

humano → IA → código

podemos construir:

```text
                  ┌── IA arquiteta
                  │
humano → objetivo ├── IA desenvolvedora
                  │
                  ├── IA auditora
                  │
                  └── IA avaliadora
```

O humanista coordena.

As inteligências artificiais cumprem diferentes funções.

Os contratos mantêm a coerência.

Os documentos mantêm a memória.

Os testes permitem verificar o resultado.

A combinação produz um sistema de trabalho.

## O erro mais perigoso: esquecer como se chegou até aqui

Quando trabalhamos de maneira iterativa com IA, pode aparecer um fenômeno estranho.

A IA modifica algo.

Depois outra IA modifica outra coisa.

Depois nós pedimos uma nova função.

Depois aparece um erro.

E ninguém se lembra exatamente de por que uma determinada parte do sistema funciona dessa maneira.

Por isso é importante conservar as decisões relevantes.

Um documento de decisões pode registrar:

```text
Decisão #07

Data:
2026-03-12

Problema:
O aplicativo precisava saber qual documento enviar ao assistente.

Decisão:
Usar por padrão o documento que o usuário tem aberto.

Motivo:
Evitar que o usuário tenha que selecioná-lo outra vez.

Não modificar:
A seleção manual, que é mantida para outros fluxos.
```

Isso pode parecer burocrático.

Mas, quando o projeto cresce, torna-se memória.

## A documentação como ponte entre inteligências

Quando uma nova IA entra no projeto, não precisamos contar a ela toda a história de maneira improvisada.

Podemos entregar a ela:

1. arquitectura.md
2. contrato.md
3. decisiones.md
4. módulo relevante
5. tarefa atual

A documentação se torna, então, uma ponte entre diferentes agentes.

Uma inteligência artificial pode terminar uma tarefa.

Outra pode continuá-la.

O projeto mantém a continuidade mesmo que o agente mude.

Isso é especialmente importante quando trabalhamos com serviços gratuitos ou com sessões que têm limites de contexto.

*Continua em: «Desenvolvimento com uma equipe de inteligências artificiais (4/4)».*

</div>
