---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Creating with AI: from text to project (2/4)"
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

# Creating with AI: from text to project — part 2 of 4

*Continued from: “Creating with AI: from text to project (1/4)”.*

## Pieces of code converse with one another

An application rarely consists of a single file.

Normally there are different components.

For example:

```text
frontend
   ↓
API
   ↓
backend
   ↓
database
```

Each component performs a task.

But it also needs to communicate with the others.

The frontend can send:

```json
{
  "text": "Hola"
}
```

The backend can respond:

```json
{
  "response": "Hello. How can I help you?"
}
```

For this to work, both components must respect certain rules.

Here a concept appears that we will develop in depth in “Development with a team of artificial intelligences”: the contract.

The contract defines how the different parts of the system converse.

## The contract as a common language

Let us imagine that one AI develops the frontend and another develops the backend.

If they have no agreement, one may build:

`POST /api/message`

while the other expects:

`POST /api/chat`

One may send:

```json
{
  "text": "..."
}
```

and the other may expect:

```json
{
  "message": "..."
}
```

The code may be perfectly written on both sides.

But the system will not work.

The problem is that they are not speaking the same language.

That is why we must document:

- names;
- formats;
- endpoints;
- parameters;
- responses;
- errors;
- versions.

The contract allows different parts to be developed relatively independently and still converse.

## Building in blocks

A fundamental recommendation when working with AI is to avoid building gigantic files or enormous blocks of code unnecessarily.

It is better to build relatively small components.

For example:

```text
autenticacion.js
usuarios.js
documentos.js
chat.js
api.js
```

instead of concentrating all the logic in a single gigantic file.

This has several advantages.

A small block:

- is easier to understand;
- is easier to test;
- is easier to modify;
- is easier to explain;
- is easier for an AI to review;
- makes it possible to locate errors more precisely.

Modularity does not benefit only the programmer.

It also benefits the artificial intelligence that is collaborating with us.

## The rule of the small change

When we are developing with AI, an especially useful practice is to make small changes.

Instead of asking:

> “Rewrite the entire application and add authentication, payments, profiles, artificial intelligence, and an admin panel.”

we can divide it up:

1. Create authentication.
2. Test authentication.
3. Integrate profiles.
4. Test profiles.
5. Create the panel.
6. Test the panel.

Each modification produces a new state of the system.

If something stops working, we know roughly where to look.

This also makes it possible to use Git to preserve the history.

## Short, reviewable code

Code should not be unnecessarily long.

When a block contains too many responsibilities, it becomes difficult to know what it is doing.

For example, a function that:

- queries a database;
- validates the user;
- transforms data;
- generates a response;
- logs errors;
- sends an email;

may work.

But it may also be difficult to understand and modify.

It is better to separate responsibilities when it makes sense:

```text
validarUsuario()
      ↓
obtenerDatos()
      ↓
transformarDatos()
      ↓
generarRespuesta()
```

This allows each piece to be reviewed individually.

The question is not:

> “How much code can I write?”

But:

> “How can I build something small enough to understand and maintain?”

## Comments explain the code

Comments serve an especially important function when we work with AI.

We can write:

```js
// We check that the user has an active session
// before allowing access to the document.
if (user.isAuthenticated) {
    openDocument();
}
```

The comment does not change how the program works.

But it explains the intention.

This is especially useful when an AI reviews the code again weeks later.

It can observe:

`if (user.isAuthenticated)`

and understand what it does.

But the comment can explain:

why that condition is necessary.

That is why it is advisable to use comments to explain:

- intention;
- decisions;
- constraints;
- non-obvious behaviors;
- reasons for keeping a particular logic.

It is not necessary to comment every line.

A good comment explains what is not evident from reading the code alone.

## Code that can be read

An application must not only be able to run.

It should also be possible to understand it.

That is why it matters to:

- use clear names;
- separate responsibilities;
- avoid unnecessarily long functions;
- maintain coherent structures;
- comment on important decisions;
- document contracts.

For example:

`const usuarioActual = obtenerUsuarioActual();`

is more understandable than:

`const x = getData();`

Code thus becomes a form of communication between people and machines.

And, in an AI-assisted project, also between different artificial intelligences.

## The project's external memory

As we saw earlier, an AI can lose context.

That is why the project needs memory outside the conversation.

We can use:

```text
/docs
    arquitectura.md
    contrato.md
    decisiones.md
    instrucciones.md
    modulo-usuarios.md
```

These documents make it possible to reconstruct the context.

We can tell a new AI:

> “First read arquitectura.md and contrato.md. Then review modulo-usuarios.md. Do not modify anything yet. Explain to me how you understand the system.”

This is very different from starting a conversation from scratch.

Documentation becomes a kind of shared external memory.

## One document for each important decision

Not everything needs to be documented.

But some decisions should be recorded.

For example:

```text
Decision:

The frontend will not access the database directly.

Reason:

Every operation will go through the backend to centralize
authentication and permission control.
```

This can prevent a later AI from proposing an incompatible solution.

Documentation allows us to say:

> “We are not starting from scratch. A decision already exists.”

## The project as a cumulative conversation

We can think of AI-assisted development as a conversation that accumulates in different media.

One part is in the conversation with the AI; another in the files; another in Git; another in the contracts; another in the documentation; another in the tests.

We do not need to rely on a single conversation to preserve the whole history.

The conversation can change.

The documentation remains.

*Continues in: “Creating with AI: from text to project (3/4)”.*

</div>
