---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Development with a team of artificial intelligences (2/4)"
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

# Development with a team of artificial intelligences — part 2 of 4

*Continued from: “Development with a team of artificial intelligences (1/4)”.*

## The contract between intelligences

When several artificial intelligences work on the same project, a fundamental problem appears:

they need to share certain rules.

One AI may receive one instruction.

Another may receive a different one.

A third may interpret the project differently.

If each one understands the system in a different way, they may begin to produce incompatible code.

Here the concept of the contract appears.

A contract is a set of agreements that establishes how the different parts of a system must behave.

It can specify:

- names;
- structures;
- formats;
- inputs;
- outputs;
- responsibilities;
- versions;
- interfaces;
- rules that must not be modified.

For example:

The frontend will send:

```json
{
  "text": "...",
  "userId": "..."
}
```

The backend will respond:

```json
{
  "summary": "...",
  "level": "low"
}
```

As long as all the parts respect that agreement, they can communicate.

If one intelligence changes:

`summary`

to:

`resumen`

without updating the rest of the system, another part may stop working.

The problem is not necessarily in the code.

It is that the contract was broken.

## The contract allows pieces of code to converse

We can think of the contract as a common language.

Let us imagine two people who must work together but each uses different words to refer to the same things.

Coordination becomes difficult.

Something similar happens in software.

One module may say:

`userId`

and another may expect:

`user_id`

One module may return:

`report`

and another may expect:

`result`

A contract establishes:

> “This is how we are going to communicate.”

That is why, when we work with several artificial intelligences, the contract is not only a technical matter.

It is also a cognitive tool.

It makes it possible to maintain a common representation of the system.

## The contract as external memory

Here another fundamental difficulty of artificial intelligence appears.

Artificial intelligences have limits on the context they can keep available during an interaction.

A conversation can grow.

A project can contain hundreds of files.

A session can end.

A new AI can begin working without knowing the previous decisions.

When context is missing, a risk appears:

the AI may begin to fill in the gaps with assumptions.

It can invent:

- file names;
- structures;
- functions;
- endpoints;
- behaviors;
- architectural decisions.

Not necessarily because it is trying to deceive us.

It simply does not have the necessary information.

That is why we can use external documents as a form of project memory.

Among them, the contract occupies a central place.

## Working memory and context

We can imagine that an AI works with a certain amount of information available at each moment.

If we show it:

- the objective;
- the architecture;
- the contract;
- the relevant files;
- the previous decisions;

its capacity to work coherently increases.

If we remove that context, it becomes more likely that it will have to infer things we had already decided.

So a practical rule is:

If a decision is important, do not trust that the AI will remember it indefinitely.

Write it down.

If a rule is important:

turn it into a document.

If a structure must be maintained:

turn it into a contract.

If a function has a specific intention:

document that intention.

Documentation thus becomes a kind of external memory of the project.

## Documents are also part of the system

When we develop a project with artificial intelligence, documents are not necessarily accessories.

They can become part of the cognitive infrastructure of development.

We can have, for example:

```text
/docs
   ├── arquitectura.md
   ├── contrato.md
   ├── decisiones.md
   ├── modulos.md
   ├── api.md
   └── instrucciones.md
```

Each document can answer a different question.

- **Architecture:** How is the system built?
- **Contract:** How should its components communicate?
- **Decisions:** Why was a particular decision made?
- **Modules:** What responsibility does each part have?
- **API:** What inputs and outputs exist?
- **Instructions:** What should the next person or AI do?

This allows a new artificial intelligence to join the project without having to reconstruct its whole history from scratch.

## Documenting the intention of the code

There is another form of documentation that is especially important.

We must not only explain:

> “What does this code do?”

We must also explain:

> “Why does this code exist?”

These two questions are not the same.

For example:

```js
if (user.isAuthenticated) {
    ...
}
```

We can document that this code:

> “checks whether the user is authenticated.”

But it can also be important to document:

> “This validation exists because certain functions must be available only to authenticated users.”

The second explanation contains the intention.

This is important because an AI may look at the code and conclude that a part seems unnecessary.

It may then delete it.

But if it knows the intention, it can understand that that part serves a deliberate function.

## Code can survive; intention can disappear

Projects evolve.

One person writes code.

Then another person modifies it.

Then an AI reviews it.

Then another AI refactors it.

Over time something dangerous can happen:

the code remains, but nobody remembers why it was designed that way.

That is why it is useful to preserve three levels:

```text
What does it do?
      ↓
How does it do it?
      ↓
Why does it do it?
```

The first level describes the behavior.

The second explains the implementation.

The third preserves the intention.

All three are useful for working with artificial intelligence.

## Documentation reduces hallucinations

When an AI does not know something, it may try to infer it.

If we give it explicit information, we reduce the need for inference.

For example, instead of saying:

> “Modify the authentication system.”

we can give it:

```text
Authentication contract v1.2

1. The user is identified by userId.
2. The frontend never stores the password.
3. The backend validates the session.
4. The /api/auth endpoint returns...
5. Do not modify these names without updating the contract.
```

The AI then has less room to invent.

This does not completely eliminate errors.

But it changes the conditions in which it works.

Documentation works as a constraint on the space of possible interpretations.

*Continues in: “Development with a team of artificial intelligences (3/4)”.*

</div>
