import { Link } from 'react-router-dom';
import { ArrowUpRight, FileSearch, Files, ListChecks, Clock3, ArrowRight, Sparkles, Activity, BellRing, BookmarkCheck, ClipboardCheck } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';

export default function Dashboard() {
  return (
    <AppShell eyebrow="OVERVIEW" title="Welcome to ScholarShift">
      <div className="welcome-banner">
        <div>
          <div className="banner-kicker"><Sparkles size={14}/> YOUR SCHOLARSHIP POLICY WORKSPACE</div>
          <h2>Make sense of every policy update.</h2>
          <p>Compare notification versions, understand which changes may matter to you, and prepare for the next step.</p>
          <Link to="/analyze" className="button button-light">Start new analysis <ArrowRight size={16}/></Link>
        </div>
        <div className="banner-art"><div className="art-card art-one"><Files size={21}/><span>Policy versions</span><strong>02</strong></div><div className="art-card art-two"><ListChecks size={21}/><span>Personal impact</span><strong>01 report</strong></div><div className="art-orbit"/></div>
      </div>

      <div className="section-row"><div><h2 className="section-title">Your workspace</h2><p className="section-subtitle">A quick view of the prototype and its demonstration data.</p></div><Link to="/analyze" className="inline-link">New analysis <ArrowUpRight size={16}/></Link></div>
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-icon purple"><FileSearch size={19}/></div><span>Sample analyses</span><strong>01</strong><small>Fictional demonstration</small></div>
        <div className="stat-card"><div className="stat-icon teal-bg"><Files size={19}/></div><span>Policy versions</span><strong>02</strong><small>Sample old and updated versions</small></div>
        <div className="stat-card"><div className="stat-icon amber"><ListChecks size={19}/></div><span>Example action items</span><strong>04</strong><small>Illustrative checklist items</small></div>
      </div>

      <div className="section-row"><div><h2 className="section-title">New product capabilities</h2><p className="section-subtitle">The uploaded project concept adds tracking, notifications and document readiness.</p></div><span className="status-chip sample">PROTOTYPE MODULES</span></div>
      <div className="capability-grid">
        <Link to="/watchlist" className="capability-card panel"><div className="capability-icon"><BookmarkCheck size={20}/></div><h3>Scholarship watchlist</h3><p>Keep official scholarship sources and schemes you want to follow in one place.</p><span>Open watchlist <ArrowRight size={14}/></span></Link>
        <Link to="/monitoring" className="capability-card panel"><div className="capability-icon"><Activity size={20}/></div><h3>Source monitoring</h3><p>Explore the planned source-checking and policy version discovery workflow.</p><span>View monitoring <ArrowRight size={14}/></span></Link>
        <Link to="/notifications" className="capability-card panel"><div className="capability-icon"><BellRing size={20}/></div><h3>Personalised alerts</h3><p>Review example notifications for policy changes and newly added requirements.</p><span>View notifications <ArrowRight size={14}/></span></Link>
        <Link to="/checklist" className="capability-card panel"><div className="capability-icon"><ClipboardCheck size={20}/></div><h3>Document readiness</h3><p>Track required, conditional and newly introduced document preparation tasks.</p><span>Open checklist <ArrowRight size={14}/></span></Link>
      </div>

      <div className="content-grid">
        <section className="panel"><div className="panel-heading"><div><h3>Recent analysis</h3><p>Your sample policy comparison</p></div><span className="status-chip sample">SAMPLE</span></div><div className="analysis-row"><div className="document-icon"><Files size={20}/></div><div className="analysis-info"><strong>Sample Scholarship Scheme</strong><span>2025–26 compared with 2026–27</span><small><Clock3 size={13}/> Fictional demonstration dataset</small></div><Link to="/report" className="round-arrow" aria-label="View sample report"><ArrowUpRight size={17}/></Link></div><div className="panel-foot"><Link to="/report" className="inline-link">View sample report <ArrowRight size={15}/></Link></div></section>
        <section className="panel next-panel"><div className="next-icon"><Sparkles size={20}/></div><h3>Ready to compare a policy?</h3><p>Upload previous and updated scholarship notifications and review the changes against your student profile.</p><Link to="/analyze" className="button button-outline">Create comparison <ArrowRight size={16}/></Link></section>
      </div>
      <div className="notice"><strong>Prototype data notice</strong><span>The watchlist, notifications, monitoring event and checklist include sample or user-entered demonstration data. Scheduled government website monitoring and live alert delivery are not yet implemented. Do not treat sample rules as official scholarship guidance.</span></div>
    </AppShell>
  );
}
