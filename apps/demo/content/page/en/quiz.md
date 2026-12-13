---
title: "Quiz"
description: "A self-check quiz written as a Markdown quiz fence."
slug: "quiz"
status: publish
locale: en
translationKey: quiz
navOrder: 5
---

Authors write the quiz below in Markdown; the build turns it into a Quiz
block. Answers are checked in the browser and nothing is stored.

```quiz title="Bootstrap basics"
## Which class makes a primary button?

- [x] `.btn-primary`
  > Bootstrap's contextual button class.
- [ ] `.button-primary`
- [ ] `.primary`

Moo UI keeps Bootstrap's own class names.

## Which of these are Bootstrap breakpoints?

- [x] `md`
- [x] `lg`
- [ ] `huge`
  > Bootstrap's largest breakpoint is `xxl`.

## Which file does a Moo UI Astro site import for styles?

- [ ] A copy of Bootstrap's *compiled* CSS
- [x] The published **Moo Core** stylesheet, `moo-ui.css`
- [ ] Nothing, styles are inlined

Read more in the [setup guide](/guide/setup/).

## Which landscape is this?

![Landscape photo](/images/quiz/winter-ridge.webp)

- [ ] A sand dune
- [x] A snowy ridge
- [ ] A lake

## Which photo shows sand dunes?

- [ ] ![](/images/quiz/misty-lake.webp) Misty lake
  > Water and fog, no sand.
- [x] ![](/images/quiz/dunes.webp) Dunes
- [ ] ![](/images/quiz/green-valley.webp) Green valley
```
