# HR Policy Copilot

A local chatbot that answers HR questions using AI and your company's policy documents.

## Demo 
![demo](https://private-user-images.githubusercontent.com/67901140/625882173-761a2c69-d280-4cc6-b943-246e424b5de2.gif?jwt=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJnaXRodWIuY29tIiwiYXVkIjoicmF3LmdpdGh1YnVzZXJjb250ZW50LmNvbSIsImtleSI6ImtleTUiLCJleHAiOjE3ODQ4MzE0NDIsIm5iZiI6MTc4NDgzMTE0MiwicGF0aCI6Ii82NzkwMTE0MC82MjU4ODIxNzMtNzYxYTJjNjktZDI4MC00Y2M2LWI5NDMtMjQ2ZTQyNGI1ZGUyLmdpZj9YLUFtei1BbGdvcml0aG09QVdTNC1ITUFDLVNIQTI1NiZYLUFtei1DcmVkZW50aWFsPUFLSUFWQ09EWUxTQTUzUFFLNFpBJTJGMjAyNjA3MjMlMkZ1cy1lYXN0LTElMkZzMyUyRmF3czRfcmVxdWVzdCZYLUFtei1EYXRlPTIwMjYwNzIzVDE4MjU0MlomWC1BbXotRXhwaXJlcz0zMDAmWC1BbXotU2lnbmF0dXJlPTYzODcxZmZmY2FjZTdlOTEzMWE2NmE0ODAzM2Y0NjY1NGQyNWE3NDA0M2FiMDBhOWYzNWFiZjU2YjcxYmNlYzMmWC1BbXotU2lnbmVkSGVhZGVycz1ob3N0JnJlc3BvbnNlLWNvbnRlbnQtdHlwZT1pbWFnZSUyRmdpZiJ9.BHdge4qC8_rZ9C-0Kvcdu8p8YHq5ZONVN4xg96qQVSU)


## What it does

- Chat interface where employees type HR questions in plain English
- AI reads your HR policy documents and answers based on them (Retrieval-Augmented Generation)
- Responses stream in real-time, word by word
- Multi-turn conversations — follow-up questions remember context
- Runs entirely on your laptop against GCP services (nothing is deployed)

## How it works

1. You place HR policy documents in the `app/seed_docs/` folder and run `ingest_docs.py`. The script uploads them to Google Cloud Storage and then calls the Vertex AI SDK (`rag.import_files()`) to import them into the RAG Engine corpus, which automatically chunks, embeds, and indexes the content.
2. A user asks a question in the browser. The React frontend sends it to the FastAPI backend.
3. The backend passes the question to a Gemini 2.5 Flash agent (via Google ADK). The agent searches the indexed documents for relevant passages, then generates an answer.
4. The answer streams back token-by-token through Server-Sent Events. The frontend renders it live with markdown formatting.

```
Browser (localhost:5173, Vite + React + TS)
     |  POST /chat (SSE response)
     v
FastAPI (localhost:8000)
     |  StreamingResponse wrapping runner.run_async()
     v
ADK LlmAgent (Gemini 2.5 Flash)
     |  tools: search_hr_policies
     v
Vertex AI RAG Engine     <-  corpus (auto-chunks, embeds, indexes)
GCS bucket               <-  raw HR policy files (import source)
```

## Sample data

Six HR policy documents are included in `app/seed_docs/` so you can try it right away:

| File | Topic |
|------|-------|
| `benefits_handbook.md` | Health insurance, retirement, perks |
| `code_of_conduct.md` | Workplace behavior, ethics |
| `onboarding_guide.md` | New hire checklist, first-week steps |
| `performance_review_policy.md` | Review cycles, rating criteria |
| `remote_work_policy.md` | WFH eligibility, expectations |
| `vacation_leave_policy.md` | PTO, sick leave, holidays |

You can replace or add your own `.pdf`, `.txt`, or `.md` files before ingesting.

## Tech stack

- **Backend:** Python 3.11+, FastAPI, Google ADK, Vertex AI, Google Cloud Storage
- **Frontend:** React 18, TypeScript, Vite
- **AI Model:** Gemini 2.5 Flash
- **Auth to GCP:** Application Default Credentials (no service account keys)

## Architecture Decisions

### 2-Tier Architecture (Source of Truth)

The system is deliberately split into two tiers:

- **Tier 1 — Storage & Retrieval:**
  - **GCS bucket** is the authoritative source of truth. Raw HR policy documents live here.
  - **Vertex AI RAG Engine** is the retrieval layer. Documents are imported from GCS into the RAG corpus, which chunks, embeds, and indexes them for semantic search. The corpus is a derived view of GCS and can always be rebuilt by re-running `ingest_docs.py`.
- **Tier 2 — Application:** The backend (FastAPI server, ADK agent, RAG tools) and the React frontend. Entirely stateless — no data is stored here. The agent queries Vertex AI RAG Engine for relevant passages and uses Gemini to generate answers.

This separation means HR documents can be updated independently of application code, and the corpus can be fully re-ingested without touching the application.

## Future Plans

### Private Cloud Deployment (VPC)

To restrict access to employees only and eliminate public exposure:

- Deploy the backend into a GCP VPC with private subnets (no public IP)
- Expose the service only via an internal load balancer, reachable only from within the corporate network
- Connect employees via Cloud VPN or Cloud Interconnect
- Lock down the GCS bucket and Vertex AI APIs to the VPC using VPC Service Controls

This makes the agent a true private cloud service — inaccessible from the public internet and visible only to employees on the company network.

### Containerisation & Scaling (Docker + Kubernetes)

- Package the backend and frontend as Docker images
- Deploy to a Kubernetes cluster (e.g. GKE) using `Deployment` resources
- Add a `HorizontalPodAutoscaler` (HPA) to scale pods automatically under load
- Place a Kubernetes `Service` (LoadBalancer type) in front of the pods to distribute traffic evenly

This enables the system to handle many concurrent employees without manual intervention and makes deployments and rollbacks straightforward.

## Project structure

```
app/                    Python: FastAPI + ADK agent
  config.py             loads .env, calls vertexai.init()
  tools.py              search_hr_policies tool
  agent.py              root_agent = LlmAgent(...)
  main.py               FastAPI app, POST /chat streams SSE
  ingest_docs.py        one-off: seed_docs/ -> GCS + RAG Engine corpus
  seed_docs/            drop HR PDFs/txt/md here before ingesting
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

## Setup

### GCP (one-time)

1. **Create a GCP project** with billing enabled. Note the project ID.

2. **Enable APIs:**
   - Vertex AI API
   - Cloud Storage API

3. **Create a GCS bucket** — this is where `ingest_docs.py` will upload your documents before importing them into the RAG corpus:
   ```bash
   gsutil mb -l us-central1 gs://hr-copilot-docs-YOUR_INITIALS
   ```

4. **Create a RAG Engine corpus** from the Google Cloud Console:
   - Go to **Vertex AI → RAG Engine** in the console
   - Click **Create Corpus** and set the display name to `hr-policies`
   - Once created, copy the full corpus resource name (it looks like `projects/<project-id>/locations/us-central1/ragCorpora/<corpus-id>`)

   Save the full corpus resource name — you'll need it for `.env`. The `ingest_docs.py` script uses this corpus name to call `rag.import_files()`, which tells the RAG Engine to chunk, embed, and index the uploaded documents.

5. **Authenticate locally:**
   ```bash
   gcloud auth application-default login
   ```

### Backend

```bash
cd app
python -m venv .venv

# Linux/macOS
source .venv/bin/activate
# Windows
.venv\Scripts\activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and fill in your values (see [Environment variables](#environment-variables) below).

### Frontend

```bash
cd web
npm install
```

### Ingest documents

Run the ingestion script. It reads all `.pdf`, `.txt`, and `.md` files from `app/seed_docs/`, uploads them to your GCS bucket, and then calls the Vertex AI SDK to import them into the RAG corpus (which chunks, embeds, and indexes them automatically):

```bash
cd app
python ingest_docs.py
```

> **Note:** RAG Engine imports are asynchronous. Documents may take a few minutes to become searchable after ingestion completes. If queries return no results right after ingesting, wait and retry.

## Running the app

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (from app/)
cd app
source .venv/bin/activate   # or .venv\Scripts\activate on Windows
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend (from web/)
cd web
npm run dev
```

Open **http://localhost:5173** in your browser and start asking HR questions.

### Smoke test (optional)

Test the streaming API directly with curl:

```bash
curl -N -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"parental leave policy","session_id":"test1"}'
```

You should see chunks arriving as SSE events.

## Environment variables

Create `app/.env` from `app/.env.example` and fill in these values:

| Variable | Description | Example |
|----------|-------------|---------|
| `GCP_PROJECT_ID` | Your Google Cloud project ID | `hr-copilot-jd` |
| `GCP_LOCATION` | GCP region (defaults to `us-central1`) | `us-central1` |
| `GCS_BUCKET` | Name of your GCS bucket for documents | `hr-copilot-docs-jd` |
| `RAG_CORPUS_NAME` | Full resource name of your RAG Engine corpus | `projects/hr-copilot-jd/locations/us-central1/ragCorpora/123456` |
| `GOOGLE_GENAI_USE_VERTEXAI` | Must be `true` — tells the Google GenAI SDK to use Vertex AI | `true` |

The frontend has no environment variables — the backend URL is hardcoded to `http://localhost:8000`.

## Troubleshooting

**Queries return no results after ingestion**
RAG Engine imports are asynchronous. Files may take a few minutes to become queryable after `import_files()` returns. Wait a minute and try again.

**Authentication errors**
Application Default Credentials expire. Rerun `gcloud auth application-default login` if you see credential errors.

**CORS errors in the browser**
The backend only allows requests from `http://localhost:5173`. If Vite is running on a different port, update the `allow_origins` list in `app/main.py`.

**React strict mode double-renders**
In development, React `useEffect` runs twice. If you see duplicate stream subscriptions, guard the stream start with a ref.
