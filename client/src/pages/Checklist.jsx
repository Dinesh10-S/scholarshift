import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, ClipboardCheck, FileCheck2, Info } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';

const seed = [
  { id: 'marksheet', title: 'Previous-year marksheet', kind: 'Required', reason: 'Listed as mandatory in the fictional sample notification.', status: 'pending', source: 'Updated notification · p. 4' },
  { id: 'income', title: 'Income certificate', kind: 'Required', reason: 'Listed as mandatory in the fictional sample notification.', status: 'pending', source: 'Updated notification · p. 4' },
  { id: 'bonafide', title: 'Bonafide certificate', kind: 'New requirement', reason: 'A newly added mandatory item in the fictional updated notification.', status: 'pending', source: 'Updated notification · p. 6' },
  { id: 'domicile', title: 'Domicile certificate', kind: 'Conditional', reason: "Check whether this applies to the student’s selected state and scheme.", status: 'not_applicable', source: 'Requires scheme-specific verification' },
  { id: 'originals', title: 'Keep original supporting records accessible', kind: 'Recommended', reason: 'A preparation reminder only; this is not a mandatory requirement stated by the fictional policy.', status: 'pending', source: 'General preparation suggestion, not a scheme rule' }
];

export default function Checklist() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem('scholarshift-checklist') || 'null') || seed; } catch { return seed; } });
  const completed = items.filter(i=>i.status==='prepared').length;
  const applicable = items.filter(i=>i.status!=='not_applicable').length;
  const remaining = items.filter(i=>i.status==='pending').length;
  const notApplicable = items.filter(i=>i.status==='not_applicable').length;
  const progress = applicable ? Math.round(completed / applicable * 100) : 100;
  const update = (id, status) => { const next=items.map(i=>i.id===id?{...i,status}:i); setItems(next); localStorage.setItem('scholarshift-checklist',JSON.stringify(next)); };
  const groups = useMemo(()=>['Required','New requirement','Conditional','Recommended'].map(kind=>({kind,items:items.filter(i=>i.kind===kind)})).filter(g=>g.items.length),[items]);
  return <AppShell eyebrow="APPLICATION PREPARATION" title="Document readiness checklist">
    <div className="checklist-hero panel"><div><span className="eyebrow">STUDENT DOCUMENT READINESS</span><h2>Know what is prepared and what still needs attention.</h2><p>Checklist items are generated from the latest analysis when available. Review the cited policy clause before treating an item as mandatory.</p></div><div className="progress-ring" style={{'--progress':`${progress}%`}}><div><strong>{progress}%</strong><small>prepared</small></div></div></div>
    <div className="checklist-progress panel"><div className="progress-label"><strong>{completed} of {items.length} items marked prepared</strong><span>{remaining} remaining · {notApplicable} not applicable</span></div><div className="progress-track"><span style={{width:`${progress}%`}}/></div></div>
    {groups.map(group=><section className="panel checklist-group" key={group.kind}><div className="panel-heading"><div><h3>{group.kind}</h3><p>{group.items.length} checklist item(s)</p></div><ClipboardCheck size={20}/></div><div className="checklist-items">{group.items.map(item=><article className="checklist-item" key={item.id}><button className={`check-toggle ${item.status==='prepared'?'checked':''}`} onClick={()=>update(item.id,item.status==='prepared'?'pending':'prepared')} aria-label={`Toggle ${item.title}`}>{item.status==='prepared'?<CheckCircle2 size={21}/>:<Circle size={21}/>}</button><div className="checklist-item-body"><div className="checklist-item-title"><strong>{item.title}</strong>{item.status==='prepared'&&<span className="status-chip success">PREPARED</span>}</div><p>{item.reason}</p><small><FileCheck2 size={12}/>{item.source}</small></div>{item.status==='not_applicable'?<button className="button button-small button-outline" onClick={()=>update(item.id,'pending')}>Review</button>:<button className="button button-small button-outline" onClick={()=>update(item.id,item.status==='prepared'?'pending':'prepared')}>{item.status==='prepared'?'Undo':'Mark prepared'}</button>}</article>)}</div></section>)}
    <div className="notice"><Info size={16}/><span>Checklist items are based on extracted policy mentions where available. A mention alone does not prove an item is mandatory. A document is mandatory only when the relevant official notification requires it. ScholarShift does not verify document authenticity or submit documents on your behalf. Enter sensitive details only through the relevant official scholarship portal when required.</span></div>
  </AppShell>;
}
