const api = {
  async get(path) { const response = await fetch(path); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Request failed.'); return data; },
  async send(path, method, payload) { const response = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Request failed.'); return data; }
};

let project = null;
let selectedIssue = null;
let filter = 'open';

const issueList = document.getElementById('issue-list');
const detail = document.getElementById('detail');
const documentText = document.getElementById('document-text');
const count = document.getElementById('issue-count');
const filename = document.getElementById('file-name');
const upload = document.getElementById('upload');
const supportedExtensions = new Set(['pdf', 'txt', 'text', 'md', 'markdown', 'rtf', 'csv', 'tsv', 'json', 'html', 'htm', 'xml', 'yaml', 'yml', 'log', 'tex']);

document.getElementById('launch-demo').addEventListener('click', () => {
  document.body.classList.remove('landing');
  document.getElementById('welcome').hidden = true;
});

function esc(value = '') { return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function readableText(raw, name) {
  const extension = name.split('.').pop().toLowerCase();
  if (extension === 'rtf') return raw.replace(/\\par[d]?/g, '\n').replace(/\\'[0-9a-fA-F]{2}/g, '').replace(/\\[a-z]+-?\d* ?/g, '').replace(/[{}]/g, '').replace(/\s+\n/g, '\n').trim();
  if (extension === 'html' || extension === 'htm' || extension === 'xml') return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return raw;
}
function pdfBase64(file) { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(new Error('Could not read this PDF.')); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(file); }); }
function tagClass(issue) { return issue.severity === 'High' ? 'high' : issue.severity === 'Low' ? 'ok' : 'medium'; }
function documentWithCitations(text, citations) {
  const marks = [...citations].sort((a, b) => a.offset - b.offset);
  let html = '', cursor = 0;
  for (const citation of marks) {
    const start = Number(citation.offset);
    const end = start + citation.citation.length;
    if (!Number.isFinite(start) || start < cursor || end > text.length) continue;
    html += esc(text.slice(cursor, start));
    html += `<button class="document-citation" data-citation-id="${citation.id}" aria-label="Review citation ${esc(citation.citation)}">${esc(text.slice(start, end))}</button>`;
    cursor = end;
  }
  html += esc(text.slice(cursor));
  return html.split(/\r?\n/).filter(line => line.trim()).map((line, index) => `<p><span class="line">${index + 1}</span>${line}</p>`).join('') || '<p>No text found.</p>';
}
function currentIssues() { return (project?.issues || []).filter(issue => filter === 'open' ? issue.status === 'open' : issue.status === 'reviewed'); }

function render() {
  if (!project) return;
  filename.textContent = project.filename;
  documentText.innerHTML = documentWithCitations(project.text, project.citations);
  const open = project.issues.filter(issue => issue.status === 'open').length;
  count.textContent = `${open} open`;
  const list = currentIssues();
  if (!list.some(issue => issue.id === selectedIssue?.id)) selectedIssue = list[0] || project.issues[0] || null;
  issueList.innerHTML = list.length ? list.map(issue => `<button class="issue ${issue.id === selectedIssue?.id ? 'active' : ''}" data-issue-id="${issue.id}"><div class="issue-top"><span class="tag ${tagClass(issue)}">${esc(issue.severity)} · ${esc(issue.type)}</span></div><p>${esc(issue.title)}</p><div class="issue-meta">${esc(issue.location)}</div></button>`).join('') : '<p style="color:#62707b;font-size:13px">No issues in this view.</p>';
  renderDetail();
}

function citationFor(issue) { return project.citations.find(citation => citation.id === issue.citationId); }
function renderDetail() {
  if (!selectedIssue) { detail.innerHTML = '<div class="detail-kicker">No review issues</div><h2>This brief is clear</h2><p>Upload another brief or switch to reviewed issues.</p>'; return; }
  const citation = citationFor(selectedIssue);
  const evidence = selectedIssue.evidence || citation?.evidence;
  const state = evidence?.status === 'found'
    ? `<section class="detail-section"><h3>Authority found</h3><blockquote>${esc(evidence.excerpt || 'Opinion found in CourtListener.')}</blockquote>${evidence.url ? `<p style="margin-top:10px"><a href="${esc(evidence.url)}" target="_blank" rel="noreferrer">Open authority in CourtListener</a></p>` : ''}</section>`
    : `<section class="detail-section"><h3>Authority lookup</h3><p>${esc(evidence?.message || 'Retrieve available authority evidence from CourtListener. Only the citation is sent for this lookup.')}</p><button class="upload-btn" data-action="lookup" style="margin-top:12px">${evidence?.status === 'not_configured' ? 'CourtListener not configured' : 'Find authority'}</button></section>`;
  detail.innerHTML = `<div class="detail-kicker">${esc(selectedIssue.type)} · ${esc(selectedIssue.location)}</div><h2>${esc(selectedIssue.title)}</h2><div class="confidence"><span>Human review required</span><div class="meter"><span></span></div><strong>${esc(selectedIssue.severity)}</strong></div><section class="detail-section"><h3>Why review this</h3><p>${esc(selectedIssue.explanation)}</p></section><section class="detail-section"><h3>Citation</h3><blockquote>${esc(citation?.citation || 'Citation unavailable')}</blockquote></section>${state}<section class="detail-section"><h3>Brief context</h3><p>${esc(selectedIssue.snippet)}</p></section><div class="actions"><button data-action="note">${selectedIssue.note ? 'Edit review note' : 'Add review note'}</button><button data-action="dismiss">Not an issue</button><button class="primary" data-action="review">Mark reviewed</button></div>`;
}

async function loadProject(id) { project = await api.get(`/api/projects/${id}`); selectedIssue = project.issues.find(issue => issue.status === 'open') || project.issues[0] || null; render(); }
async function loadNewest() { const projects = await api.get('/api/projects'); if (projects[0]) await loadProject(projects[0].id); else { project = null; documentText.innerHTML = '<p>Choose a plain-text brief to begin a new review.</p>'; issueList.innerHTML = ''; detail.innerHTML = '<div class="detail-kicker">Ready to review</div><h2>Upload a brief</h2><p>Sound Cite will extract supported reporter citations and create a human-review queue.</p>'; } }

document.getElementById('upload-button').addEventListener('click', () => upload.click());
upload.addEventListener('change', async event => {
  const file = event.target.files[0]; if (!file) return;
  const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
  if (!supportedExtensions.has(extension)) { filename.textContent = 'Choose a supported format: PDF, TXT, MD, RTF, CSV, JSON, HTML, XML, YAML, LOG, or TEX.'; return; }
  filename.textContent = 'Saving and analyzing…';
  try { const payload = extension === 'pdf' ? { filename: file.name, pdfData: await pdfBase64(file) } : { filename: file.name, text: readableText(await file.text(), file.name) }; project = await api.send('/api/projects', 'POST', payload); selectedIssue = project.issues[0] || null; filter = 'open'; document.querySelector('[data-filter="open"]').classList.add('active'); document.querySelector('[data-filter="reviewed"]').classList.remove('active'); render(); }
  catch (error) { filename.textContent = error.message; }
  finally { upload.value = ''; }
});

document.addEventListener('click', async event => {
  const documentCitation = event.target.closest('[data-citation-id]');
  if (documentCitation) { selectedIssue = project.issues.find(issue => issue.citationId === documentCitation.dataset.citationId); render(); document.querySelector('.detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
  const issueButton = event.target.closest('[data-issue-id]'); if (issueButton) { selectedIssue = project.issues.find(issue => issue.id === issueButton.dataset.issueId); renderDetail(); render(); return; }
  const filterButton = event.target.closest('[data-filter]'); if (filterButton) { filter = filterButton.dataset.filter; document.querySelectorAll('[data-filter]').forEach(button => button.classList.toggle('active', button === filterButton)); render(); return; }
  const action = event.target.dataset.action; if (!action || !selectedIssue) return;
  if (action === 'lookup') { const button = event.target; button.disabled = true; button.textContent = 'Looking up authority…'; try { const evidence = await api.send(`/api/citations/${selectedIssue.citationId}/lookup`, 'POST', {}); selectedIssue.evidence = evidence; citationFor(selectedIssue).evidence = evidence; } catch (error) { selectedIssue.evidence = { status: 'unavailable', message: error.message }; } renderDetail(); return; }
  if (action === 'note') { const note = prompt('Review note', selectedIssue.note || ''); if (note === null) return; selectedIssue.note = note; await api.send(`/api/issues/${selectedIssue.id}`, 'PATCH', { status: selectedIssue.status, note }); renderDetail(); return; }
  if (action === 'review' || action === 'dismiss') { await api.send(`/api/issues/${selectedIssue.id}`, 'PATCH', { status: 'reviewed' }); selectedIssue.status = 'reviewed'; render(); }
});
document.getElementById('report').onclick = () => window.print();
loadNewest().catch(error => { detail.innerHTML = `<h2>Could not connect</h2><p>${esc(error.message)} Start the DAVIS server with <code>npm start</code>.</p>`; });
