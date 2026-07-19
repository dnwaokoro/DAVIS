# SoundCite

SoundCite is an AI-assisted legal review workspace. Its Cite.ly engine extracts
legal structure, retrieves cited authorities, and surfaces transparent **Review
Candidates** that may deserve closer human attention. It does not grade legal
writing, declare it correct, or change a document automatically.

Each Review Candidate includes the document text, a cautious concern, the reason
it was flagged, a quotation verified against the retrieved authority, confidence,
and a suggested human review step. Reviewers can accept, dismiss, annotate, or
mark a candidate for team review.

## Summer research prototype scope

This repository is intentionally scoped for a DAVIS AI Summer Bridges prototype,
not production legal work. It currently focuses on public or adequately redacted
U.S. briefs and memoranda that cite published judicial opinions. Cite.ly surfaces
only three Review Candidate types:

- Citation Support
- Parenthetical Accuracy
- Quotation Verification

The prototype reports how many supported case authorities were detected, how many
source texts were retrieved, and the resulting evidence-coverage percentage. It
does not claim to find missing or stronger authority, assess an entire argument,
provide citator treatment, guarantee completeness, or estimate time saved.

Do not upload confidential, privileged, sealed, or active client documents. The
upload API requires an explicit confirmation that a document is public, synthetic,
or adequately redacted.

## Repository layout

```text
.
|-- src/                    React application
|-- public/                 Browser assets
|-- scripts/start.mjs       One-server launcher
|-- backend/
|   |-- app/                FastAPI API and Cite.ly services
|   |-- tests/              Backend regression tests
|   `-- seed.py             Knowledge-bank seed script
`-- .env.example            Local integration settings
```

## First-time setup

Requirements: Node.js, npm, and Python 3.10 or newer.

```powershell
npm install
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item ..\.env.example .env
python seed.py
cd ..
```

Add `COURTLISTENER_API_TOKEN` to `backend/.env` to retrieve cited opinions. Add
`LLM_API_KEY` for broader evidence comparisons. Without those credentials,
SoundCite still extracts the document and clearly reports which review stages
were unavailable; it does not fabricate findings.

## Run SoundCite

From the repository root:

```powershell
npm run start
```

Open `http://127.0.0.1:8000`. This command builds the React application and has
FastAPI serve both the website and API from one process and one port.

For frontend hot reload during development, run the API and `npm run dev` in
separate terminals. Vite proxies `/api` and `/uploads` to port 8000.

## Checks

```powershell
npm run lint
npm run build
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Generated databases, uploads, dependencies, caches, build output, and local
environment files are ignored by Git.

## Suggested program evaluation

Use a small set of public or instructor-created documents with findings reviewed
by a legal instructor or licensed attorney. Export each completed review and
record candidate disposition (accepted, dismissed, team review, or pending),
evidence coverage, unsupported findings, and missed known issues. Treat the
results as prototype evidence, not a claim of legal accuracy or market readiness.
