---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Create your first project with artificial intelligence (3/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- desarrollo-web
- html
- css
- javascript
- termux
- github
- render
- api
- google-cloud
- cli
- copiloto
- humanidades-digitales
---

<div align="justify">

# Create your first project with artificial intelligence — part 3 of 4

*Continued from: “Create your first project with artificial intelligence (2/4)”.*

## Step 8 — Connect your application to an artificial intelligence

### Objective

Now we are going to incorporate artificial intelligence into the project.

Up to this point we have used AI to help us develop.

Now AI will also be part of the application we are building.

This difference is fundamental.

```text
AI as a copilot
↓
helps us build

AI as a component
↓
is part of what we build
```

### Actions

Depending on the project you chose, we will be able to:

- create or use a project in Google Cloud;
- review the available credits;
- set up the necessary billing;
- enable the corresponding service;
- configure authentication;
- obtain access to an API;
- make a first request;
- receive a response;
- display that response inside our application.

In this step, concepts such as these will appear:

- API;
- authentication;
- credentials;
- permissions;
- environment variables;
- quotas;
- costs.

**An important warning about keys.** An API key must never be written in the code that runs in the browser (the site's HTML, CSS or JavaScript), because anyone can see it by inspecting the page. Calls to the API must go through a server of your own that keeps the key in an environment variable. If your project is only a static site, you will need to add that intermediate piece. Ask the AI to help you design it.

We do not need to learn them all at once.

We will come to understand them because we need to use them.

### Learning prompt

```text
I want to connect my web application to an artificial intelligence service through an API.

I am learning development and I need you to guide me step by step.

My project is currently:

· developed locally;
· versioned with Git;
· hosted on GitHub;
· deployed on Render.

I want to use Google Cloud and the artificial intelligence services available for my account.

First help me determine:

1. what service I need;
2. what I must configure;
3. what credentials or permissions I need;
4. what information must be kept private;
5. how to use environment variables;
6. how to make a first request to the API;
7. how to receive the response;
8. how to display it in my application.

Do not invent configurations.

Before each step, tell me what we are trying to achieve and why.

When we need to use the terminal or a CLI, give me the exact command and explain to me what it does.
```

### Result

Your site begins to communicate with an artificial intelligence.

The application no longer only presents information.

Now it can process a request and receive a response from an AI model.

---

## Step 9 — Develop a feature of your own with AI as copilot

### Objective

Now the most important part of the exercise begins.

Up to this point we have followed a relatively defined path.

Now you must decide what you want your application to do.

AI will be your copilot.

You define the intention.

Artificial intelligence helps translate that intention into technical decisions and code.

### Actions

1. Decide on a new feature.
2. Explain it in natural language.
3. Ask the AI to turn your idea into a specification.
4. Ask it to identify the files that will need to be modified.
5. Ask for technical instructions.
6. Implement the changes.
7. Test the feature.
8. Read the errors.
9. Fix them.
10. Save a new version with Git.
11. Push it to GitHub.
12. Deploy again.

We can represent the process like this:

```text
idea
↓
specification
↓
instructions
↓
code
↓
test
↓
error
↓
correction
↓
Git
↓
GitHub
↓
Render
```

This cycle can be repeated many times.

And that is precisely where real development begins.

### Learning prompt

```text
I want to develop a new feature for my application.

The feature I want is:

[DESCRIBE YOUR IDEA HERE]

Act as my development copilot.

I do not want you to simply write code.

I want you to help me develop the feature by following this process:

1. understand my intention;
2. turn it into a technical specification;
3. identify which files must be modified;
4. explain what should change in each file;
5. propose a simple implementation;
6. write only the necessary code;
7. tell me how to test it;
8. help me interpret the errors;
9. correct them if they appear.

Keep the code modular, short and easy to review.

Do not rewrite entire files if we only need to modify a small part.

Include brief comments in the important blocks.

Do not add features I have not asked you for.

Before modifying the code, explain to me what we are going to do and wait for my confirmation.
```

### Result

Now you are developing a feature of your own.

Artificial intelligence is no longer only a tool that answers questions.

It becomes a copilot within a development process.

---

## Step 10 — Publish your first application

### Objective

Close the complete cycle.

We are no longer learning tools in isolation.

We are integrating them.

### Actions

Before publishing the final version:

1. test the application;
2. check the main features;
3. review the errors;
4. verify that no credentials are exposed;
5. save a stable version with Git;
6. push the version to GitHub;
7. deploy again on Render;
8. open the public URL;
9. test the application from another device;
10. share the result with another person.

The complete sequence is:

```text
IDEA
↓
TERMUX
↓
FILES
↓
HTML + CSS + JAVASCRIPT
↓
GIT
↓
GITHUB
↓
RENDER
↓
API
↓
GOOGLE CLOUD
↓
ARTIFICIAL INTELLIGENCE
↓
APPLICATION
↓
USER
```

And behind all this there is a much more important process:

```text
question
↓
idea
↓
action
↓
result
↓
error
↓
interpretation
↓
correction
↓
learning
↓
new action
```

---

## What you have just learned

When you started, you may have thought that this exercise was about learning:

- Termux;
- Git;
- GitHub;
- Render;
- HTML;
- CSS;
- JavaScript;
- APIs;
- Google Cloud;
- artificial intelligence.

But that was not really the goal.

The goal was to experience a complete development process.

Now you know that an application can begin with an idea expressed in natural language.

That idea can be turned into a specification.

The specification can become code.

The code can be organized into files.

The files can be versioned.

The versions can be stored on GitHub.

The project can be deployed on a server.

The server can communicate with an API.

The API can connect to an artificial intelligence model.

And that whole system can end up as an application that another person can use.

---

*Continues in: “Create your first project with artificial intelligence (4/4)”.*

</div>
