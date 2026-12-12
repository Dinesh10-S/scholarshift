import { useState } from 'react';
import { Bell, CheckCheck, ExternalLink, FileSearch, Info, ShieldAlert } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';

const initialItems = [
  { id: 'demo-001', type: 'important', title: 'A scholarship policy update was detected in the demo', scheme: 'Example Merit Scholarship', message: 'The fictional minimum marks threshold changes from 60% to 65%. The sample profile has 63%, so this condition may affect the student.', when: 'Demo event · 12 Dec 2026', read: false, source: 'Fictional test notification', action: 'Review sample report' },
  { id: 'demo-002', type: 'document', title: 'A new document requirement appears in the sample policy', scheme: 'Example Merit Scholarship', message: 'A bonafide certificate is listed in the updated fictional notification. Check the source document and whether the condition applies to your applicant type.', when: 'Demo event · 12 Dec 2026', read: false, source: 'Fictional test notification', action: 'Review document checklist' },
  { id: 'demo-003', type: 'info', title: 'Monitoring prototype is not connected to live sources', scheme: 'ScholarShift system notice', message: 'The current build does not poll government websites automatically. Use the monitoring page to explore the clearly labelled demo check.', when: 'System notice', read: true, source: 'Product status', action: 'View monitoring status' }
];

export default function Notifications() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem('scholarshift-notifications') || 'null') || initialItems; } catch { return initialItems; } });
  const [filter, setFilter] = useState('All');
  const save = next => { setItems(next); localStorage.setItem('scholarshift-notifications', JSON.stringify(next)); };
  const visible = items.filter(n => filter === 'All' || (filter === 'Unread' ? !n.read : n.type === filter.toLowerCase()));
  const markRead = id => save(items.map(n => n.id === id ? { ...n, read: true } : n));
  const markAll = () => save(items.map(n => ({ ...n, read: true })));
  return <AppShell eyebrow="STUDENT ALERTS" title="Notifications">
    <div className="section-row"><div><h2 className="section-title">Your scholarship updates</h2><p className="section-subtitle">Review alerts, policy changes and document reminders.</p></div><button className="button button-outline" onClick={markAll}><CheckCheck size={16}/> Mark all read</button></div>
    <div className="notification-summary"><div className="summary-tile"><span>Total alerts</span><strong>{items.length.toString().padStart(2,'0')}</strong><small>Including demonstrations</small></div><div className="summary-tile"><span>Unread</span><strong>{items.filter(n=>!n.read).length.toString().padStart(2,'0')}</strong><small>Need your review</small></div><div className="summary-tile"><span>Live alerts</span><strong>00</strong><small>No live source connection</small></div></div>
    <div className="notification-filters">{['All','Unread','Important','Document','Info'].map(f=><button key={f} onClick={()=>setFilter(f)} className={filter===f?'filter-active':''}>{f}</button>)}</div>
    <div className="notification-list">{visible.map(n=><article key={n.id} className={`notification-card panel ${n.read?'is-read':''}`}><div className={`notification-icon ${n.type}`}>{n.type==='important'?<ShieldAlert size={19}/>:n.type==='document'?<FileSearch size={19}/>:<Info size={19}/>}</div><div className="notification-content"><div className="notification-heading"><h3>{n.title}</h3>{!n.read && <span className="unread-dot"/>}</div><strong>{n.scheme}</strong><p>{n.message}</p><div className="notification-meta">{n.when} · {n.source}</div><button className="inline-link" onClick={()=>markRead(n.id)}>{n.read?'Read':'Mark as read'} <ExternalLink size={13}/></button></div></article>)}</div>
    <div className="notice"><strong>Demo alerts</strong><span>These are sample notifications, not alerts received from live government scholarship sources. Real alert delivery will be enabled after official source monitoring and verification are implemented.</span></div>
  </AppShell>;
}
