# HR Policy Copilot

Local-only chatbot that answers HR policy questions using RAG over documents stored in GCS and indexed via Vertex AI RAG Engine. Chat-only, no auth, no RBAC. Responses stream token-by-token.

## Architecture

```
Browser (localhost:5173, Vite + React + TS)
     │  POST /chat (SSE response)
     ▼
FastAPI (localhost:8000)
     │  StreamingResponse wrapping runner.run_async()
     ▼
ADK LlmAgent (Gemini 2.0 Flash)
     │  tools: search_hr_policies, retrieve_document
     ▼
Vertex AI RAG Engine     ←  corpus (auto-chunks, embeds, indexes)
GCS bucket               ←  raw HR policy files (import source)
```

Everything runs on the developer's laptop against real GCP services. Nothing is deployed.

## Directory layout

```
app/                    Python: FastAPI + ADK agent
  config.py             loads .env, calls vertexai.init()
  tools.py              search_hr_policies, retrieve_document
  agent.py              root_agent = LlmAgent(...)
  main.py               FastAPI app, POST /chat streams SSE
  ingest_docs.py        one-off: seed_docs/ → GCS + RAG Engine corpus
  seed_docs/            drop HR PDFs/txt here before ingesting
  requirements.txt
  .env                  local secrets (gitignored)

web/                    Vite + React + TypeScript SPA
  src/
    lib/api.ts          streamMessage() async generator over fetch ReadableStream
    components/
      ChatUI.tsx        holds messages + session id, appends chunks
      MessageList.tsx   user/assistant bubbles
      MessageInput.tsx  textarea + send
    App.tsx
    main.tsx
```

## Tech stack

- **Backend:** Python 3.11+, FastAPI, uvicorn, google-adk, google-cloud-aiplatform, google-cloud-storage
- **Frontend:** Node 20+, Vite, React 18, TypeScript
- **Cloud:** Vertex AI (Gemini + RAG Engine), Google Cloud Storage
- **Auth to GCP:** Application Default Credentials only — no service account keys

## Setup (one-time)

**GCP:**
1. Project with billing, `us-central1` as default region
2. APIs enabled: Vertex AI, Cloud Storage
3. GCS bucket for docs
4. RAG Engine corpus: create via SDK (`rag.create_corpus(display_name="hr-policies", embedding_model_config=...)`) and note the corpus resource name
5. `gcloud auth application-default login`

**Backend:**
```bash
cd app
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # fill in GCP_PROJECT_ID, GCS_BUCKET, RAG_CORPUS_NAME
```

**Frontend:**
```bash
cd web
npm install
```

## Common commands

```bash
# Seed the corpus (run whenever seed_docs/ changes)
cd app && python ingest_docs.py

# Start backend (from app/)
uvicorn main:app --reload --port 8000

# Start frontend (from web/)
npm run dev

# Smoke-test the streaming API (watch chunks arrive)
curl -N -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"parental leave policy","session_id":"test1"}'
```

Backend: http://localhost:8000 · Frontend: http://localhost:5173

## Streaming contract

`POST /chat` returns `text/event-stream`. Each event is a JSON payload with a `text` field containing a delta:

```
data: {"text": "According to "}

data: {"text": "the parental leave policy, "}

data: {"text": "employees are entitled to..."}

data: [DONE]
```

Frontend consumes this with `fetch` + `ReadableStream` (not `EventSource`, since we need POST). See `web/src/lib/api.ts` — `streamMessage()` is an async generator that yields each text chunk. `ChatUI.tsx` appends each chunk to the current assistant message so the UI updates live.

## Environment variables (app/.env)

```
GCP_PROJECT_ID=hr-copilot-<initials>
GCP_LOCATION=us-central1
GCS_BUCKET=hr-copilot-docs-<initials>
RAG_CORPUS_NAME=projects/<project-id>/locations/us-central1/ragCorpora/<corpus-id>
```

Frontend has no env vars — backend URL is hardcoded to `http://localhost:8000` in `src/lib/api.ts`.

## Conventions

- **Chunking:** ~800 characters, 100 char overlap. Configured via `TransformationConfig` in `ingest_docs.py`. RAG Engine manages chunk storage and retrieval internally.
- **Session IDs:** frontend generates one `crypto.randomUUID()` per browser session and passes it to every `/chat` call. Backend uses it as ADK session key so multi-turn conversation works.
- **CORS:** FastAPI allows `http://localhost:5173` only. If you change Vite's port, update `main.py`.
- **Document formats:** RAG Engine handles PDF, TXT, and other formats natively. No client-side parsing needed.

## Streaming implementation notes

- Backend uses `runner.run_async()` which yields `Event` objects. Filter for `event.content.parts[*].text` to get text deltas; ignore tool-call events unless you want to surface "searching..." UI.
- Wrap the generator in `fastapi.responses.StreamingResponse(gen, media_type="text/event-stream")`. Do NOT set `Content-Length`.
- Send a final `data: [DONE]\n\n` line so the client knows to stop reading.
- On the client, buffer partial SSE frames — a single `reader.read()` chunk can contain half of one event and the start of another. Split on `\n\n` and keep the tail as a buffer for the next iteration.
- Disable proxy buffering if you ever front this with one (`X-Accel-Buffering: no`). Not an issue for local uvicorn.

## Gotchas

- RAG Engine imports are asynchronous — files may take a few minutes to become queryable after `import_files()` returns. If a fresh ingest returns 0 results, wait and retry.
- `gcloud auth application-default login` is per-machine and per-user. Rerun if creds expire.
- The ADK `Runner` expects a session to exist before running. `main.py` calls `session_service.create_session(...)` on first message for a given `session_id`.
- Gemini 2.0 Flash is the default model. Switching to 2.5 Pro increases latency ~3× but improves multi-hop reasoning.
- Streaming + React strict mode: `useEffect` runs twice in dev, so guard stream-start with a ref if you kick it off from an effect.

## What's intentionally NOT here

- No auth (Firebase, OAuth, etc.)
- No RBAC / admin panel
- No document upload UI — ingestion is script-only
- No deployment (no Cloud Run, no Vercel, no Docker)

If any of these get added later, update this file.
