# AI Threat Files

Real AI attacks. Plain English.

Static site (Astro) plus a GitHub Actions ingest pipeline. Incident data lives in `data/` in this repository.

## Local development

```bash
npm install
npm run dev
```

## Ingest pipeline

Requires `OPENAI_API_KEY` in `.env` (see `.env.example`).

```bash
npm run pipeline:fetch    # fetch + pre-filter only
npm run pipeline:dry      # full run, no writes
npm run pipeline          # full run, writes data + logs
```

On GitHub, add repository secret `OPENAI_API_KEY`, then run **Daily ingest** under Actions (or wait for the 06:00 UTC schedule).

## Sources

Edit `data/sources.json` or regenerate Google News feeds with:

```bash
npm run sources:generate
```