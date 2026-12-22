---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "6. Rei Filósofo: tutor cognitivo para o desenvolvimento do pensamento crítico (1/2)"
tags:
  - rey-filosofo
  - pensamiento-critico
  - aprendizaje
  - metacognicion
  - zona-de-desarrollo-proximo
  - personalizacion
  - ciudadania
  - academia
  - inteligencia-artificial
---

<div align="justify">

# Rei Filósofo: tutor cognitivo para o desenvolvimento do pensamento crítico

## Pergunta central

Como uma inteligência artificial pode ajudar uma pessoa a compreender melhor o que lê, sem pensar por ela e sem guardar sobre ela coisas que ela não possa ver nem discutir?

## Ideia central

O Rei Filósofo é o **tutor cognitivo personalizado** da LogoDemocracy. Acompanha a compreensão de leitura: ajuda a entender um texto, a detectar o que ele supõe e a voltar a ele com uma compreensão melhor. Adapta-se à pessoa a partir da evidência que ela mesma produz ao ler, e não a partir de rótulos.

Sua promessa está escrita na própria interface:

> evidência → mapa de aprendizagem → zona de desenvolvimento proximal → adaptação

e a adaptação deve poder ser **explicada e rastreada**. Tudo o que o sistema acredita sobre você pode ser lido, discutido e apagado. Não é uma nota: é uma hipótese.

O nome vem de Platão: em *A República*, as cidades deixarão de sofrer seus males quando os filósofos governarem, ou quando os que governam filosofarem de verdade. A LogoDemocracy explora outra possibilidade: que qualquer pessoa aprenda a pensar com esse cuidado. Por isso a tela inicial diz «O Rei Filósofo é você» e declara uma intenção: *não queremos capturar sua atenção, queremos devolvê-la a você*.

---

## 1. O que é hoje e o que é proposta

**Em funcionamento hoje (beta).**

- **O tutor**, disponível na Academia (onde conhece o documento que você lê), na página do Rei Filósofo e a partir da SOPHIA e do LOGOS.
- **Cinco microtestes** opcionais que abrem o seu perfil.
- **A hipótese de aprendizagem:** é calculada com a evidência, explicada em palavras, pode ser questionada e pode ser apagada.
- **A Biblioteca pessoal:** cursos de cinco documentos sobre o que você quiser aprender.
- **Quatro abas:** Início, Meu perfil de aprendizagem, Minha biblioteca e Minha conta.
- **Evidência de outros módulos:** a matemática do Principia já se soma à sua hipótese.

**Proposta, ainda não em funcionamento.**

- Verificar a compreensão em relação às ideias-chave de cada documento com uma regra fixa. Hoje quem decide é a IA, e isso é informado.
- Histórias em quadrinhos: autores independentes e bibliotecas abertas, lidas na Academia e conectadas a essa mesma evidência.
- Registrar se você compreende melhor com imagem ou com texto.
- Que o «Em que se parece?» e os demais módulos forneçam evidência. Hoje não o fazem.

## 2. Como o tutor conversa

Segue um contrato de resposta, que busca produzir compreensão, e não exibir conhecimento:

- Explica com clareza, com exemplos quando ajudam, e não usa por padrão o método socrático: se a pergunta é direta, responde diretamente.
- Por padrão responde em duas a cinco frases breves, e só se estende se for necessário.
- **Não escreve código.** Se lhe pedem isso, remete a outra ferramenta, embora possa ajudar a pensar o problema.
- A partir da SOPHIA, conhece os pontos de atenção da análise, mas não suas pontuações: o sistema elimina os campos de avaliação interna antes de passá-los a ele. A partir do LOGOS, sabe que sua tarefa é ajudar a compreender um desacordo, e não decidir quem tem razão.

Cada resposta pode vir acompanhada de uma explicação de **por que ele respondeu assim a você**, calculada com regras, e não com IA.

## 3. A escada de ajuda

Na Academia, cada pergunta sobre um documento abre um **episódio de compreensão**, que termina quando você explica a ideia com suas palavras. Enquanto isso, você pode pedir ajuda por degraus, de menos a mais:

| O que você pede | O que o tutor faz | Nível de ajuda |
|---|---|---|
| Explicar com suas palavras | Compara sua explicação com o texto | 0 |
| Uma pergunta ou uma pista | Orienta sem dar a explicação completa | 1 |
| Um exemplo, uma comparação, a ideia geral ou passo a passo | Apoia sem resolver tudo | 2 |
| «Explique tudo para mim» | Dá a explicação completa | 3 |

O nível do episódio é a ajuda máxima que você recebeu antes de conseguir explicar a ideia. Quem o calcula é o servidor, a partir de seu próprio registro, não o navegador nem o modelo. Que o tutor decida se você conseguiu explicar ou não (*alcançado, parcial, não alcançado*) é uma **inferência da IA**, e assim é indicado a você.

Abaixo de «Verifique sua compreensão», no final de cada documento, você pode explicar a ideia central com suas palavras e enviá-la ao tutor; esse resultado se soma à sua hipótese.

## 4. A hipótese de aprendizagem

É a peça central. É montada com três tipos de evidência: os **microtestes** (que a abrem), o que acontece ao **ler com o tutor** (que a sustenta ou a corrige) e o que **você diz** sobre ela. A hipótese não é guardada: é sempre recalculada a partir da evidência com um motor determinista. A mesma evidência produz sempre o mesmo resultado e, se você apaga evidência, a hipótese muda.

Há dois tipos de hipótese:

**De forma:** como você aborda um conteúdo. Os microtestes medem três dimensões: como você entra em um conteúdo (exemplo, princípio, analogia ou sequência), como reconstrói para que serve uma parte e como detecta o que um raciocínio dá por suposto. O microteste propõe; a prática decide. Se os seus episódios bem-sucedidos de leitura apontam para uma forma de entrada diferente da que você marcou no teste, a hipótese passa a *em revisão*: **o tutor segue a prática, não o questionário**.

**De zona de desenvolvimento proximal:** de quanta ajuda você precisa para explicar uma ideia. Cada episódio encerrado cai em uma zona: *autonomia* (você conseguiu sem ajuda), *zona de desenvolvimento proximal* (com ajuda de nível 1 ou 2), *apoio alto* (com ajuda completa) ou *fora de alcance* (não conseguiu nem com ajuda completa). É calculada por documento e de maneira global, sobre os últimos resultados.

Os estados são palavras, nunca números: *inicial, sustentada, em revisão* e *questionada por você*. Cada hipótese traz seu **porquê** em linguagem simples, com a evidência que a sustenta.

*Continua em: «Rei Filósofo: tutor cognitivo para o desenvolvimento do pensamento crítico (2/2)».*

</div>
