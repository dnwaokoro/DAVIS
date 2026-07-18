# SoundCite

SoundCite reviews legal documents for citation formatting, authority existence,
and argument support. The styled React/Vite interface is connected to a FastAPI
backend for document upload, citation analysis, report export, and the knowledge
bank.

## Repository layout

```text
.
|-- src/                    React application
|-- public/                 Browser-served assets
|-- backend/
|   |-- app/                FastAPI application and API routes
|   |-- tests/              Backend regression tests
|   |-- seed.py             Knowledge-bank seed script
|   `-- test_document.txt   Sample brief for local testing
`-- .env.example            Backend configuration template
```

## Run the full application

Requirements: Node.js, npm, and Python 3.10 or newer.

First, prepare and start the API in one PowerShell terminal:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item ..\.env.example .env
python seed.py
python -m uvicorn app.main:app --reload
```

Then start the web interface from the repository root in a second terminal:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` to the backend
at `http://127.0.0.1:8000`; API documentation is available at
`http://localhost:8000/docs`.

The local citation parser and Bluebook checks work without external credentials.
Add `COURTLISTENER_API_TOKEN` and `LLM_API_KEY` to `backend/.env` to enable
authority-existence and argument-support checks. Without them, the interface
clearly marks those checks as unavailable instead of blocking analysis.

If the frontend and backend are deployed on different origins, set
`VITE_API_URL` when building the frontend to the backend's public origin.

## Checks

From the repository root:

```powershell
npm run lint
npm run build
```

From `backend/` with the virtual environment active:

```powershell
python -m unittest discover -s tests -v
```

Generated databases, uploads, dependency folders, caches, build output, and
local environment files are excluded from Git.
