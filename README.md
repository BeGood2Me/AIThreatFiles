# AI Threat Files

Real AI attacks. Plain English.

Static site (Astro) plus a GitHub Actions ingest pipeline. Incident data lives in `data/` in this repository.

## Local development

```bash
npm install
npm run dev
```

## Ingest pipeline (no AI)

The daily job **does not use OpenAI or any LLM**. It:

1. Fetches RSS feeds  
2. Pre-filters by age, keywords, and seen URLs  
3. Applies rule-based relevance checks  
4. Groups likely duplicates  
5. Writes **`data/queue/YYYY-MM-DD/`** files for review (nothing is published automatically)

```bash
npm run pipeline:fetch    # fetch + pre-filter only
npm run pipeline:dry      # full run, no writes
npm run pipeline          # full run, updates seen + queue + logs
```

Published incidents under `data/incidents/` are added manually (or via a future editorial step), not by the workflow.

On GitHub: **Actions → Daily ingest → Run workflow** (also runs at 06:00 UTC).

## Sources

Edit `data/sources.json` or regenerate Google News feeds with:

```bash
npm run sources:generate
```