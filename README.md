<!-- nnick 2026-12-30 README for the published session-tokens mod -->
# session-tokens

A Claude Code mod that shows how many tokens the current session has used, in a dim line above the prompt:

<!-- nnick 2026-12-30 screenshots from the desktop app -->
![The token line above the prompt](docs/screenshot.png)

After clicking **?**:

![The token line with the descriptions open](docs/screenshot-help.png)

As text:

```
Tokens 1.24M · in 38 · cache write 95k · cache read 1.13M · out 6.2k · 14 requests · ctx 8% · ≈$0.92 est. · replied in 42s · 25m 03s over 64 replies  ⁰˙³˙⁸ ?
```

<!-- nnick 2026-12-30 example of the line with the descriptions open -->
After clicking **?** (labels are bold in the app):

```
Tokens 1.24M · in 38 · cache write 95k · cache read 1.13M · out 6.2k · 14 requests · ctx 8% · ≈$0.92 est. · replied in 42s · 25m 03s over 64 replies  ⁰˙³˙⁸ hide

Tokens = all added up since the session began · in = new uncached input · cache write = new context saved (messages, tool results, files) · cache read = context re-read on every request (cheapest) · out = what Claude wrote · requests = API calls · ctx = how full the context is now · ≈$ est. = list-price estimate, not your bill · replied in = time from your message to the end of the reply · over N replies = all reply times this session added up, and how many replies · /tokens help = more detail
```

<!-- nnick 2026-12-30 what each figure means -->
## What each figure means

| Figure | Meaning |
| --- | --- |
| **Tokens** | Everything below added up, since the session's first message. |
| **in** | New input tokens that were not cached. Usually tiny. |
| **cache write** | Input written to the prompt cache: new context such as your messages, tool results and file reads. |
| **cache read** | Context re-read from the cache on every request. The biggest number, and the cheapest kind of token. |
| **out** | Tokens Claude wrote: replies, thinking and tool calls. |
| **requests** | API calls made. One turn can make many, one per tool step. |
| **ctx** | How full the context window is right now. Not a total. |
| **≈$ est.** | List-price estimate of the session's cost, not your bill. Inside a subscription plan usage isn't charged in dollars. |
| **replied in** | Time of the last reply, from sending your message to the end of the reply. While a reply runs it counts up, `replied in 12s…`. | <!-- nnick 2026-12-31 "replying" folded into "replied in" -->
| **… over N replies** | All reply times this session added up, and how many replies, e.g. `25m 03s over 64 replies`. Read from the transcript, so it includes replies from before the mod loaded. Time you spend typing is not counted. | <!-- nnick 2026-12-31 added -->
| **⁰˙³˙⁸** | The mod's version, in small (superscript) letters at the end. |
| **?** | Opens a second line with these descriptions in short; **hide** closes it. |

<!-- nnick 2026-12-30 hover replaced by the ? button -->
Click **?** at the end of the line to see these descriptions in short under it (after an empty line). <!-- nnick 2026-12-30 empty line noted -->

<!-- nnick 2026-12-30 /tokens command documented -->
## The `/tokens` command

- `/tokens` hides the line, or shows it again.
- `/tokens help` prints the table above as a list with bold labels, and opens the **?** descriptions under the line. <!-- nnick 2026-12-30 help also opens the descriptions -->

<!-- nnick 2026-12-30 screenshot of /tokens help output -->
![What /tokens help prints](docs/screenshot-tokens-help.png)

## Notes

- **Totals** are summed from every API response in the session's transcript (each response counted once), from the session's first message. Resuming a session keeps counting; `/clear` starts over. Subagent usage is not included.
- It refreshes after every turn and every 5 seconds during long turns, reading only new transcript bytes. <!-- nnick 2026-12-30 ctx/cost/turn/command bullets moved to the sections above -->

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

<!-- nnick 2026-12-30 update steps added -->
## Update

Fetch the latest from GitHub, then update the mod:

```
claude plugin marketplace update claude-session-tokens
claude plugin update session-tokens@claude-session-tokens
```

Then type `/reload-plugins` in any open session, or start a new one.

- An update only installs something when the `version` in `plugin.json` has gone up. A README or screenshot change alone doesn't change the installed mod.
- `claude plugin list` shows which version you have. The version also shows in small numbers at the end of the token line.

<!-- nnick 2026-12-30 license section added -->
## License

MIT, see [LICENSE](LICENSE).
