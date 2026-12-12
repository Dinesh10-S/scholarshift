import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.resolve(here, '../../data');
function getDataDir() { return process.env.MONITOR_DATA_DIR || defaultDataDir; }
function getStatePath() { return path.join(getDataDir(), 'monitor-state.json'); }
const maxBytes = 10 * 1024 * 1024;

function configuredSources() {
  // Format: Scheme Name|https://official.example/file.pdf,Another Scheme|https://official.example/notice.pdf
  return String(process.env.MONITORED_PDF_URLS || '').split(',').map((entry, index) => {
    const [name, url] = entry.split('|').map(part => part?.trim());
    const stableId = url ? createHash('sha256').update(url).digest('hex').slice(0, 12) : `source-${index + 1}`;
    return { id: `source-${stableId}`, name: name || `Configured source ${index + 1}`, url };
  }).filter(source => source.url);
}

function allowedHosts() {
  return String(process.env.MONITOR_ALLOWED_HOSTS || 'scholarships.gov.in,tn.gov.in,nic.in')
    .split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
}

function hostAllowed(hostname) {
  const host = hostname.toLowerCase();
  return allowedHosts().some(allowed => host === allowed || host.endsWith(`.${allowed}`));
}

async function readState() {
  try { return JSON.parse(await readFile(getStatePath(), 'utf8')); }
  catch { return { versions: {}, candidates: [], logs: [] }; }
}

async function writeState(state) {
  const dataDir = getDataDir();
  const statePath = getStatePath();
  await mkdir(dataDir, { recursive: true });
  const tempPath = `${statePath}.tmp`;
  await writeFile(tempPath, JSON.stringify(state, null, 2));
  await rename(tempPath, statePath);
}

async function downloadPdf(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Only HTTPS source URLs are allowed.');
  if (!hostAllowed(parsed.hostname)) throw new Error(`Host ${parsed.hostname} is not in MONITOR_ALLOWED_HOSTS.`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      method: 'GET', redirect: 'error', signal: controller.signal,
      headers: { 'User-Agent': 'ScholarShiftPrototype/1.0 (official scholarship document change checker)' }
    });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}.`);
    const type = response.headers.get('content-type') || '';
    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (declaredLength > maxBytes) throw new Error('Source PDF is larger than the 10 MB prototype limit.');
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length > maxBytes) throw new Error('Downloaded source exceeds the 10 MB prototype limit.');
    if (buffer.subarray(0, 4).toString('ascii') !== '%PDF' && !type.includes('application/pdf')) {
      throw new Error('Configured URL did not return a PDF document.');
    }
    if (buffer.subarray(0, 4).toString('ascii') !== '%PDF') throw new Error('Downloaded content does not have a valid PDF signature.');
    return { buffer, contentType: type, contentLength: buffer.length };
  } finally { clearTimeout(timeout); }
}

export async function getMonitoringStatus() {
  const state = await readState();
  return {
    liveMonitoringConfigured: configuredSources().length > 0,
    configuredSourceCount: configuredSources().length,
    allowedHosts: allowedHosts(),
    candidateCount: state.candidates.filter(candidate => candidate.status === 'pending_review').length,
    lastCheckAt: state.logs[0]?.checkedAt || null,
    latestLogs: state.logs.slice(0, 10)
  };
}

export async function getMonitoringCandidates() {
  const state = await readState();
  return state.candidates;
}

export async function runConfiguredSourceChecks() {
  const sources = configuredSources();
  const state = await readState();
  if (!sources.length) return { checked: 0, message: 'No direct PDF URLs configured. Set MONITORED_PDF_URLS to enable scheduled checks.', results: [] };
  const results = [];

  for (const source of sources) {
    const checkedAt = new Date().toISOString();
    try {
      const { buffer, contentType, contentLength } = await downloadPdf(source.url);
      const hash = createHash('sha256').update(buffer).digest('hex');
      const previous = state.versions[source.id];
      const versionDir = path.join(getDataDir(), 'source-pdfs', source.id);
      await mkdir(versionDir, { recursive: true });
      const versionPath = path.join(versionDir, `${hash}.pdf`);
      try { await readFile(versionPath); }
      catch { await writeFile(versionPath, buffer); }

      let candidate = null;
      let status = 'baseline_saved';
      if (previous && previous.sha256 !== hash) {
        candidate = {
          id: randomUUID(), sourceId: source.id, sourceName: source.name, sourceUrl: source.url,
          status: 'pending_review', previousSha256: previous.sha256, updatedSha256: hash,
          previousFilePath: previous.filePath, updatedFilePath: versionPath,
          discoveredAt: checkedAt, note: 'A different PDF file was found at the configured official source. Verify publication date and compare its policy contents before notifying students.'
        };
        state.candidates.unshift(candidate);
        status = 'change_candidate_created';
      } else if (previous) status = 'no_change';

      state.versions[source.id] = { sourceId: source.id, sourceName: source.name, url: source.url, sha256: hash, filePath: versionPath, contentType, contentLength, lastCheckedAt: checkedAt };
      results.push({ source: source.name, status, candidateId: candidate?.id || null, sha256: hash });
      state.logs.unshift({ sourceId: source.id, sourceName: source.name, status, checkedAt });
    } catch (error) {
      results.push({ source: source.name, status: 'unavailable', error: error.message });
      state.logs.unshift({ sourceId: source.id, sourceName: source.name, status: 'unavailable', checkedAt, error: error.message });
    }
  }
  state.logs = state.logs.slice(0, 100);
  state.candidates = state.candidates.slice(0, 100);
  await writeState(state);
  return { checked: sources.length, checkedAt: new Date().toISOString(), results };
}

export async function reviewCandidate(candidateId, decision) {
  const state = await readState();
  const candidate = state.candidates.find(item => item.id === candidateId);
  if (!candidate) return null;
  candidate.status = decision === 'approve' ? 'approved_for_comparison' : 'rejected';
  candidate.reviewedAt = new Date().toISOString();
  await writeState(state);
  return candidate;
}
