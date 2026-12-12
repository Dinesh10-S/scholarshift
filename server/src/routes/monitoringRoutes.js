import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { getMonitoringCandidates, getMonitoringStatus, reviewCandidate, runConfiguredSourceChecks } from '../services/monitorService.js';

const router = Router();
const exampleSources = [
  { id: 'nsp', name: 'National Scholarship Portal', authority: 'Government of India', url: 'https://scholarships.gov.in/', category: 'Central Government', status: 'directory_only', monitoringEnabled: false },
  { id: 'tn-gov', name: 'Tamil Nadu Government portal', authority: 'Government of Tamil Nadu', url: 'https://www.tn.gov.in/', category: 'State Government', status: 'directory_only', monitoringEnabled: false },
  { id: 'institution', name: 'Institution / university source', authority: 'Student-selected institution', url: null, category: 'College / University', status: 'not_configured', monitoringEnabled: false }
];
let demoNotifications = [];

router.get('/sources', async (_req, res) => {
  const status = await getMonitoringStatus();
  res.json({ mode: 'configured_direct_pdf_monitor', livePollingEnabled: status.liveMonitoringConfigured, sources: exampleSources, status });
});

router.get('/status', async (_req, res) => {
  const status = await getMonitoringStatus();
  res.json({ mode: status.liveMonitoringConfigured ? 'configured_worker' : 'not_configured', worker: 'separate_node_process', ...status, message: status.liveMonitoringConfigured ? 'Direct PDF source checks are configured. A changed file is queued for review; it is not automatically announced as a policy change.' : 'Set MONITORED_PDF_URLS and run the separate monitoring worker to check registered direct PDF URLs.' });
});

router.get('/candidates', async (_req, res) => {
  const candidates = await getMonitoringCandidates();
  return res.json({ candidates: candidates.map(({ previousFilePath, updatedFilePath, ...safe }) => safe) });
});

router.post('/run-check', async (req, res) => {
  const adminToken = process.env.MONITOR_ADMIN_TOKEN;
  if (process.env.NODE_ENV === 'production' && (!adminToken || req.headers['x-monitor-token'] !== adminToken)) {
    return res.status(403).json({ message: 'Manual source checks require a configured MONITOR_ADMIN_TOKEN.' });
  }
  try { return res.json(await runConfiguredSourceChecks()); }
  catch (error) { return res.status(500).json({ message: error.message || 'Source check failed.' }); }
});

router.post('/candidates/:id/review', async (req, res) => {
  if (process.env.NODE_ENV === 'production' && (!process.env.MONITOR_ADMIN_TOKEN || req.headers['x-monitor-token'] !== process.env.MONITOR_ADMIN_TOKEN)) {
    return res.status(403).json({ message: 'Candidate review requires a configured MONITOR_ADMIN_TOKEN.' });
  }
  const decision = req.body?.decision;
  if (!['approve', 'reject'].includes(decision)) return res.status(400).json({ message: 'Decision must be approve or reject.' });
  const candidate = await reviewCandidate(req.params.id, decision);
  if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
  return res.json({ candidate, message: `Candidate ${decision}d for the next processing stage.` });
});

router.post('/demo-check', (_req, res) => {
  const notification = {
    id: randomUUID(), type: 'important', title: 'Fictional policy update discovered in demo simulation',
    scheme: 'Example Merit Scholarship',
    message: 'A controlled test event simulates a minimum-marks requirement changing from 60% to 65%. This is not a real government announcement.',
    createdAt: new Date().toISOString(), source: 'Fictional demonstration dataset', read: false, simulated: true
  };
  demoNotifications = [notification, ...demoNotifications].slice(0, 20);
  return res.json({ mode: 'fictional_simulation', liveSourceChecked: false, message: 'Demo workflow completed: simulated change → sample impact event → notification created.', notice: 'No government website was queried and no real policy update was detected.', notification });
});
router.get('/demo-notifications', (_req, res) => res.json({ mode: 'fictional_demo', notifications: demoNotifications }));
export default router;
