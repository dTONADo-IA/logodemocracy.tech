---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Development with a team of artificial intelligences (3/4)"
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

# Development with a team of artificial intelligences — part 3 of 4

*Continued from: “Development with a team of artificial intelligences (2/4)”.*

## AI needs context, but the context must be organized

It is not simply a matter of giving the AI enormous amounts of information.

More context does not always mean better context.

A project can contain thousands of lines of code.

Handing over everything indiscriminately can make the task harder.

We need to select:

- what it must know;
- what it does not need to know;
- which file it must modify;
- which contract it must respect;
- which behavior must not change.

That is why we can think of context as a design tool.

The question is not:

> “How do I give it all the information?”

But:

> “What is the minimum information necessary for it to be able to make a good decision?”

## The collaboration protocol

We can turn all this into a procedure.

1. **Define the objective.** The humanist explains what they want to achieve.
2. **Consult the project manager.** The AI analyzes the problem and proposes a solution.
3. **Establish or update the contract.** The rules that the different parts must respect are defined.
4. **Prepare the context.** The AI is given:
    - objective;
    - relevant architecture;
    - contract;
    - necessary files;
    - constraints;
    - previous decisions.
5. **Generate technical instructions.** The project manager produces concrete instructions for the developer.
6. **Implement.** The developer modifies the code.
7. **Audit.** Another AI reviews the implementation.
8. **Evaluate sufficiency.** An independent AI determines whether the observations found require immediate action.
9. **Test.** The system is run.
10. **Document.** Important decisions are incorporated into the project's documents.
11. **Continue.** The project moves on to the next problem.

We can represent it like this:

```text
human intention
       ↓
project manager
       ↓
contract + instructions
       ↓
developer
       ↓
code
       ↓
auditor
       ↓
sufficiency evaluator
       ↓
test
       ↓
documentation
       ↓
new context
       ↓
next cycle
```

## The humanist as director of the system

This methodology profoundly changes the user's role.

The humanist does not necessarily become the main programmer.

They can become the director of the building process.

Their responsibility is to keep asking questions such as:

- What are we trying to solve?
- Why are we doing it?
- What part of the system are we modifying?
- What contract must we respect?
- What could break?
- How do we know that it works?
- What problem comes next?

AI contributes technical capabilities.

The human contributes:

- purpose;
- judgment;
- context;
- priorities;
- values;
- decisions.

Collaboration works when those capabilities complement each other.

## Verifying does not mean distrusting everything

Auditing an artificial intelligence does not mean assuming that everything it produces is wrong.

It means recognizing that it can make mistakes.

An AI can:

- misinterpret an instruction;
- invent a function;
- use an API incorrectly;
- modify the wrong file;
- break a dependency;
- forget a constraint;
- assume a decision we never made.

That is why we need verification.

But we must not fall into the opposite extreme either:

endlessly reviewing every detail until it prevents the project from moving forward.

Auditing must be subordinate to the objective.

## The criterion of sufficiency

An especially useful question during development is:

> “What do we need to demonstrate before continuing?”

Suppose we are building a function.

We can establish:

Criteria for continuing:

- ✓ the function meets the objective;
- ✓ it does not break existing functions;
- ✓ it respects the contract;
- ✓ it passes the tests;
- ✓ it does not introduce an obvious security problem.

If those conditions are met, we can continue.

It will always be possible to find one more improvement.

But improving is not the same as needing to correct.

Development requires learning to distinguish the two cases.

## Different intelligences, different perspectives

One of the advantages of using several AIs is that we can ask them to look at the same problem from different perspectives.

For example:

- **Architect AI:** “Is this solution consistent with the architecture?”
- **Developer AI:** “How do we implement this solution?”
- **Auditor AI:** “What problems does this implementation have?”
- **Security AI:** “What vulnerabilities could it introduce?”
- **User experience AI:** “What problems could the user encounter?”
- **Sufficiency AI:** “Does any of these problems prevent us from continuing?”

We do not need to use all of them all the time.

What matters is understanding the principle:

one and the same solution can be evaluated using different criteria.

## Artificial intelligence as a team

This makes it possible to imagine a new form of development.

Instead of:

human → AI → code

we can build:

```text
             ┌── architect AI
             │
human → goal ├── developer AI
             │
             ├── auditor AI
             │
             └── evaluator AI
```

The humanist coordinates.

The artificial intelligences fulfill different functions.

The contracts maintain coherence.

The documents maintain memory.

The tests make it possible to check the result.

The combination produces a working system.

## The most dangerous error: forgetting how we got here

When we work iteratively with AI, a strange phenomenon can appear.

The AI modifies something.

Then another AI modifies something else.

Then we ask for a new function.

Then an error appears.

And nobody remembers exactly why a particular part of the system works that way.

That is why it is important to preserve the relevant decisions.

A decisions document can record:

```text
Decision #07

Date:
2026-03-12

Problem:
The application needed to know which document to send to the assistant.

Decision:
Use the document the user has open by default.

Reason:
Avoid making the user select it again.

Do not modify:
Manual selection, which is kept for other flows.
```

This may seem bureaucratic.

But when the project grows, it becomes memory.

## Documentation as a bridge between intelligences

When a new AI joins the project, we do not need to tell it the whole story in an improvised way.

We can give it:

1. arquitectura.md
2. contrato.md
3. decisiones.md
4. relevant module
5. current task

Documentation then becomes a bridge between different agents.

One artificial intelligence can finish a task.

Another can continue it.

The project maintains continuity even if the agent changes.

This is especially important when we work with free services or with sessions that have context limits.

*Continues in: “Development with a team of artificial intelligences (4/4)”.*

</div>
