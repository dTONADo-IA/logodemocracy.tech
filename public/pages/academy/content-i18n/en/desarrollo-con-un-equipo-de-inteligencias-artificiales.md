---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Development with a team of artificial intelligences (1/4)"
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

# Development with a team of artificial intelligences

## Central question

How can we use several artificial intelligences to develop software when we ourselves do not have all the necessary technical knowledge?

## Central idea

One of the greatest possibilities that artificial intelligence offers a humanist is not simply asking it to write code.

It is being able to build a **system of collaboration among different artificial intelligences**, assigning them distinct functions, responsibilities, and criteria.

An artificial intelligence can act as:

- project manager;
- architect;
- developer;
- auditor;
- reviewer;
- specialist;
- tester;
- documenter.

The humanist can then occupy a different position.

They do not need to know how to carry out each of the tasks personally.

They need to learn to:

- define what they want to build;
- divide the problem;
- assign responsibilities;
- establish agreements;
- provide context;
- review results;
- detect errors;
- decide when to move forward;
- decide when to stop.

Artificial intelligence can compensate for part of the user's technical deficit.

But for that compensation to work, we need to build a **structure of collaboration**.

The fundamental idea can be summed up like this:

> You do not need a single artificial intelligence that knows how to do everything. You need to learn to organize different artificial intelligences around a problem.

## The humanist's problem when facing development

A person who comes from the humanities may have a perfectly clear idea of what they want to build.

They may understand:

- the problem;
- the users;
- the objectives;
- the experience they want to produce;
- the questions they need to resolve;
- the consequences they want to generate.

But they may not know:

- the necessary architecture;
- the programming languages;
- the APIs;
- the databases;
- the protocols;
- the servers;
- the authentication systems;
- the deployment tools.

Traditionally, that gap made it necessary to turn to a specialist.

Artificial intelligence partially changes this situation.

Now we can say:

> “I have this idea and I need to turn it into a working system. Help me discover what technical knowledge I need.”

AI can transform a human intention into a series of technical problems.

And then it can help us solve them.

This does not eliminate the need to learn.

It changes what we need to learn.

## The project manager and the developer

One of the most useful methodologies is to separate functions.

We can ask one artificial intelligence to take on the role of **project manager**.

To another we can assign the role of **developer**.

The process can work like this:

```text
Humanist
    ↓
Defines the goal
    ↓
AI — Project manager
    ↓
Designs the solution
    ↓
Produces technical instructions
    ↓
AI — Developer
    ↓
Implements the code
    ↓
AI — Project manager
    ↓
Reviews the implementation
```

This solves an important problem.

The humanist may not know how to write directly:

> "Modify this endpoint, change this middleware, and add this validation..."

But they can explain:

> “I want the document the user is viewing to be sent automatically to the tutor when the user presses this button.”

The project manager can transform that intention into technical instructions.

Then the developer can implement those instructions.

The user does not need to know all the technical details beforehand.

They need to be able to describe clearly the result they want to obtain and to evaluate whether the result actually achieves it.

## The separation of roles

The separation of roles has a fundamental advantage.

It reduces the risk that one and the same artificial intelligence will:

- design a solution;
- write the code;
- evaluate its own code;
- declare that everything is correct.

An AI that reviews its own solution may tend to consider it reasonable: it has been observed that language models can prefer the texts they themselves generate over those written by others (Panickssery, Bowman, and Feng, 2024).

Separating the functions makes it possible to introduce a certain critical distance.

That distance has a limit. If the project manager, the developer, and the auditor are the same model with different instructions, they share its biases and its blind spots, and separating the roles is not equivalent to having independent perspectives. It is advisable to vary the model or the context that each role receives and, above all, to cross-check with tests that are run in the real world. This principle is developed in “The Postman Algorithm”.

For example:

### AI 1 — Project manager

Its responsibility is to:

- understand the objective;
- analyze the problem;
- define the architecture;
- establish which files must be modified;
- produce technical instructions;
- review the result.

### AI 2 — Developer

Its responsibility is to:

- interpret the instructions;
- modify the files;
- produce code;
- explain the changes made;
- report possible problems.

### AI 3 — Auditor

Its responsibility is different.

It must not try to build the solution.

It must ask:

- were the instructions correctly interpreted?
- does the code meet the objective?
- are there errors?
- was any existing functionality broken?
- were the contracts respected?
- was unnecessary complexity introduced?
- is the result good enough to continue?

## Not every AI should seek perfection

Here an especially important question arises.

An artificial intelligence can be extremely demanding when reviewing code.

It can find:

- small inconsistencies;
- possible improvements;
- refactorings;
- architectural alternatives;
- hypothetical problems;
- edge cases.

All those observations may be technically interesting.

But that does not mean that all of them are important.

There is a difference between:

> “The code could be improved.”

and:

> “The code does not fulfill its function.”

In a real project, permanently seeking the perfect solution can prevent progress.

That is why it can be useful to bring in a third artificial intelligence whose function is precisely to evaluate the criterion of sufficiency.

We can ask it:

> “Does this problem prevent us from continuing, or is it simply a possible improvement?”

In this way we have three perspectives:

```text
Project manager
      ↓
what do we need to build?

Developer
      ↓
how can we implement it?

Auditor
      ↓
does it work and meet what is needed?

Sufficiency evaluator
      ↓
do we need to correct it now or can we continue?
```

The question is not always:

> “Is it perfect?”

It can be:

> “Is it good enough for the next step?”

*Continues in: “Development with a team of artificial intelligences (2/4)”.*

</div>
