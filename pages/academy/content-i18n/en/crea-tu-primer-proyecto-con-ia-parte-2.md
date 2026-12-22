---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Create your first project with artificial intelligence (2/4)"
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

# Create your first project with artificial intelligence — part 2 of 4

*Continued from: “Create your first project with artificial intelligence (1/4)”.*

## Step 3 — Create the structure of your first application

### Objective

Create the basic files of a website.

We will use three technologies:

- HTML;
- CSS;
- JavaScript.

You do not need to learn them completely before using them.

We are going to learn them as we build.

### Actions

Inside the project folder, create:

```text
mi-proyecto/
├── index.html
├── style.css
└── script.js
```

Each file will have a different function.

**HTML**

Defines the structure and content of the page.

**CSS**

Defines how it is presented visually.

**JavaScript**

Makes it possible to add behavior and interaction.

We can picture it like this:

```text
HTML
↓
structure

CSS
↓
appearance

JavaScript
↓
behavior
```

### Learning prompt

```text
I am creating my first website.

I want to use three files:

index.html
style.css
script.js

Explain to me what each one does and how they relate to each other.

Then help me create a minimal version of each file so that I can open the site in a browser.

I want the code to be short, clear and easy to review.

Include brief comments in the important parts of the code to explain what each block does.

Do not add unnecessary features.

I want to understand what we are building before continuing.
```

### Result

You now have the basic structure of a web application.

It is still very simple.

That is exactly what we want.

---

## Step 4 — Make your first page work

### Objective

See how a written idea becomes something visible.

Now we are going to turn the initial structure into a page.

### Actions

1. Open `index.html`.
2. Add the content of your project.
3. Connect `style.css`.
4. Connect `script.js`.
5. Open the page in a browser.
6. Look at the result.
7. Change some part of it.
8. Open it again.
9. Check what changed.

At this moment, something important happens.

The code stops being abstract text.

It begins to produce a result.

You can change a word and see it appear.

You can modify a style and watch how the page changes.

You can add an interaction and check how it responds.

### Learning prompt

```text
I want to turn my idea into a first working web page.

My project is:

[PROJECT DESCRIPTION]

Help me implement only a first minimal version.

I want to work with:

index.html
style.css
script.js

Give me the code needed for each file separately.

The code must be:

· short;
· simple;
· modular;
· easy to read;
· easy to modify;
· easy for another artificial intelligence to review.

Include brief comments to explain the important blocks.

Do not add features I do not need yet.

Then explain to me how to test the page and what I should observe.
```

### Result

You have your first application running locally.

This is an important moment:

you are no longer only using technology. You are building with it.

---

## Step 5 — Save your first version with Git

### Objective

Learn to preserve the history of our project.

From now on, we will assume that any change can cause a problem.

That is why we need to be able to go back.

Git allows us to record versions.

### Actions

1. Initialize Git in the project.
2. Check which files it recognizes.
3. Save the first version.
4. Modify the project.
5. Check what changed.
6. Save a new version.
7. Look at the difference between the two.

The principle is simple:

```text
change
↓
check
↓
version
↓
new change
↓
new version
```

This lets you experiment without feeling that every modification destroys what came before.

### Learning prompt

```text
I am working on my first project and I want to learn Git from scratch.

I am using Termux.

I want to:

1. initialize Git;
2. check the status of the project;
3. save my first version;
4. modify a file;
5. check what changed;
6. save a second version.

Give me the commands one by one.

Explain to me what each command means and what I should observe after running it.

I do not want to memorize commands.

I want to understand what problem Git solves and why each step is necessary.
```

### Result

Now your project has memory.

You can experiment knowing that there is a history of changes.

---

## Step 6 — Upload the project to GitHub

### Objective

Save the project in a remote repository and learn to work with it.

Git and GitHub are not the same thing.

Git records the history of the project.

GitHub makes it possible to host and share that repository.

We can represent it like this:

```text
your device
↓
Git
↓
GitHub
```

### Actions

1. Create a repository on GitHub.
2. Connect your local project to that repository.
3. Make the first push.
4. Check that the files appear on GitHub.
5. Make a local modification.
6. Save the change with Git.
7. Push it again.
8. Check that GitHub reflects the new version.

### Learning prompt

```text
I want to learn to use GitHub to store my first project.

I have a local project in Termux and I am already managing it with Git.

I want to learn to:

1. create a repository on GitHub;
2. connect it to my local project;
3. do the first push;
4. check that the files arrived correctly;
5. modify the project;
6. create a new version;
7. upload it to GitHub again.

Explain each step to me in a simple way.

When I need to use the terminal, give me the exact command.

Do not assume that I know GitHub.

If there is any difference between Git and GitHub that is important for understanding the process, explain it briefly.
```

### Result

Your project now has a remote, versioned copy.

This means that you can work more safely.

---

## Step 7 — Publish your site with Render

### Objective

Turn the project that runs on our device into a site accessible from the Internet.

We will use Render as an example. Other platforms, such as Vercel, work with the same logic: they connect to a GitHub repository and publish what it contains.

Until now:

```text
idea
↓
code
↓
Git
↓
GitHub
```

Now we add:

```text
GitHub
↓
Render
↓
Internet
```

### Actions

1. Create or open an account on Render.
2. Connect GitHub.
3. Select the repository.
4. Configure the service you need.
5. Make the first deployment.
6. Wait for the build.
7. Open the URL provided by Render.
8. Check that your site works from the Internet.

Now there is a fundamental difference.

You no longer have only:

“a folder with files”.

You have:

an application that other people can visit.

### Learning prompt

```text
I want to publish my first website using GitHub and Render.

My project currently:

· works locally;
· is saved with Git;
· is hosted on GitHub.

I want to connect it to Render and get a public URL.

Act as my deployment instructor.

Explain to me:

1. what deploying an application means;
2. how GitHub and Render are related;
3. what type of service I need for my project;
4. what configuration I should use;
5. how to check whether the deployment worked;
6. how to interpret the errors if the deployment fails.

I want to move forward step by step.

Do not give me instructions that depend on configurations we have not checked yet.
```

### Result

Your first application is available on the Internet.

This is another conceptual leap:

```text
code
↓
server
↓
Internet
↓
user
```

---

*Continues in: “Create your first project with artificial intelligence (3/4)”.*

</div>
