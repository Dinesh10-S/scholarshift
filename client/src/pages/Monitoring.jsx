import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock3, ExternalLink, Play, RefreshCw, ShieldCheck, Radio, Database } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { getMonitoringCandidates, getMonitoringStatus, runConfiguredMonitorCheck, runDemoSourceCheck } from '../services/api.js';

const sources = [
  { name: 'National Scholarship Portal', authority: 'Government of India', url: 'https://scholarships.gov.in/', type: 'Central scholarship directory', status: 'Directory reference only' },
  { name: 'Tamil Nadu Government portal', authority: 'Government of Tamil Nadu', url: 'https://www.tn.gov.in/', type: 'State government directory', status: 'Scheme-specific PDF URL required' },
  { name: 'Institution / university source', authority: 'Student-selected institution', url: '', type: 'Institution-specific', status: 'Configure a verified direct PDF URL' }
];

export default function Monitoring() {
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState(null);
  const [error,setError] = useState('');
  const [status,setStatus] = useState(null);
  const [candidates,setCandidates] = useState([]);
  const [activeTab,setActiveTab] = useState('status');

  const refreshStatus = async () => {
    try {
      const [nextStatus,nextCandidates] = await Promise.all([getMonitoringStatus(), getMonitoringCandidates()]);
      setStatus(nextStatus); setCandidates(nextCandidates);
    } catch (e) { setError(e.response?.data?.message || 'Could not load monitoring status.'); }
  };
  useEffect(() => { refreshStatus(); }, []);

  const runLiveCheck = async () => {
    setBusy(true); setError(''); setResult(null);
    try { setResult(await runConfiguredMonitorCheck()); await refreshStatus(); }
    catch (e) { setError(e.response?.data?.message || 'Configured source check failed. Configure direct PDF URLs and allowed hosts on the backend.'); }
    finally { setBusy(false); }
  };
  const runDemo = async () => {
    setBusy(true); setError(''); setResult(null);
    try {
      const data=await runDemoSourceCheck(); setResult(data);
      const current=JSON.parse(localStorage.getItem('scholarshift-notifications') || '[]'); const n=data.notification;
      const item={id:n.id,type:n.type,title:n.title,scheme:n.scheme,message:n.message,when:'Just now · demo simulation',read:false,source:n.source,action:'Review sample report'};
      localStorage.setItem('scholarshift-notifications',JSON.stringify([item,...current.filter(x=>x.id!==item.id)]));
    } catch (e) { setError(e.response?.data?.message || 'Could not run demo source check.'); }
    finally { setBusy(false); }
  };

  return <AppShell eyebrow="POLICY SOURCE INTELLIGENCE" title="Source monitoring">
    <div className="monitor-hero panel"><div><span className="eyebrow">OFFICIAL-SOURCE CHANGE DETECTION</span><h2>Discover policy updates before students miss them.</h2><p>ScholarShift can periodically check configured direct PDF URLs, detect file-version changes and queue candidate updates for human review before any student alert is sent.</p><div className="monitor-status"><span className={`status-dot ${status?.liveMonitoringConfigured ? '' : 'amber-dot'}`}/> {status?.liveMonitoringConfigured ? `${status.configuredSourceCount} direct PDF source(s) configured` : 'No direct PDF monitoring source configured'}</div></div><div className="monitor-art"><Activity size={38}/><strong>Source → Version → Review</strong></div></div>

    <div className="section-row"><div><h2 className="section-title">Registered official source directories</h2><p className="section-subtitle">These are starting points. Configure a verified direct PDF URL for actual file checks.</p></div><span className="status-chip sample">SOURCE REGISTRY</span></div>
    <div className="source-list">{sources.map(s=><article className="panel source-card" key={s.name}><div className="source-mark"><ShieldCheck size={19}/></div><div className="source-main"><h3>{s.name}</h3><p>{s.authority} · {s.type}</p><div className="source-meta"><span>{s.status}</span></div>{s.url&&<a href={s.url} target="_blank" rel="noreferrer" className="source-link">Open official website <ExternalLink size={12}/></a>}</div></article>)}</div>

    <section className="panel demo-monitor-panel"><div className="panel-heading"><div><h3>Configured source monitor</h3><p>Checks direct HTTPS PDF URLs listed in the backend environment. Changed files become review candidates, not published policy changes.</p></div><Radio size={19}/></div>
      <div className="monitor-config-grid"><div><span>Worker status</span><strong>{status?.liveMonitoringConfigured ? 'Configured' : 'Not configured'}</strong></div><div><span>Pending review</span><strong>{status?.candidateCount ?? '—'}</strong></div><div><span>Last check</span><strong>{status?.lastCheckAt ? new Date(status.lastCheckAt).toLocaleString() : 'Not checked'}</strong></div></div>
      <button className="button" disabled={busy || !status?.liveMonitoringConfigured} onClick={runLiveCheck}><RefreshCw size={15}/>{busy?'Checking…':'Run configured PDF check'}</button>
      {!status?.liveMonitoringConfigured&&<p className="helper-text">Set MONITORED_PDF_URLS and MONITOR_ALLOWED_HOSTS in server/.env to enable live direct-PDF checks.</p>}
      {result&&<div className="monitor-result"><CheckCircle2 size={18}/><div><strong>{result.message || `Checked ${result.checked} configured source(s).`}</strong><p>{result.results?.map(item=>`${item.source}: ${item.status}${item.error?` — ${item.error}`:''}`).join(' · ') || result.notice}</p></div></div>}
      {error&&<div className="inline-alert"><AlertTriangle size={16}/>{error}</div>}
    </section>

    <section className="panel demo-monitor-panel"><div className="panel-heading"><div><h3>Demonstrate the notification workflow</h3><p>Creates a clearly fictional policy-change event. It does not contact a government website.</p></div><Database size={19}/></div><div className="demo-monitor-steps"><span><Clock3 size={15}/> Simulated source event</span><span>→</span><span><Activity size={15}/> Sample impact</span><span>→</span><span><CheckCircle2 size={15}/> In-app alert</span></div><button className="button button-outline" disabled={busy} onClick={runDemo}><Play size={15}/> Run fictional demo event</button></section>

    <section className="panel demo-monitor-panel"><div className="panel-heading"><div><h3>Policy update candidates</h3><p>Detected PDF changes that require review before processing.</p></div><button className="button button-small button-outline" onClick={refreshStatus}>Refresh</button></div>
      {candidates.length ? <div className="candidate-list">{candidates.map(candidate=><article className="candidate-item" key={candidate.id}><div><strong>{candidate.sourceName}</strong><span>{candidate.note}</span><small>{new Date(candidate.discoveredAt).toLocaleString()} · {candidate.status}</small></div></article>)}</div> : <p className="helper-text">No source-change candidates yet. The first successful check establishes a baseline. A later different PDF hash creates a pending-review candidate.</p>}
    </section>
    <div className="notice"><AlertTriangle size={16}/><span>Monitoring currently checks explicitly configured direct PDF URLs only. It does not discover every PDF across a government portal. A changed PDF hash is not proof that scholarship rules changed; human verification and content comparison are required before alerts are sent. Respect official website terms, robots guidance and rate limits.</span></div>
  </AppShell>;
}
