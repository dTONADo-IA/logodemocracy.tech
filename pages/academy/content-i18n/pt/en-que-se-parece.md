---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "7. Em que se parece? Comparar para compreender"
tags:
- en-que-se-parece
- bateson
- comparacion
- analogia
- pensamiento-critico
- prostesis-cognitiva
- academia
---

<div align="justify">

# Em que se parece? Comparar para compreender

## Pergunta central

É possível comparar bem duas coisas distintas, e o que se aprende ao fazer isso com cuidado?

## Ideia central

«Em que se parece?» é uma **prótese cognitiva** da LogoDemocracy para exercitar o raciocínio por comparação. Você escolhe duas coisas (seres vivos, objetos, ideias, autores, processos), diz primeiro em que acredita que se parecem, e só depois vê uma análise com o olhar epistemológico de Gregory Bateson. Em seguida, pode conversar com uma IA sobre o que não entender.

A ordem é o importante: **primeiro a sua intuição, depois a análise.** O módulo não entrega uma resposta que poupe você de pensar; mostra em que nível estava a sua intuição e como subir ao seguinte.

---

## 1. O que é hoje e o que é proposta

**Em funcionamento hoje (beta).**

- Comparar duas coisas quaisquer e percorrer a análise em oito passos.
- Dois exemplos guiados que funcionam sem IA: *caranguejo e lagosta* (o clássico de Bateson) e *o espírito em Hegel e o Deus de Spinoza*.
- Um chat com IA sobre a comparação: seis perguntas sem conta e trinta com conta.
- Uma seção de fundamentos com o olhar de Bateson e os três níveis da semelhança.

**Proposta, ainda não implementada.**

- Que o que você faz aqui alimente a sua hipótese de aprendizagem do Rei Filósofo. Hoje isso não acontece: o módulo não registra evidências no seu perfil.
- Medir se comparar assim melhora o raciocínio.

## 2. O problema que aborda

Comparar parece fácil e quase sempre se faz mal. Costumamos ficar no visível («ambos têm carapaça») e confundir semelhança com identidade, ou uma metáfora com uma demonstração. Na deliberação pública isso pesa: muitas discussões giram em torno de se uma situação «é como» outra.

Bateson sustentava que o valioso de uma semelhança não está na aparência, mas na **relação**: a tromba do elefante é o seu «nariz» pelo lugar que ocupa entre os olhos, não por seu material. Exercitar esse olhar é o que este módulo tenta [1].

## 3. Como se percorre uma comparação

A análise é apresentada como um percurso de oito passos, para não sobrecarregar:

1. **Sua intuição:** em uma frase, em que você acredita que se parecem.
2. **Cada uma em seu contexto:** o que é cada coisa descrita por suas relações e seu lugar, não apenas por sua substância.
3. **Diferenças:** somente as que importam, com o que muda por causa de cada uma.
4. **Três níveis:** superfície, estrutura e padrão (ver abaixo).
5. **O padrão:** o princípio geral do qual ambas seriam variações.
6. **A metáfora:** o «silogismo da grama», que mostra como se pode identificar duas coisas por um traço compartilhado, e em que ponto isso deixa de servir.
7. **Visão dupla:** o que aparece ao olhar ambas juntas e não se vê olhando cada uma separadamente, como a profundidade ao olhar com dois olhos.
8. **Sua vez:** você reformula, com suas palavras, o que as conecta.

## 4. Os três níveis da semelhança

- **Nível 1, superfície:** aparência, material, tamanho. «Os dois têm pinças.»
- **Nível 2, estrutura:** a mesma organização de relações entre partes, ainda que as partes mudem. O braço humano e a asa do morcego compartilham estrutura ainda que não se pareçam.
- **Nível 3, o padrão que conecta:** o princípio mais geral do qual ambas as coisas são uma variação. É uma semelhança entre semelhanças.

Nenhum nível é «ruim». Mas subir de nível é o que treina o pensamento, e por isso, ao final, é indicado em qual deles estava a sua intuição. A *profundidade alcançada* da comparação é uma contagem de achados, não uma nota. A ideia do nível 2 tem um respaldo clássico na psicologia: segundo a teoria do mapeamento de estruturas, uma boa analogia é reconhecida porque conserva as relações entre as partes, não os traços soltos [2].

## 5. Regras de honestidade

Um módulo que compara com IA pode inventar semelhanças brilhantes e falsas. Por isso tem regras, que o servidor aplica e que não dependem da boa vontade do modelo:

- **Cada afirmação leva um status:** *dado* (conhecimento estabelecido), *interpretação* (leitura razoável, mas discutível) ou *metáfora* (semelhança por traço compartilhado, útil para pensar, não para concluir).
- **Abstenção antes que invenção:** se não há uma semelhança real em algum nível, essa lista fica vazia. Se não há padrão, declara-se que não foi encontrado.
- **Tipos lógicos:** se as duas coisas são de tipos distintos (um cachorro e a ideia de lealdade), há uma advertência. A comparação continua sendo possível, mas muda de sentido.
- **O mapa não é o território:** cada análise diz o que deixa de fora.
- **Sem ranking:** o módulo não decide qual das duas coisas é melhor.
- **Entre autores, sem atribuir além da conta:** se tem dúvida de que um autor sustentasse algo, marca isso como interpretação.

Um motor determinista recorta, valida e ordena o que a IA devolve. O que não cumpre o formato é descartado; nunca se preenche com conteúdo inventado. Cada análise leva também um **rastro**: uma impressão digital da entrada, o modelo usado, a data e a versão das regras.

## 6. O chat

Abaixo da comparação há um chat para perguntar o que não ficou claro ou pedir ajuda para «subir de nível». Foi pensado para acompanhar o raciocínio e não para substituí-lo. Tem um máximo de perguntas por comparação, para limitar o gasto de IA. Uma comparação nova reinicia a contagem.

## 7. Limites que convém conhecer

- **Usa um modelo de terceiros.** A análise e o chat são gerados com modelos de linguagem da Groq. O que você escreve (as duas coisas, o contexto que fornecer e a sua intuição) é enviado a esse serviço.
- **Pode se equivocar.** O rastro permite ver com o que a análise foi gerada, mas a mesma entrada pode dar análises distintas em momentos distintos. Por isso há um status em cada afirmação.
- **É um mapa.** Comparar dois sistemas filosóficos inteiros em poucas linhas simplifica. O módulo diz isso, mas não o evita.

## Perguntas em aberto

- **Melhora o raciocínio?** Falta comprovar se exercitar a comparação por níveis se traduz em raciocinar melhor fora do módulo.
- **Quem valida as semelhanças?** O status de «dado» é atribuído pela IA. Falta um mecanismo de verificação independente, sobretudo em comparações entre autores.
- **Convém conectá-lo ao perfil?** Se o que você faz aqui alimentasse a hipótese de aprendizagem, o tutor poderia usá-lo. Também seria um dado a mais sobre a pessoa.
- **O que acontece com as coisas que não se deixam comparar?** Às vezes a advertência de tipos lógicos deveria bastar para encerrar a comparação, e não o faz.

## Conexões

- **O padrão que conecta:** a ideia de Bateson em que o módulo se apoia.
- **A diferença que faz uma diferença:** o critério para escolher quais diferenças mostrar.
- **O mapa não é o território:** por que cada análise diz o que deixa de fora.
- **Tipos lógicos e níveis de abstração:** a base da advertência entre coisas de tipos distintos.
- **Pensar com IA sem deixar que a IA pense por você:** a mesma preocupação em não delegar o raciocínio.

## Para lembrar

«Em que se parece?» ensina a comparar subindo de nível: do que se vê, a como se organiza, a que princípio o explica. Primeiro você pensa, depois vê a análise, e cada afirmação diz o quanto se pode confiar nela.

> Uma semelhança valiosa não está na aparência, mas na relação.

## Referências

1. Bateson, G. (1979). *Mind and Nature: A Necessary Unity*. E. P. Dutton.
2. Gentner, D. (1983). Structure-mapping: A theoretical framework for analogy. *Cognitive Science, 7*(2), 155-170. https://doi.org/10.1207/s15516709cog0702_3

</div>
