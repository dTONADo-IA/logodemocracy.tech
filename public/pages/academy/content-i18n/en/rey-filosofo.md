---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "6. Philosopher King: cognitive tutor for the development of critical thinking (1/2)"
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

# Philosopher King: cognitive tutor for the development of critical thinking

## Central question

How can artificial intelligence help a person better understand what they read, without thinking for them and without storing on them things they cannot see or discuss?

## Central idea

Philosopher King is the **personalized cognitive tutor** of LogoDemocracy. It accompanies reading comprehension: it helps understand a text, detect its assumptions and return to it with better comprehension. It adapts to the person based on the evidence they themselves produce while reading, and not based on labels.

Your promise is written in the interface itself:

> evidence → learning map → zone of proximal development → adaptation

and adaptation must be able to **be explained and traced**. Everything the system believes about you can be read, discussed and deleted. It's not a note: it's a hypothesis.

The name comes from Plato: in *The Republic*, cities will cease to suffer their ills when philosophers rule, or when those who rule truly philosophise. LogoDemocracy explores another possibility: that anyone can learn to think with that care. That’s why the home screen says “You are the Philosopher King” and states an intention: *we don’t want to capture your attention, we want to give it back to you*.

---

## 1. What it is today and what is proposed

**Working today (beta).**

- **The tutor**, available in the Academy (where it knows the document you are reading), on the Philosopher King page and from SOPHIA and LOGOS.
- **Five optional micro‑tests** that open your profile.
- **The learning hypothesis:** calculated from evidence, explained in words, can be questioned and can be deleted.
- **Personal Library:** five‑document courses on whatever you want to learn.
- **Four tabs:** Home, My learning profile, My Library and My account.
- **Evidence from other modules:** the mathematics of Principia already adds to your hypothesis.

**Proposed, not yet working.**

- Verify comprehension against the key ideas of each document with a fixed rule. Today the AI decides, and it is reported this way.
- Comics: independent authors and open libraries, read in the Academy and linked to this same evidence.
- Record whether you understand better with image or text.
- That “What does it resemble?” and the other modules provide evidence. Today they do not.

## 2. How the tutor converses

Follow a response contract that aims to produce understanding rather than display knowledge:

- Explain clearly, with examples when they help, and do not default to the Socratic method: if the question is direct, answer directly.
- By default answer in two to five short sentences, and expand only if needed.
- **Does not write code.** If requested, refer to another tool, though it can help think through the problem.
- From SOPHIA it knows the analysis attention points, but not their scores: the system removes internal evaluation fields before giving them. From LOGOS it knows its task is to help understand a disagreement, not decide who is right.

Each answer may be accompanied by an explanation of **why it responded that way**, calculated with rules and not with AI.

## 3. The help ladder

In the Academy, each question about a document opens a **comprehension episode**, which ends when you explain the idea in your own words. Meanwhile you can request help by steps, from less to more:

| What you request | What the tutor does | Help level |
|---|---|---|
| Explain in your own words | Compares your explanation with the text | 0 |
| A question or a hint | Guides without giving the full explanation | 1 |
| An example, a comparison, the general idea or step‑by‑step | Supports without solving everything | 2 |
| “Explain it fully” | Gives the complete explanation | 3 |

The episode level is the maximum help you received before managing to explain the idea. It is calculated by the server from its own log, not the browser or the model. Whether the tutor decides you explained it or not (*achieved, partial, not achieved*) is an **AI inference**, and you are indicated as such.

Below “Check your understanding”, at the end of each document, you can explain the central idea in your own words and send it to the tutor; that result is added to your hypothesis.

## 4. The learning hypothesis

It is the core piece. It is built with three types of evidence: the **microtests** (which open it), what happens when **reading with the tutor** (which supports or corrects it) and what **you say** about it. The hypothesis is not stored: it is always recalculated from the evidence with a deterministic engine. The same evidence always produces the same result, and if you delete evidence, the hypothesis changes.

There are two types of hypothesis:

**Form:** how you approach content. The microtests measure three dimensions: how you enter a content (example, principle, analogy or sequence), how you reconstruct what a part is for, and how you detect what a reasoning assumes. The microtest proposes; practice decides. If your successful reading episodes point to a different entry form than the one you marked in the test, the hypothesis goes to *under review*: **the tutor follows practice, not the questionnaire**.

**Proximal development zone:** how much help you need to explain an idea. Each closed episode falls into a zone: *autonomy* (you succeeded without help), *proximal development zone* (with level 1 or 2 help), *high support* (with full help) or *out of reach* (you did not succeed even with full help). It is calculated per document and globally, based on the latest results.

The states are words, never numbers: *initial, sustained, under review* and *questioned by you*. Each hypothesis provides its **why** in simple language, with the evidence that supports it.

*Continues in: «Philosopher King: cognitive tutor for the development of critical thinking (2/2)».*

</div>
