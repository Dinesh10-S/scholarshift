import { useMemo, useState } from 'react';
import { BellRing, BookmarkCheck, ExternalLink, Plus, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';

const initialSchemes = [
  { id: 'nsp-central', name: 'National Scholarship Portal — Central schemes', authority: 'Government of India', category: 'Central Government', level: 'Higher education', url: 'https://scholarships.gov.in/', followed: true, status: 'Source registered · monitoring prototype' },
  { id: 'tn-state', name: 'Tamil Nadu state scholarship schemes', authority: 'Tamil Nadu Government', category: 'State Government', level: 'School and higher education', url: 'https://www.tn.gov.in/', followed: true, status: 'Source link requires scheme-level verification' },
  { id: 'institution', name: 'Institution / university scholarships', authority: 'Your institution', category: 'College / University', level: 'Institution-specific', url: '', followed: false, status: 'Add your institution’s official URL before monitoring' },
  { id: 'private', name: 'Private and CSR scholarship programmes', authority: 'Private foundations / companies', category: 'Private / CSR', level: 'Varies by scheme', url: '', followed: false, status: 'Add an official scheme URL before monitoring' }
];

export default function Watchlist() {
  const [schemes, setSchemes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('scholarshift-watchlist') || 'null') || initialSchemes; }
    catch { return initialSchemes; }
  });
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [message, setMessage] = useState('');
  const save = (next) => { setSchemes(next); localStorage.setItem('scholarshift-watchlist', JSON.stringify(next)); };
  const filtered = useMemo(() => schemes.filter(s => (category === 'All' || s.category === category) && `${s.name} ${s.authority}`.toLowerCase().includes(query.toLowerCase())), [schemes, category, query]);
  const toggle = (id) => save(schemes.map(s => s.id === id ? { ...s, followed: !s.followed } : s));
  const addCustom = (e) => {
    e.preventDefault();
    if (!customName.trim() || !/^https:\/\//i.test(customUrl.trim())) { setMessage('Enter a scholarship name and a valid HTTPS official source URL.'); return; }
    const next = [{ id: `custom-${Date.now()}`, name: customName.trim(), authority: 'User-added source', category: 'Private / CSR', level: 'Custom source', url: customUrl.trim(), followed: true, status: 'Added by user · source requires verification' }, ...schemes];
    save(next); setCustomName(''); setCustomUrl(''); setMessage('Source added to your watchlist. It is not being monitored automatically yet.');
  };
  return <AppShell eyebrow="SCHOLARSHIP TRACKING" title="My scholarship watchlist">
    <div className="watch-hero panel"><div><span className="eyebrow">FOLLOW THE SCHEMES THAT MATTER</span><h2>Keep important scholarship sources together.</h2><p>Follow central, state, institutional and private scholarship sources. ScholarShift can organise them now; automatic source polling is a planned integration.</p></div><div className="watch-hero-icon"><BookmarkCheck size={32}/></div></div>
    <div className="section-row"><div><h2 className="section-title">Tracked sources</h2><p className="section-subtitle">{schemes.filter(s => s.followed).length} followed · {schemes.length} in your list</p></div><span className="status-chip sample">PROTOTYPE REGISTRY</span></div>
    <div className="toolbar panel"><div className="search-field"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search scholarships or authorities"/></div><div className="filter-field"><SlidersHorizontal size={15}/><select value={category} onChange={e=>setCategory(e.target.value)}><option>All</option><option>Central Government</option><option>State Government</option><option>College / University</option><option>Private / CSR</option></select></div></div>
    <div className="watch-list">{filtered.map(s => <article className="watch-card panel" key={s.id}><div className="watch-card-main"><div className="watch-symbol"><BellRing size={19}/></div><div><h3>{s.name}</h3><p>{s.authority} · {s.level}</p><span className="watch-status"><span className="status-dot"/>{s.status}</span>{s.url && <a href={s.url} target="_blank" rel="noreferrer" className="source-link">Open source <ExternalLink size={12}/></a>}</div></div><button className={`button ${s.followed ? 'button-outline' : ''}`} onClick={()=>toggle(s.id)}>{s.followed ? 'Following' : 'Follow source'}</button></article>)}</div>
    <section className="panel add-source-panel"><div className="panel-heading"><div><h3>Add an official scholarship source</h3><p>Enter a scheme or authority page. Verify that the URL belongs to the official organisation.</p></div><Plus size={19}/></div><form className="form-grid" onSubmit={addCustom}><label>Scholarship / source name<input value={customName} onChange={e=>setCustomName(e.target.value)} placeholder="e.g. University merit scholarship"/></label><label>Official HTTPS URL<input value={customUrl} onChange={e=>setCustomUrl(e.target.value)} placeholder="https://..."/></label><div className="form-actions"><button className="button" type="submit"><Plus size={15}/> Add to watchlist</button></div></form>{message && <div className="inline-alert"><ShieldCheck size={16}/><span>{message}</span></div>}</section>
    <div className="notice"><strong>Monitoring status</strong><span>Following a source does not mean it is being automatically scanned. Live scheduled monitoring, change verification and alert delivery are not implemented in this prototype.</span></div>
  </AppShell>;
}
