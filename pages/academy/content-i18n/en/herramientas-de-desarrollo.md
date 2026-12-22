---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Development Tools (1/3)"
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

# Development Tools

## Central question

What tools does a humanist need to understand in order to move from using technology to building with it?

## Central idea

Developing software is not only about learning to program.

Before writing code we need to learn to work with the tools that make it possible to create, modify, test, organize, and publish that code.

- A terminal.
- A text editor.
- A repository.
- A version control system.
- A server.
- A deployment platform.
- A browser.
- A cloud account.
- A command-line interface.

At first, these tools may seem disconnected from one another.

But they form a system.

Understanding that system allows a person who does not come from engineering to begin building technology progressively.

The question is not:

> “Do I know how to program?”

The initial question is:

> “Do I know how to work with the tools that allow an idea to become something that works?”

## The computer as a working tool

When we use a computer, we normally think of the applications we see.

- A browser.
- A word processor.
- A messaging application.
- A video platform.

But beneath those interfaces there is another layer.

- Files.
- Folders.
- Processes.
- Programs.
- Servers.
- Networks.
- Operating systems.
- Configurations.

For a long time, these layers were hidden from the user.

That made using computers simpler.

But it also had a consequence:

many people learned to use technology without learning how the technology they were using works.

Digital literacy for humanists seeks to partially cross that layer.

Not to turn everyone into engineers.

But to give them enough understanding to be able to build.

## The terminal

One of the first tools that may seem strange is the terminal.

Instead of clicking on icons, we write instructions.

For example:

`pwd`

we can ask the computer to tell us where we are.

With:

`ls`

we can see what files exist in that place.

With:

`cd proyecto`

we can enter a folder.

The terminal seems less friendly than a graphical interface.

But it has a powerful characteristic:

it lets us converse directly with the system through precise instructions.

### The terminal is not programming

It is important to distinguish the two.

Using a terminal does not necessarily mean programming.

We can use commands to:

- move between folders;
- create files;
- copy them;
- delete them;
- install tools;
- run programs;
- look up information;
- start servers;
- connect to external services.

The terminal is, in a certain sense, a control interface.

Learning to use it helps us understand that the computer is not only a collection of windows.

It is a system that can receive instructions.

## Termux: taking the terminal to the phone

On Android there is a tool that is especially interesting for this learning:

Termux.

Termux makes it possible to use a terminal environment directly from an Android device.

A practical precaution: it is advisable to install it from F-Droid or from GitHub, which are the sources recommended by the project itself. The Google Play version has limitations, and it cannot be mixed with the F-Droid one because they are signed with different keys.

This has an important pedagogical consequence.

Development is no longer necessarily tied to a traditional computer.

We can start experimenting with:

- files;
- commands;
- programs;
- servers;
- Git;
- code;
- automations.

Even from a phone or a tablet.

The goal is not to turn the mobile device into a professional engineering workstation.

The goal is to understand something more fundamental:

we can interact directly with the system that runs our tools.

## Files are the building material

Before thinking about large programs, we need to understand something much simpler:

a project is made up of files.

A file can contain:

- text;
- code;
- configuration;
- data;
- instructions;
- documentation.

A folder makes it possible to organize those files.

For example:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
└── README.md
```

This may seem trivial.

But understanding this structure is fundamental.

A software project does not magically appear inside an application.

It is made up of pieces that we can observe, modify, and reorganize.

## The code editor

We also need a tool for working with those files.

- It can be a graphical editor.
- It can be an editor inside the terminal.
- It can be a mobile application.

What matters is not to start by using the most sophisticated tool.

What matters is being able to do something much more basic:

open a file, understand it, modify it, and save it.

When a person begins to do this, an important change takes place.

Software stops being something they only consume.

It begins to become something they can modify.

## Git: remembering the changes

As our projects grow, a problem appears.

What happens if we modify something and then it stops working?

What was happening before?

Which file did we change?

Which part did we delete?

How do we go back?

This is where Git comes in.

Git makes it possible to record the history of a project.

We can imagine it as a memory of the development process.

Instead of having only:

`proyecto-final/`

we can have a history of how we got there.

This makes it possible to experiment more safely.

We can change. Test. Make mistakes. Go back. Try again.

Git transforms development into a much more reversible process.

## GitHub: saving and sharing the project

Git and GitHub are not exactly the same thing.

Git is a version control tool.

GitHub is a platform for hosting Git repositories and collaborating around them.

A project can be on our device and also in a remote repository.

For example:

```text
device
   ↓
  Git
   ↓
GitHub
```

This gives us a remote copy of the project and makes it easier to work with other people or with different devices.

It also changes our relationship with the code.

The project stops being simply a folder lost somewhere on our computer.

It can become an identifiable, versioned, and shareable object.

*Continues in: “Development Tools (2/3)”.*

</div>
