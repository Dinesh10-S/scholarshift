import { useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, CheckCircle2, AlertTriangle, MinusCircle, FileText, Sparkles, ShieldCheck } from 'lucide-react';
import { jsPDF } from 'jspdf';
import AppShell from '../components/AppShell.jsx';

const demoChanges = [
  { changeType:'modified', category:'Family income threshold', previous:'Maximum annual family income: INR 2,00,000', updated:'Maximum annual family income: INR 2,50,000', impact:'potentially_affected', explanation:'The sample student income is above the old threshold and within the updated threshold.', oldPage:2, newPage:2, severity:'important' },
  { changeType:'modified', category:'Minimum academic marks', previous:'Minimum academic marks: 60%', updated:'Minimum academic marks: 55%', impact:'potentially_affected', explanation:'The sample student marks are below the old threshold and meet the updated threshold.', oldPage:3, newPage:3, severity:'important' },
  { changeType:'unchanged', category:'Income certificate', previous:'Income certificate required', updated:'Income certificate required', impact:'no_apparent_impact', explanation:'The requirement is unchanged in the fictional sample versions.', oldPage:4, newPage:4, severity:'informational' },
  { changeType:'added', category:'Renewal document', previous:'Not listed', updated:'Additional renewal document required', impact:'not_applicable', explanation:'This fictional condition applies to renewal applicants; check the official notification.', oldPage:null, newPage:6, severity:'important' }
];

function impactLabel(value = '') {
  return value.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
}

export default function Report() {
  const [params] = useSearchParams();
  const reportData = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('scholarshift-analysis-result') || sessionStorage.getItem('scholarshift-demo-result') || 'null');
    } catch { return null; }
  }, []);
  const isDemo = reportData?.mode === 'fictional_demo' || params.get('mode') === 'sample';
  const data = reportData || {
    mode: 'fictional_demo', scholarshipName: 'Sample Scholarship Scheme',
    academicYear: '2026–27', versions: { previous: '2025–26', updated: '2026–27' },
    student: { income: 230000, marks: 58, applicationType: 'Fresh applicant' },
    changes: demoChanges, documents: [], actionPlan: ['Review the updated notification.', 'Verify all conditions with the scholarship authority.'],
    notice: 'Fictional demonstration data. Not an official scholarship decision.',
    disclaimer: 'ScholarShift checks only the conditions represented in this demonstration.'
  };
  const displayedChanges = (data.changes || []).map(change => ({
    ...change,
    type: (change.changeType || 'modified').charAt(0).toUpperCase() + (change.changeType || 'modified').slice(1),
    impactText: impactLabel(change.impact),
    pages: `Previous notification · ${change.oldPage ? `p. ${change.oldPage}` : 'not cited'} | Updated notification · ${change.newPage ? `p. ${change.newPage}` : 'not cited'}`
  }));
  const potentiallyAffected = displayedChanges.filter(c => c.impact === 'potentially_affected').length;
  const requiresReview = displayedChanges.filter(c => c.impact === 'needs_verification').length;

  const download = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 44;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxWidth = pageWidth - margin * 2;
    let y = 52;
    const write = (text, size = 10, bold = false, gap = 8) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      const safeText = String(text || '').replaceAll('₹', 'INR ').replaceAll('—', '-').replaceAll('–', '-').replaceAll('“', '"').replaceAll('”', '"').replaceAll('•', '-');
      const lines = doc.splitTextToSize(safeText, maxWidth);
      const height = lines.length * (size + 4);
      if (y + height > 770) { doc.addPage(); y = 52; }
      doc.text(lines, margin, y);
      y += height + gap;
    };
    write('SCHOLARSHIFT', 18, true, 5);
    write('Scholarship policy change and student impact report', 12, true, 15);
    write(isDemo ? 'FICTIONAL DEMONSTRATION — NOT AN OFFICIAL POLICY ANALYSIS' : `Analysis mode: ${data.mode === 'adaption_ai' ? 'Adaption AI' : 'Local rule extraction'} — verify all findings`, 9, true, 15);
    write(`Scholarship: ${data.scholarshipName || 'Not specified'}`, 11, true);
    write(`Updated academic year: ${data.academicYear || 'Not specified'}`);
    write(`Previous document: ${data.versions?.previous || data.documentMeta?.previous?.fileName || 'Not available'}`);
    write(`Updated document: ${data.versions?.updated || data.documentMeta?.updated?.fileName || 'Not available'}`);
    write(`Student profile: ${data.student?.course || 'Course not provided'} · ${data.student?.applicationType || 'Application type not provided'}`);
    if (Number.isFinite(Number(data.student?.income))) write(`Annual family income: INR ${Number(data.student.income).toLocaleString('en-IN')}`);
    if (Number.isFinite(Number(data.student?.marks))) write(`Academic marks: ${data.student.marks}%`);
    write(`Summary: ${data.summary || 'Policy findings are listed below.'}`, 10, false, 14);
    displayedChanges.forEach((change, index) => {
      write(`${index + 1}. ${change.category} — ${change.type}`, 11, true, 5);
      write(`Previous: ${change.previous}`);
      write(`Updated: ${change.updated}`);
      write(`Student impact: ${change.impactText}`);
      write(`Explanation: ${change.explanation}`);
      write(`Recommended action: ${change.recommendedAction || 'Review the official notification.'}`);
      write(change.pages, 8, false, 12);
    });
    if (data.actionPlan?.length) {
      write('Recommended action plan', 12, true, 8);
      data.actionPlan.forEach((action, index) => write(`${index + 1}. ${action}`));
    }
    if (data.limitations?.length) {
      write('Analysis limitations', 11, true, 5);
      data.limitations.forEach(item => write(`• ${item}`, 8));
    }
    write(data.disclaimer || 'This report is decision support only. Final eligibility and approval remain with the scholarship authority.', 8, true, 0);
    doc.save('scholarshift-policy-impact-report.pdf');
  };

  return <AppShell eyebrow="ANALYSIS REPORT" title="Policy impact report">
    <div className="report-banner"><div className="report-banner-icon"><Sparkles size={22}/></div><div><span className="eyebrow">{isDemo ? 'FICTIONAL DEMONSTRATION' : data.mode === 'adaption_ai' ? 'ADAPTION AI ANALYSIS' : 'LOCAL RULE EXTRACTION'}</span><h2>{data.scholarshipName || 'Scholarship analysis'}</h2><p>{data.versions?.previous || 'Previous version'} compared with {data.versions?.updated || data.academicYear || 'updated version'}</p></div><button className="button button-light" onClick={download}><Download size={16}/> Download PDF</button></div>
    <div className="inline-alert warning-alert"><AlertTriangle size={18}/><span>{data.notice || 'Review every finding against the original official notification. This is not an official eligibility decision.'}</span></div>
    <div className="report-summary-grid"><div className="summary-tile"><span>Findings identified</span><strong>{String(displayedChanges.length).padStart(2,'0')}</strong><small>Added, removed, modified or unchanged</small></div><div className="summary-tile"><span>Potentially affected</span><strong>{String(potentiallyAffected).padStart(2,'0')}</strong><small>Criterion-level assessment only</small></div><div className="summary-tile"><span>Needs verification</span><strong>{String(requiresReview).padStart(2,'0')}</strong><small>Ambiguous or incomplete evidence</small></div></div>
    <div className="section-row"><div><h2 className="section-title">Detected policy changes</h2><p className="section-subtitle">Review the previous rule, updated rule, possible student impact and source references.</p></div><span className={`status-chip ${isDemo ? 'sample' : 'success'}`}>{isDemo ? 'SAMPLE DATA' : 'UPLOADED DOCUMENTS'}</span></div>
    <div className="change-list">{displayedChanges.map((change,index)=><article className="change-card" key={`${change.category}-${index}`}><div className="change-top"><div><span className={`change-index index-${change.type.toLowerCase()}`}>{String(index+1).padStart(2,'0')}</span><strong>{change.category}</strong></div><span className={`change-tag ${change.type.toLowerCase()}`}>{change.type}</span></div><div className="comparison-row"><div><small>PREVIOUS POLICY</small><p>{change.previous}</p></div><div className="comparison-divider"/><div><small>UPDATED POLICY</small><p>{change.updated}</p></div></div><div className="impact-note"><div className="impact-note-icon">{change.type==='Unchanged'?<MinusCircle size={16}/>:<CheckCircle2 size={16}/>}</div><div><strong>{change.impactText}</strong><p>{change.explanation}</p>{change.recommendedAction&&<p><strong>Next action:</strong> {change.recommendedAction}</p>}</div></div><div className="evidence-row"><FileText size={14}/>{change.pages}<span className="severity">{change.severity || 'Review'}</span></div>{(change.oldQuote || change.newQuote) && <div className="evidence-quote"><ShieldCheck size={14}/><span>{change.oldQuote && `Previous: “${change.oldQuote}” `}{change.newQuote && `Updated: “${change.newQuote}”`}</span></div>}</article>)}</div>
    {data.actionPlan?.length > 0 && <section className="panel action-panel"><div className="panel-heading"><div><h3>Recommended next actions</h3><p>Review these actions before proceeding to the official scholarship portal.</p></div></div><ul className="action-list">{data.actionPlan.map((action,index)=><li key={index}><CheckCircle2 size={17}/>{action}</li>)}</ul></section>}
    {data.limitations?.length > 0 && <div className="notice"><AlertTriangle size={16}/><span>{data.limitations.join(' ')}</span></div>}
    <div className="notice"><ShieldCheck size={16}/><span>{data.disclaimer || 'ScholarShift provides decision support only. Final eligibility and approval remain with the relevant scholarship authority.'}</span></div>
    <div className="report-bottom"><Link to="/analyze" className="inline-link"><ArrowLeft size={15}/> Back to analysis</Link><span>Always verify the latest policy with its official source.</span></div>
  </AppShell>;
}
