# Status

The pilot in `docs/PLAN.md` is built.

- `backend/`: FastAPI and SQLite. Seeds `undercover.db` from `data/`, serves the records and enforces claim states and the $1,000 sign-off
- `agent/`: the UnderCover Agent. Its instructions are in `backend/instructions.md`
- `dashboard/`: the queue, each claim with the agent's steps and sign-off, and the instructions
- `e2e/`: Playwright tests, on ports 8010 and 5180 with their own database

Second round (`docs/PLAN.md`):

- Phases 1 and 2 done: the dashboard uses shadcn/ui, muted colors, and Google Sans with Unbounded page headings
- Phase 3 done: every run is saved with its model, decision, tokens, cost and time
- Phase 4 done: the queue has buttons to reset all claims or all sign-offs
- Phase 5 done: `uv run -m backend.score` scores each model's runs, and the Models screen charts them

## Run it

Install once with `uv sync` and `npm install`. The agent needs `OPENROUTER_API_KEY` in `.env`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the backend (port 8000) and the dashboard (http://localhost:5173) |
| `uv run -m agent` | Works every waiting claim in queue order. Needs the backend running |
| `uv run -m agent CLM-1001` | Works one claim |
| `uv run -m backend.score` | Scores every model's runs against the handlers' decisions |
| `npm run check` | Runs every check |

To see the chart, run `uv run -m backend.score`, then open http://localhost:5173/#/models.

To test again, use **Reset all claims** or **Reset all sign-offs** on the queue. The run history is kept. Deleting `undercover.db` removes it.

To run another model, set `MODEL_NAME`, for example `MODEL_NAME=openrouter/free uv run -m agent`.

## Known limits

- The agent works from the policy wording alone, without the claims manual, so some decisions will differ from a handler's. It has not been scored.
- No sign-in, so anyone using the dashboard can sign off. A handler cannot reject a payment there.
- The agent pays its own approvals. An approved claim it did not pay shows as "Not paid".
- New OpenRouter accounts are limited to 20 requests a minute on the default model. The agent waits and retries, so a full run is slow.
