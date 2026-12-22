---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Development Tools (2/3)"
tags:
- alfabetizacion-digital
- desarrollo
- terminal
- termux
- github
- render
- cli
- herramientas
- humanidades-digitales
---

<div align="justify">

# Development Tools — part 2 of 3

*Continued from: “Development Tools (1/3)”.*

## The cloud is not magic

When we hear expressions such as:

> “It's in the cloud.”

it seems as if our files had simply vanished to some abstract place.

But no.

The cloud is still computing infrastructure.

It is computers. Servers. Networks. Storage systems. Services.

The fundamental difference is that they are not necessarily computers that we physically own.

Understanding this helps remove part of the mystery that surrounds modern development.

## Render: turning code into an accessible application

We may have a project working on our device.

But that does not mean that another person can access it from the Internet.

For that we need to deploy it.

Platforms such as Render or Vercel let us connect our project to infrastructure that can run our application and make it accessible from the Internet.

We can imagine the process:

```text
code
  ↓
GitHub
  ↓
Render
  ↓
server
  ↓
Internet
  ↓
user
```

This represents an important conceptual leap.

Our code stops existing only on our device.

It begins to exist as a service that other people can use.

## The server

A server is not some completely different kind of computer.

It is, fundamentally, a computer that is available to handle requests.

When someone visits a web page, their device makes a request.

A server receives that request.

It processes something.

And it returns a response.

We can simplify it like this:

```text
user
   ↓
request
   ↓
server
   ↓
processing
   ↓
response
   ↓
user
```

Understanding this cycle is one of the first great doors into web development.

## CLI: talking to services

CLI stands for Command Line Interface.

Many technology platforms provide CLI tools.

### CLI as an intermediary language

One of the most important consequences of command-line interfaces is that they make it possible to reduce dependence on complex graphical interfaces.

A platform such as Google Cloud can contain hundreds of options, menus, and settings. A database can have its own interface. A service may require learning an entire platform before it can be used.

The CLI allows another strategy.

We can ask an artificial intelligence:

> “I want to do X. I am using this service. What command do I need to run?”

AI can help us transform our intention into an executable instruction.

In this way, the person does not need to start by learning the platform's entire interface. They can start with the problem they want to solve.

AI then works as a translation layer between human language and the operational language of digital tools.

The process can be repeated:

```text
intention → AI → command → execution → result → interpretation → next command
```

This makes it possible to learn while building.

This makes it possible to do from the terminal things that we could also do through a graphical interface.

For example:

`gcloud ...`

makes it possible to interact with Google Cloud through commands.

This can be used to:

- configure projects;
- authenticate accounts;
- manage services;
- look up resources;
- deploy applications;
- work with APIs;
- configure certain artificial intelligence services.

The advantage is that we begin to understand that many of the actions that seem “magical” within a web platform are simply instructions that we can execute explicitly.

## Google Cloud and credentials

When we work with artificial intelligence through cloud services, another fundamental concept appears:

credentials.

A service needs to know who is performing a given operation and what permissions they have.

That is why we may come across:

- projects;
- accounts;
- authentication;
- permissions;
- keys;
- APIs;
- quotas;
- billing.

For example, to use certain Google Cloud services we may need to set up a project and enable the corresponding APIs.

The terminal makes it possible to perform many of these operations through CLI tools.

This may seem complex at first.

But behind it there is a simple idea:

a service needs to know who you are, what you want to use, and whether you are authorized to do so.

## Credit and cost

Working with artificial intelligence services also introduces a dimension that a humanist must understand:

infrastructure has costs.

An application can use:

- processing;
- storage;
- traffic;
- artificial intelligence models;
- databases;
- servers.

That is why it is important to distinguish between:

having access to a tool and being able to use it indefinitely at no cost.

Promotional credits, free quotas, and no-cost plans can be very useful for learning and experimenting.

But they are part of an economic system.

Understanding it is also digital literacy.

## Environment variables

When an application needs a password, an API key, or a credential, we should not write it directly into the code.

We can use environment variables.

For example:

`API_KEY=...`

The fundamental idea is to separate:

the code from the secrets needed to run it.

This introduces an essential security practice.

We must never accidentally publish private credentials in a public repository.

If a credential does get published by mistake, deleting the file is not enough: Git preserves the history and the key is still there. You have to **revoke it** in the service that issued it and create a new one. The sooner this is done, the lower the risk.

## The browser as a laboratory

Nor is the browser only a tool for consuming content.

It can become a laboratory.

We can open the developer tools and observe:

- HTML;
- CSS;
- JavaScript;
- network requests;
- responses;
- errors;
- storage;
- console.

This lets us observe what happens behind a web page.

A page stops being a completely closed surface.

We begin to observe its components.

## Errors are information

One of the most important psychological changes when starting to develop is changing our relationship with errors.

An error does not necessarily mean:

> “I don't know how to do this.”

It can mean:

> “The system has just given me information about what I did.”

A message such as `SyntaxError` is telling us that there is a syntax problem.

A `404` error indicates that a resource was not found.

A `500` error indicates that a problem occurred on the server.

Errors are signals.

Learning to read them is a fundamental skill.

*Continues in: “Development Tools (3/3)”.*

</div>
