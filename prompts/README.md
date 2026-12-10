# AI Prompt History

This folder contains the complete AI session used to build this assessment, exported
directly from the tool — **not summarised, edited or converted**.

## Files

- `opencode-session-ses_*.json` — the full JSON export of the AI session, produced with
  `opencode export <sessionID>`. It includes every message, tool call and tool output in
  the order they occurred.
- `ASSESSMENT_BRIEF.md` — a verbatim copy of the task brief that was provided to the
  assistant, included for context.

## Tool

- **opencode** (AI coding agent CLI), version 1.18.35.

## Reproducing the export

```bash
opencode session list
opencode export <sessionID> > prompts/opencode-session-<sessionID>.json
```

The export retains local absolute file paths as emitted by the tool. No real secrets or
production credentials are present.
