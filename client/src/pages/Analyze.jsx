import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileUp, FileText, X, Sparkles, AlertCircle, ShieldCheck, LoaderCircle } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { runDemoAnalysis, runPolicyAnalysis } from '../services/api.js';

function FilePicker({ label, hint, file, onFile }) {
  const onChange = (event) => {
    const candidate = event.target.files?.[0] || null;
    if (candidate && (candidate.type !== 'application/pdf' && !candidate.name.toLowerCase().endsWith('.pdf'))) {
      onFile(null);
      event.target.value = '';
      return;
    }
    onFile(candidate);
  };
  return <div className="upload-card"><div className="upload-card-head"><div className="upload-file-icon"><FileText size={20}/></div><div><strong>{label}</strong><span>{hint}</span></div></div><label className="dropzone"><input type="file" accept="application/pdf,.pdf" onChange={onChange}/><FileUp size={22}/><strong>{file ? file.name : 'Choose a PDF or drop it here'}</strong><span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'PDF only · Maximum 10 MB'}</span></label>{file && <button type="button" className="remove-file" onClick={()=>onFile(null)}><X size={14}/> Remove file</button>}</div>;
}

function makeStudentProfile() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('scholarshift-profile') || '{}'); } catch { saved = {}; }
  return {
    state: saved.state || 'Not provided',
    institution: saved.institution || '',
    course: [saved.degree, saved.course].filter(Boolean).join(' ') || 'Not provided',
    year: saved.year || 'Not provided',
    income: saved.income === '' || saved.income == null ? undefined : Number(saved.income),
    marks: saved.marks === '' || saved.marks == null ? undefined : Number(saved.marks),
    applicationType: saved.applicationType || 'Fresh applicant'
  };
}

export default function Analyze() {
  const navigate = useNavigate();
  const [oldFile,setOldFile] = useState(null);
  const [newFile,setNewFile] = useState(null);
  const [scheme,setScheme] = useState('');
  const [year,setYear] = useState('2026–27');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [stage,setStage] = useState('');

  const validateFiles = () => {
    if (!oldFile || !newFile) return 'Please select both the previous and updated notification PDFs.';
    if (oldFile.size > 10*1024*1024 || newFile.size > 10*1024*1024) return 'Each PDF must be 10 MB or smaller.';
    if (oldFile.size < 8 || newFile.size < 8) return 'One of the selected files is empty or invalid.';
    return '';
  };

  const startAnalysis = async () => {
    const issue = validateFiles();
    if (issue) { setError(issue); return; }
    setBusy(true); setError(''); setStage('Uploading documents and extracting page-wise text…');
    try {
      const result = await runPolicyAnalysis({
        previousPdf: oldFile,
        updatedPdf: newFile,
        scholarshipName: scheme.trim() || 'Scholarship notification',
        academicYear: year,
        studentProfile: makeStudentProfile()
      });
      sessionStorage.setItem('scholarshift-analysis-result', JSON.stringify(result));
      sessionStorage.removeItem('scholarshift-demo-result');
      const checklist = (result.documents || []).map((doc, index) => ({
        id: doc.id || `analysis-doc-${index}`,
        title: doc.name,
        kind: doc.newlyAdded ? 'New requirement' : doc.kind === 'required' ? 'Required' : doc.kind === 'conditional' ? 'Conditional' : 'Recommended',
        reason: doc.reason,
        status: 'pending',
        source: doc.page ? `Updated notification · p. ${doc.page}` : 'Source page not confirmed'
      }));
      if (checklist.length) localStorage.setItem('scholarshift-checklist', JSON.stringify(checklist));
      const notifications = JSON.parse(localStorage.getItem('scholarshift-notifications') || '[]');
      const relevant = (result.changes || []).filter(change => ['potentially_affected','needs_verification'].includes(change.impact));
      const alerts = relevant.slice(0, 5).map((change, index) => ({
        id: `${result.id}-${index}`,
        type: change.category.toLowerCase().includes('document') ? 'document' : 'important',
        title: `${change.category} needs review`,
        scheme: result.scholarshipName,
        message: change.explanation || 'A policy change may require your attention.',
        when: 'Just now · document analysis',
        read: false,
        source: `Uploaded notification${change.newPage ? ` · p. ${change.newPage}` : ''}`,
        simulated: false
      }));
      localStorage.setItem('scholarshift-notifications', JSON.stringify([...alerts, ...notifications].slice(0, 30)));
      navigate('/report?mode=uploaded');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Analysis failed. Check the backend and try again.');
    } finally { setBusy(false); setStage(''); }
  };

  const startDemo = async () => {
    setBusy(true); setError(''); setStage('Opening fictional demonstration…');
    try {
      const result = await runDemoAnalysis(makeStudentProfile());
      sessionStorage.setItem('scholarshift-analysis-result', JSON.stringify(result));
      sessionStorage.setItem('scholarshift-demo-result', JSON.stringify(result));
      navigate('/report?mode=sample');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not connect to the ScholarShift API. Start the backend and try again.');
    } finally { setBusy(false); setStage(''); }
  };

  return <AppShell eyebrow="POLICY SOURCE INTELLIGENCE" title="Analyse scholarship updates">
    <div className="analysis-intro"><div><h2>Compare two official notification versions</h2><p>Upload an earlier and updated scholarship notification. ScholarShift extracts policy clauses, compares requirements and checks possible impact against your saved student profile.</p></div><div className="step-indicator"><span className="step-active">1</span><i/><span>2</span><i/><span>3</span></div></div>
    <div className="panel upload-panel">
      <div className="panel-heading"><div><h3>Upload policy versions</h3><p>Use text-based PDFs downloaded from an official scholarship source.</p></div><span className="status-chip">PDF DOCUMENTS</span></div>
      <div className="upload-grid"><FilePicker label="Previous notification" hint="Earlier academic year / version" file={oldFile} onFile={setOldFile}/><FilePicker label="Updated notification" hint="Latest academic year / version" file={newFile} onFile={setNewFile}/></div>
      <div className="form-grid metadata-grid"><label>Scholarship name<input value={scheme} onChange={e=>setScheme(e.target.value)} placeholder="e.g. Post-Matric Scholarship"/></label><label>Updated academic year<input value={year} onChange={e=>setYear(e.target.value)}/></label></div>
      {error && <div className="inline-alert"><AlertCircle size={17}/><span>{error}</span></div>}
      {busy && <div className="inline-alert"><LoaderCircle size={17} className="spin"/><span>{stage}</span></div>}
      <div className="upload-actions"><button className="button" disabled={busy} onClick={startAnalysis}>{busy ? 'Analysing…' : 'Analyse real PDFs'} <Sparkles size={16}/></button><span>Files are processed in memory by the API and are not saved to disk.</span></div>
    </div>
    <div className="demo-callout"><div className="demo-icon"><Sparkles size={20}/></div><div><strong>Need to explore before uploading documents?</strong><p>Open a clearly labelled fictional analysis to review the results dashboard.</p></div><button className="button button-outline" disabled={busy} onClick={startDemo}>Open sample report</button></div>
    <div className="notice"><ShieldCheck size={16}/><span>Upload only public scholarship notifications. Do not upload Aadhaar cards, bank statements, personal certificates or other sensitive documents. ScholarShift provides guidance, not official eligibility or approval decisions.</span></div>
  </AppShell>;
}
