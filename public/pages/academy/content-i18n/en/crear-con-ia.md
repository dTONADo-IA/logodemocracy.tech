---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Creating with AI: from text to project (1/4)"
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

# Creating with AI: from text to project

## Central question

How can we transform an idea expressed in human language into a real technological project using artificial intelligence?

## Central idea

Creating with artificial intelligence is not simply a matter of asking an AI to write code.

Between an idea and a working application there is a chain of transformations.

A person may begin by saying:

> “I want to create a tool that helps people learn.”

But an application needs something much more concrete.

It needs:

- objectives;
- features;
- data;
- files;
- algorithms;
- code;
- interfaces;
- services;
- tests;
- documentation;
- infrastructure.

Artificial intelligence can help us travel that path.

But to do so we need to learn to progressively transform an abstract idea into concrete instructions, then into code, and finally into a system that a computer can run.

We can represent the process like this:

```text
idea
  ↓
problem
  ↓
features
  ↓
design
  ↓
algorithms
  ↓
code
  ↓
test
  ↓
correction
  ↓
integration
  ↓
application
```

The fundamental idea is simple:

Creating with AI means learning to progressively translate a human intention into a system that a machine can execute.

## From the idea to the problem

One of the first difficulties in development is that we usually start with an idea that is too big.

For example:

> “I want to create an educational platform with artificial intelligence.”

That is not yet a technical specification.

We need to start asking:

- What problem do we want to solve?
- For whom?
- What should the user be able to do?
- What should happen when the user performs a given action?
- What information does the system need?
- What result do we expect to obtain?

AI can help us transform a general idea into more concrete questions.

For example:

```text
Idea:
create an educational platform.

Problem:
users need to learn complex concepts
in a personalized way.

Function:
the user can select a document.

Action:
the system analyzes the document.

Result:
the tutor generates a question adapted
to the user's level.
```

The idea begins to turn into behavior.

## An application is a set of behaviors

When we use an application, we normally see an interface.

- A button.
- A screen.
- A form.
- A menu.

But behind each element there is some behavior.

If we press:

`[Enviar]`

many things can happen.

The browser can:

- collect the data;
- transform it;
- send it to the server;
- wait for a response;
- receive information;
- process it;
- show it to the user.

That is why an application can be understood as a set of coordinated behaviors.

We can start by thinking:

> “What should happen?”

before thinking:

> “What code do I need to write?”

This difference is fundamental.

## What is an algorithm?

Before code, another important concept appears:

the algorithm.

An algorithm is a defined sequence of steps for solving a problem or producing a result.

We do not need to start with complex mathematics.

We can think of a recipe.

For example:

1. Receive a number.
2. Check whether it is greater than 10.
3. If it is greater than 10, show "high".
4. If not, show "low".

That already describes an algorithm.

The algorithm expresses the logic.

The code expresses that logic in a language the computer can execute.

So we can distinguish:

```text
problem
   ↓
algorithm
   ↓
code
   ↓
execution
```

Artificial intelligence can help us move from one level to the next.

## The algorithm is not the code

This distinction is especially important for a humanist.

We can explain a solution without knowing how to program it.

For example:

> “I need the system to receive a list of documents, sort them by date, and show the most recent ones first.”

That contains a logic.

AI can help us turn it into an algorithm:

1. Receive the documents.
2. Get the date of each document.
3. Compare the dates.
4. Sort from latest to earliest.
5. Show the documents.

Then it can turn that algorithm into code.

For example:

```js
documents.sort((a, b) => b.date - a.date);
```

Code is the concrete implementation of a logic.

Understanding this difference makes it possible to converse with an AI even before knowing how to program.

## Code is a way of giving instructions

We can think of code as a language through which we express instructions that a computer can execute.

For example:

```js
const nombre = "Ana";
console.log(nombre);
```

Here we are saying, approximately:

> “Store the text "Ana" in a variable called nombre and then display it.”

Code is not magic.

It is a structured way of expressing operations.

This idea is important because it allows us to change our psychological relationship with programming.

We do not need to start by thinking:

> “I have to learn a completely unknown language.”

We may begin by thinking:

> “I have to learn how to express certain instructions in such a way that the computer can execute them.”

Artificial intelligence can help us with that translation.

## Talking with AI before writing code

One of the best practices for starting a development project is not to ask immediately:

> “Write the code.”

It is better to start by asking:

> “Help me design the solution.”

We can ask the AI to help us identify:

- the problem;
- the features;
- the components;
- the data needed;
- the algorithms;
- the files;
- the dependencies;
- the tests.

This lets us build a map first.

Then we can ask:

> “Now transform this solution into technical instructions.”

And only then:

> “Implement these instructions.”

The process becomes:

```text
idea
 ↓
conversation
 ↓
design
 ↓
instructions
 ↓
code
```

This considerably reduces the chance of building something without knowing why it exists.

## From text to files

An idea starts out as text.

But a project needs structure.

For example:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
├── README.md
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Each file serves a function.

We can ask an AI:

> “Based on this specification, propose an initial file structure.”

AI can help us design that structure.

Then we can build each piece progressively.

This is important:

We do not need to build the whole project all at once.

We can build it piece by piece.

*Continues in: “Creating with AI: from text to project (2/4)”.*

</div>
