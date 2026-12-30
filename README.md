<!-- nnick 2026-12-30 README for the published session-tokens mod -->
# session-tokens

A Claude Code mod that shows how many tokens the current session has used, in a dim line above the prompt:

```
Tokens 1.24M · in 38 · cache write 95k · cache read 1.13M · out 6.2k · 14 requests · ctx 8% · ≈$0.92 est. · last turn 42s
```

- **Totals** are summed from every API response in the session's transcript (each response counted once), from the session's first message. Resuming a session keeps counting; `/clear` starts over. Subagent usage is not included.
- **ctx %** is how full the context window is right now.
- **Cost** is the engine's local list-price estimate, not your bill (on a subscription, usage inside the plan isn't charged in dollars).
- It refreshes after every turn and every 5 seconds during long turns, reading only new transcript bytes.
- **Turn time**: while a turn runs it counts up (`turn 12s…`); after it ends it shows `last turn 42s` (from sending the prompt to the end of the reply). <!-- nnick 2026-12-30 turn time added -->
- `/tokens` hides or shows the line; `/tokens help` explains each figure. <!-- nnick 2026-12-30 /tokens help added -->

Works in the terminal and in the Claude desktop app's Code tab.

## Install

At the prompt of a terminal session:

```
/plugin install session-tokens --marketplace nnickgit/claude-session-tokens
```

Answer `y` to add the marketplace, then pick a scope (user scope loads it in every session).

Or from a shell:

```
claude plugin install session-tokens --marketplace nnickgit/claude-session-tokens
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `nnickgit/claude-session-tokens`, then Add plugin.

<!-- nnick 2026-12-30 license section added -->
## License

MIT, see [LICENSE](LICENSE).
