const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { PDFParse } = require('pdf-parse');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DOCUMENT_DIR = path.join(DATA_DIR, 'documents');
const PROJECT_FILE = path.join(DATA_DIR, 'projects.json');
const COURTLISTENER_TOKEN = process.env.COURTLISTENER_API_TOKEN;

for (const directory of [DATA_DIR, DOCUMENT_DIR]) fs.mkdirSync(directory, { recursive: true });
if (!fs.existsSync(PROJECT_FILE)) fs.writeFileSync(PROJECT_FILE, '[]\n', 'utf8');

function readProjects() {
  try { return JSON.parse(fs.readFileSync(PROJECT_FILE, 'utf8')); }
  catch { return []; }
}
function writeProjects(projects) { fs.writeFileSync(PROJECT_FILE, JSON.stringify(projects, null, 2) + '\n', 'utf8'); }
function json(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(payload));
}
function safeFileName(value) { return path.basename(value || 'brief.txt').replace(/[^a-zA-Z0-9._-]/g, '_'); }
function citationKey(citation) { return `${citation.volume} ${citation.reporter} ${citation.page}`; }

function extractCitations(text) {
  // Covers standard U.S. reporter abbreviations, including regional and state reporters
  // such as N.M., P.2d, Cal.4th, Cal.Rptr.2d, F. Supp. 3d, and U.S.
  const expression = /(?:([A-Z][A-Za-z&'’.-]*(?:\s+[A-Z][A-Za-z&'’.-]*)*\s+v\.\s+[A-Z][A-Za-z&'’.-]*(?:\s+[A-Z][A-Za-z&'’.-]*)*),\s+)?(\d{1,4})\s+((?:[A-Z][A-Za-z]*\.){1,4}\s*(?:(?:\d{1,2}(?:d|th))|(?:\d{1,2}(?:st|nd|rd|th)))?)\s+(\d{1,5})(?:,\s*(?!\d{1,4}\s+(?:[A-Z][A-Za-z]*\.){1,4})(\d{1,5}))?(?:\s*\(([^)]+)\))?/g;
  const citations = [];
  let match;
  while ((match = expression.exec(text)) !== null) {
    const start = Math.max(0, match.index - 180);
    const end = Math.min(text.length, match.index + match[0].length + 260);
    const context = text.slice(start, end).replace(/\s+/g, ' ').trim();
    citations.push({
      id: crypto.randomUUID(),
      caseName: (match[1] || '').trim(), volume: match[2], reporter: match[3].replace(/\s+/g, ' ').trim(), page: match[4], pinpoint: match[5] || '', parenthetical: match[6] || '',
      citation: match[0], context, offset: match.index
    });
  }
  return citations.filter((citation, index, all) => all.findIndex(item => citationKey(item) === citationKey(citation)) === index);
}

function buildIssues(citations) {
  return citations.map((citation, index) => {
    const hasCaseName = Boolean(citation.caseName);
    const hasPinpoint = Boolean(citation.pinpoint);
    const type = !hasPinpoint ? 'Citation check' : citation.parenthetical ? 'Parenthetical review' : 'Authority review';
    const severity = !hasPinpoint ? 'Low' : citation.parenthetical ? 'Medium' : 'Medium';
    return {
      id: crypto.randomUUID(), citationId: citation.id, status: 'open', type, severity,
      title: !hasPinpoint ? 'Pinpoint citation missing' : citation.parenthetical ? 'Parenthetical needs source review' : 'Verify authority supports proposition',
      explanation: !hasPinpoint
        ? 'This citation has no pinpoint page. Add one so a reviewer can verify the proposition efficiently.'
        : citation.parenthetical
          ? 'Compare the parenthetical and surrounding proposition with the retrieved authority. DAVIS flags this for human review; it does not decide whether the authority is correctly characterized.'
          : 'Review the surrounding proposition against the cited authority and procedural posture.',
      snippet: citation.context, location: `Citation ${index + 1}`, evidence: null
    };
  });
}

function refreshAnalysisIfImproved(project) {
  const existing = project.citations || [];
  const refreshed = extractCitations(project.text || '');
  if (refreshed.length > existing.length) {
    project.citations = refreshed;
    project.issues = buildIssues(refreshed);
    project.updatedAt = new Date().toISOString();
    return true;
  }
  return false;
}

async function lookupAuthority(citation) {
  if (!COURTLISTENER_TOKEN) return { status: 'not_configured', message: 'CourtListener lookup is not configured on this server.' };
  const query = encodeURIComponent(citationKey(citation));
  const endpoint = `https://www.courtlistener.com/api/rest/v4/search/?q=${query}&type=o`;
  try {
    const result = await fetch(endpoint, { headers: { Authorization: `Token ${COURTLISTENER_TOKEN}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!result.ok) return { status: 'unavailable', message: `CourtListener returned ${result.status}.` };
    const payload = await result.json();
    const item = payload.results?.[0];
    if (!item) return { status: 'not_found', message: 'No matching authority found in CourtListener.' };
    return { status: 'found', title: item.caseName || item.case_name || citation.caseName || citationKey(citation), url: item.absolute_url ? `https://www.courtlistener.com${item.absolute_url}` : null, court: item.court_citation_string || item.court || '', date: item.dateFiled || item.date_filed || '', excerpt: (item.snippet || item.description || '').replace(/<[^>]+>/g, '').slice(0, 600) };
  } catch { return { status: 'unavailable', message: 'CourtListener could not be reached.' }; }
}

async function createProject(input) {
  const filename = safeFileName(input.filename);
  let text = String(input.text || '').trim();
  let original = null;
  if (input.pdfData) {
    original = Buffer.from(String(input.pdfData), 'base64');
    if (original.length === 0 || original.length > 15 * 1024 * 1024) throw new Error('This prototype accepts PDF files up to 15 MB.');
    if (original.subarray(0, 4).toString() !== '%PDF') throw new Error('The uploaded file is not a valid PDF.');
    const parser = new PDFParse({ data: original });
    try { text = (await parser.getText()).text.trim(); }
    finally { await parser.destroy(); }
    if (!text) throw new Error('No selectable text was found in this PDF. Scanned PDFs need OCR before they can be reviewed.');
  }
  if (!text) throw new Error('Upload a text document with content to review.');
  if (text.length > 2_000_000) throw new Error('This prototype accepts documents up to 2 MB of text.');
  const id = crypto.randomUUID();
  const storedFile = `${id}-${filename}`;
  fs.writeFileSync(path.join(DOCUMENT_DIR, storedFile), original || text, original ? undefined : 'utf8');
  const citations = extractCitations(text);
  const issues = buildIssues(citations);
  const project = { id, name: filename.replace(/\.[^.]+$/, ''), filename, storedFile, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), text, citations, issues };
  const projects = readProjects(); projects.unshift(project); writeProjects(projects);
  return project;
}

async function body(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function projectSummary(project) { const { text, ...summary } = project; return summary; }

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  try {
    if (request.method === 'GET' && url.pathname === '/api/projects') return json(response, 200, readProjects().map(projectSummary));
    if (request.method === 'GET' && /^\/api\/projects\/[^/]+$/.test(url.pathname)) {
      const projects = readProjects(); const project = projects.find(item => item.id === url.pathname.split('/').pop());
      if (project && refreshAnalysisIfImproved(project)) writeProjects(projects);
      return project ? json(response, 200, project) : json(response, 404, { error: 'Project not found.' });
    }
    if (request.method === 'POST' && url.pathname === '/api/projects') return json(response, 201, await createProject(await body(request)));
    if (request.method === 'PATCH' && /^\/api\/issues\/[^/]+$/.test(url.pathname)) {
      const input = await body(request); const issueId = url.pathname.split('/').pop(); const projects = readProjects();
      let updated = null;
      for (const project of projects) { const issue = project.issues.find(item => item.id === issueId); if (issue) { issue.status = input.status === 'reviewed' ? 'reviewed' : 'open'; issue.note = String(input.note || issue.note || '').slice(0, 2000); project.updatedAt = new Date().toISOString(); updated = issue; break; } }
      if (!updated) return json(response, 404, { error: 'Issue not found.' }); writeProjects(projects); return json(response, 200, updated);
    }
    if (request.method === 'POST' && /^\/api\/citations\/[^/]+\/lookup$/.test(url.pathname)) {
      const citationId = url.pathname.split('/')[3]; const projects = readProjects(); const project = projects.find(item => item.citations.some(citation => citation.id === citationId));
      if (!project) return json(response, 404, { error: 'Citation not found.' }); const citation = project.citations.find(item => item.id === citationId); const evidence = await lookupAuthority(citation); citation.evidence = evidence; const issue = project.issues.find(item => item.citationId === citationId); if (issue) issue.evidence = evidence; project.updatedAt = new Date().toISOString(); writeProjects(projects); return json(response, 200, evidence);
    }
    if (request.method === 'GET' && url.pathname === '/app.js') {
      response.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' }); return fs.createReadStream(path.join(ROOT, 'app.js')).pipe(response);
    }
    if (request.method === 'GET' && /^\/assets\/(sound-cite-icon|sound-cite-logo)\.svg$/.test(url.pathname)) {
      response.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' }); return fs.createReadStream(path.join(ROOT, url.pathname.slice(1))).pipe(response);
    }
    if (request.method === 'GET' && url.pathname === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return fs.createReadStream(path.join(ROOT, 'index.html')).pipe(response);
    }
    return json(response, 404, { error: 'Not found.' });
  } catch (error) { return json(response, 400, { error: error.message || 'Request could not be completed.' }); }
});
server.listen(PORT, () => console.log(`DAVIS Review running at http://localhost:${PORT}`));
