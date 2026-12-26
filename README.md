# Code Kabaddi

Write a few lines of code and your team plays kabaddi with them.

**Play it: https://shineyrbl-byte.github.io/code-kabaddi/**

![Code Kabaddi](screenshot.png)

## How to play

- Your program runs ten times a second for each player on your team. `if raiding { … }` is for attack, and the rest is for defence.
- Press **Play the match**, change something, and play again. Then run the league to see your ranking.
- Copy a link to send your team to a friend. They play against your code.

## How it works

- The small language has its own reader and runner in `lang.js`. It never uses `eval`, and a program that loops forever is stopped, so a friend’s link cannot harm your page.
- The league is a round robin between six teams, ranked with Elo ratings.
- A shared team is stored in the link itself. There is no server.

## Run it

Plain HTML, CSS and JavaScript. There is nothing to install or build.

```
npm run dev    # http://localhost:4190
npm test       # checks the rules
```
