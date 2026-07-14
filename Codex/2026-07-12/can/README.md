# DAVIS Review

Local-first prototype for evidence-backed legal brief review.

## Run

```powershell
npm start
```

Open http://localhost:3000.

## Local storage

- Project metadata and the extracted review state: `data/projects.json`
- Original uploaded text documents: `data/documents/`

The `data/` directory is intentionally excluded from Git to help prevent case materials from being committed.

## CourtListener

To enable authority lookups, set a CourtListener API token before starting:

```powershell
$env:COURTLISTENER_API_TOKEN = 'your-token'
npm start
```

The server sends only the reporter citation (for example, `347 U.S. 483`) to CourtListener for a lookup. It does not send uploaded brief text to CourtListener.

This prototype supports text-based PDFs plus common plain-text formats: `.txt`, `.text`, `.md`, `.markdown`, `.rtf`, `.csv`, `.tsv`, `.json`, `.html`, `.htm`, `.xml`, `.yaml`, `.yml`, `.log`, and `.tex`. Scanned/image-only PDFs require OCR and are not yet supported. DOCX parsing, authentication, encryption at rest, role-based access, audit logging, and production deployment should be completed before handling sensitive client or court material in production.
