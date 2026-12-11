import {useState,useEffect,createContext,useContext} from 'react';
import {api,setTok} from './api';import {tr,money} from './i18n';
const C=createContext();const useC=()=>useContext(C);
const COL={red:'#E5484D',blue:'#3E63DD',green:'#30A46C',yellow:'#F5C518',black:'#222',white:'#f5f5f5',brown:'#8B5E3C',terracotta:'#D2691E',orange:'#F76B15',pink:'#E93D82',natural:'#D8C3A0'};
const dt=(d,l)=>new Date(d).toLocaleString(l==='ta'?'ta-IN':'en-IN',{dateStyle:'medium',timeStyle:'short'});
const Stars=({v=0})=><span>{[1,2,3,4,5].map(i=><span key={i} style={{color:i<=Math.round(v)?'var(--amb)':'var(--bd)'}}>★</span>)}</span>;
const Modal=({title,onClose,children})=><div className="modal" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="mbox"><div className="row" style={{marginBottom:8}}><h3 className="sp">{title}</h3><button className="btn alt sm" onClick={onClose}>✕</button></div>{children}</div></div>;
const LangSw=()=>{const{lang,setLang}=useC();return <span className="lang">{[['en','EN'],['ta','தமிழ்']].map(([k,l])=><button key={k} className={lang===k?'on':''} onClick={()=>setLang(k)}>{l}</button>)}</span>};

function Form({title,fields,init,onSave,onClose}){const{t}=useC();const[v,setV]=useState(init);const set=(k,x)=>setV(o=>({...o,[k]:x}));
 const pic=f=>{if(!f)return;const r=new FileReader();r.onload=()=>set('img',r.result);r.readAsDataURL(f)};
 return <Modal title={title} onClose={onClose}><form onSubmit={e=>{e.preventDefault();onSave(v)}}>
  {fields.map(([k,l,ty,opts])=><div key={k}><label>{t(l)}</label>
   {ty==='select'?<select required={!opts.opt} value={v[k]||''} onChange={e=>set(k,e.target.value)}><option value=""/>{opts.list.map(([a,b])=><option key={a} value={a}>{b}</option>)}</select>
   :ty==='area'?<textarea rows="3" value={v[k]||''} onChange={e=>set(k,e.target.value)}/>
   :ty==='img'?<div><input type="file" accept="image/*" onChange={e=>pic(e.target.files[0])}/>{v.img&&<img src={v.img} height="70" style={{marginTop:6,borderRadius:8}}/>}</div>
   :<input type={ty||'text'} step="any" required value={v[k]??''} onChange={e=>set(k,ty==='number'?e.target.value===''?'':+e.target.value:e.target.value)}/>}</div>)}
  <button className="btn" style={{marginTop:14}}>{t('save')}</button></form></Modal>}

const Timeline=({o})=>{const{t,lang}=useC();return <div><div className="bar" style={{margin:'8px 0 14px'}}><i style={{width:o.stage/7*100+'%'}}/></div>
 {[0,1,2,3,4,5,6,7].map(i=>{const h=o.hist.find(x=>x.s===i);return <div key={i} className={'tli'+(h?' done':'')+(i===o.stage?' cur':'')}><span className="dot">{h?'✓':i+1}</span><div><b>{t('st'+i)}</b><div className="mut">{h?dt(h.t,lang):t('waiting')}</div></div></div>})}</div>};

function OrderModal({id,onClose}){const{S,t,me,load,lang}=useC();const o=S.orders.find(x=>x._id===id);const[rv,setRv]=useState({stars:5,quality:5,delivery:5,comment:''});const[rp,setRp]=useState('');if(!o)return null;
 const staff=me.role!=='customer',p=S.products.find(x=>x._id===o.product);const go=async to=>{await api(`/orders/${id}/stage`,'PUT',{to});load()};
 const N=k=><input type="number" min="1" max="5" value={rv[k]} onChange={e=>setRv({...rv,[k]:+e.target.value})}/>;
 return <Modal title={o.code} onClose={onClose}><div className="mut"><b>{p?.name}</b> × {o.qty} · {o.color}<br/>{o.cname} · {o.phone}<br/>{o.address}</div>
  <div className="row" style={{margin:'10px 0'}}><span className="free">{t('free')}</span><span className="sp"/><b>{t('total')}: {money((p?.price||0)*o.qty)}</b></div>
  {staff&&<div className="row" style={{marginBottom:10}}>{o.stage<5&&<button className="btn" onClick={()=>go(o.stage+1)}>{t('adv')} {t('st'+(o.stage+1))} →</button>}
   {o.stage===5&&<button className="btn sal" onClick={()=>go(6)}>{t('condel')}</button>}{o.stage>0&&o.stage<6&&<button className="btn alt" onClick={()=>go(o.stage-1)}>← {t('back')}</button>}</div>}
  <Timeline o={o}/>
  {o.review?.stars?<div className="card"><Stars v={o.review.stars}/><div>{o.review.comment}</div>{o.review.reply&&<div className="mut">↳ {o.review.reply}</div>}
    {staff&&!o.review.reply&&<div className="row" style={{marginTop:8}}><input style={{flex:1}} placeholder={t('reply')} value={rp} onChange={e=>setRp(e.target.value)}/><button className="btn sm" onClick={async()=>{await api(`/orders/${id}/reply`,'POST',{reply:rp});load()}}>{t('reply')}</button></div>}</div>
  :!staff&&o.stage>=6&&<form onSubmit={async e=>{e.preventDefault();await api(`/orders/${id}/review`,'POST',rv);load()}}><h3>{t('give')}</h3>
    <label>{t('rall')} (1-5)</label>{N('stars')}<label>{t('rq')}</label>{N('quality')}<label>{t('rd')}</label>{N('delivery')}<label>{t('comment')}</label><textarea rows="2" value={rv.comment} onChange={e=>setRv({...rv,comment:e.target.value})}/><button className="btn" style={{marginTop:10}}>{t('save')}</button></form>}</Modal>}

function Dashboard(){const{S,t,lang}=useC();const[ins,setIns]=useState(null);useEffect(()=>{api('/insights').then(setIns).catch(()=>{})},[]);const[det,setDet]=useState(null);
 const c=f=>S.orders.filter(o=>f(o.stage)).length;const cards=[['s0',c(s=>s===0)],['s1',c(s=>s===1)],['s2',c(s=>s===2||s===3)],['s4',c(s=>s===4)],['s5',c(s=>s===5)],['s7',c(s=>s===7)]];
 const rev=ins?Object.entries(ins.revenue):[],mx=Math.max(1,...rev.map(r=>r[1]));
 return <div>{S.materials.filter(m=>m.qty<m.min).map(m=><div className="alert" key={m._id}>⚠️ <b>{m.name}</b> ({m.qty} {m.unit}) — {t('lowa')}</div>)}
  <div className="grid">{cards.map(([k,n],i)=><div key={k} className={'card stat'+(i%2?' pk':'')}><div className="ic">{i+1}</div><div><b className="n">{n}</b><span>{t(k)}</span></div></div>)}
   {ins&&<div className="card stat pk"><div className="ic">₹</div><div><b className="n">{money(ins.total)}</b><span>{t('revenue')}</span></div></div>}</div>
  <div className="two" style={{marginTop:16}}>
   <div className="card"><h3>{t('orders')}</h3>{S.orders.slice(0,5).map(o=><div className="row note" key={o._id}><span className="sp"><b>{o.code}</b><div className="mut">{o.cname}</div></span><span className={'pill'+(o.stage===0?' p':o.stage===7?' d':'')}>{t('st'+o.stage)}</span><button className="btn alt sm" onClick={()=>setDet(o._id)}>{t('details')}</button></div>)}{!S.orders.length&&<p className="mut">{t('noord')}</p>}</div>
   <div className="card"><h3>{t('revenue')}</h3>{rev.map(([n,v])=><div key={n} style={{margin:'8px 0'}}><div className="row"><span className="sp">{n}</span><b>{money(v)}</b></div><div className="bar"><i style={{width:v/mx*100+'%'}}/></div></div>)}</div></div>
  {det&&<OrderModal id={det} onClose={()=>setDet(null)}/>}</div>}

function Orders({mine}){const{S,t,lang}=useC();const[tab,setTab]=useState(0);const[det,setDet]=useState(null);const l=S.orders.filter(o=>tab?o.stage===7:o.stage<7);
 return <div><div className="hdr"><h2>{t(mine?'myorders':'orders')}</h2></div><div className="tabs">{[[0,'active'],[1,'hist']].map(([k,l])=><button key={k} className={tab===k?'on':''} onClick={()=>setTab(k)}>{t(l)}</button>)}</div>
  <div className="card scroll"><table className="tbl"><thead><tr>{['oid','cname','product','qty','status','exp'].map(h=><th key={h}>{t(h)}</th>)}<th/></tr></thead><tbody>
   {l.map(o=><tr key={o._id}><td><b>{o.code}</b></td><td>{o.cname}</td><td>{S.products.find(p=>p._id===o.product)?.name}</td><td>{o.qty}</td><td><span className={'pill'+(o.stage===0?' p':o.stage===7?' d':'')}>{t('st'+o.stage)}</span></td><td>{dt(o.expected,lang)}</td><td><button className="btn alt sm" onClick={()=>setDet(o._id)}>{t('details')}</button></td></tr>)}
   {!l.length&&<tr><td colSpan="7" className="mut">{t('noord')}</td></tr>}</tbody></table></div>{det&&<OrderModal id={det} onClose={()=>setDet(null)}/>}</div>}

function Wizard({p,onClose}){const{t,me,load}=useC();const[f,setF]=useState({color:p.colors[0],qty:1,cname:me.name,phone:me.phone,address:me.address||''});const[code,setCode]=useState('');const[err,setErr]=useState('');
 const ch=k=>e=>setF({...f,[k]:k==='qty'?Math.max(1,+e.target.value||1):e.target.value});
 const go=async e=>{e.preventDefault();try{const o=await api('/orders','POST',{...f,product:p._id});setCode(o.code);load()}catch(x){setErr(x.message)}};
 return <Modal title={p.name} onClose={onClose}>{code?<div style={{textAlign:'center'}}><h2 style={{color:'var(--pri)'}}>✓ {t('placed')}</h2><p>{t('oid')}</p><h2>{code}</h2></div>
  :<form onSubmit={go}><label>{t('colour')}</label><div className="row">{p.colors.map(c=><button type="button" key={c} className={'chip'+(f.color===c?' on':'')} onClick={()=>setF({...f,color:c})}><span className="sw" style={{background:COL[c.toLowerCase()]||'#bbb'}}/> {c}</button>)}</div>
   <label>{t('qty')}</label><input type="number" min="1" value={f.qty} onChange={ch('qty')}/><label>{t('cname')}</label><input required value={f.cname} onChange={ch('cname')}/>
   <label>{t('phone')}</label><input required value={f.phone} onChange={ch('phone')}/><label>{t('addr')}</label><textarea required rows="2" value={f.address} onChange={ch('address')}/>
   {err&&<div className="err">{err}</div>}<div className="row" style={{marginTop:14}}><b className="sp">{money(p.price*f.qty)}</b><span className="free">{t('free')}</span><button className="btn sal">{t('place')}</button></div></form>}</Modal>}

function Catalogue({manage}){const{S,t,me,load}=useC();const[ed,setEd]=useState(null);const[wz,setWz]=useState(null);const[q,setQ]=useState('');
 const sv=async o=>{const b={...o,colors:(o.colstr||'').split(',').map(s=>s.trim()).filter(Boolean)};delete b.colstr;if(!b.colors.length)b.colors=['Natural'];b.artisan=b.artisan?._id||b.artisan;
  b.material=b.material||undefined;await api('/products'+(b._id?'/'+b._id:''),b._id?'PUT':'POST',b);setEd(null);load()};
 const F=[['name','pname'],['cat','cat'],['img','photo','img'],['desc','desc','area'],['price','price','number'],['qty','stock','number'],['colstr','cols'],['material','mat1','select',{opt:1,list:S.materials.map(m=>[m._id,m.name])}],['per','per','number']];
 return <div><div className="hdr"><h2>{t(manage?'products':'shop')}</h2>{manage&&<button className="btn" onClick={()=>setEd({colstr:'',qty:0,price:0,per:0})}>+ {t('addp')}</button>}</div>
  <input style={{maxWidth:280,marginBottom:14}} placeholder="🔍" value={q} onChange={e=>setQ(e.target.value)}/>
  <div className="grid">{S.products.filter(p=>p.name.toLowerCase().includes(q.toLowerCase())).map(p=><div className="card pc" key={p._id}>{p.img?<img className="pimg" src={p.img}/>:<div className="ph">{p.cat}</div>}
   <div className="b"><div className="row"><span className="pill">{p.cat}</span><span className="sp"/><span className="free">{t('free')}</span></div><h3>{p.name}</h3><div className="mut">{t('by')} {p.artisan?.biz||p.artisan?.name}</div>
    <div className="row"><span className="price">{money(p.price)}</span><span className="sp"/><span className={'pill'+(p.qty<10?' p':'')}>{p.qty} {t('avail')}</span></div>
    <div className="row">{p.colors.map(c=><span key={c} title={c} className="sw" style={{background:COL[c.toLowerCase()]||'#bbb'}}/>)}</div><div className="mut">{p.desc}</div>
    <div className="row" style={{marginTop:'auto',paddingTop:8}}>{me.role==='customer'&&<button className="btn sal sm" onClick={()=>setWz(p)}>{t('ordnow')}</button>}
     {manage&&<><button className="btn alt sm" onClick={()=>setEd({...p,colstr:p.colors.join(', ')})}>{t('edit')}</button><button className="btn red sm" onClick={async()=>{if(confirm(t('sure'))){await api('/products/'+p._id,'DELETE');load()}}}>{t('del')}</button></>}</div></div></div>)}</div>
  {ed&&<Form title={t('products')} fields={F} init={ed} onSave={sv} onClose={()=>setEd(null)}/>}{wz&&<Wizard p={wz} onClose={()=>setWz(null)}/>}</div>}

function Materials(){const{S,t,load}=useC();const[ed,setEd]=useState(null);const[q,setQ]=useState(null);
 const sv=async o=>{await api('/materials'+(o._id?'/'+o._id:''),o._id?'PUT':'POST',o);setEd(null);load()};
 const ap=async o=>{const m=q.m,n=+o.q,u=q.use;if(u&&n>m.qty)return;await api('/materials/'+m._id,'PUT',{qty:+(m.qty+(u?-n:n)).toFixed(2),used:+(m.used+(u?n:0)).toFixed(2)});setQ(null);load()};
 return <div><div className="hdr"><h2>{t('materials')}</h2><button className="btn" onClick={()=>setEd({unit:'kg',qty:0,min:10,used:0})}>+ {t('addm')}</button></div>
  {S.materials.filter(m=>m.qty<m.min).map(m=><div className="alert" key={m._id}>⚠️ <b>{m.name}</b>: {m.qty} {m.unit} — {t('lowa')}</div>)}
  <div className="card scroll"><table className="tbl"><thead><tr><th>{t('mname')}</th><th>{t('avl')}</th><th>{t('status')}</th><th/></tr></thead><tbody>
   {S.materials.map(m=><tr key={m._id}><td><b>{m.name}</b></td><td>{m.qty} {m.unit}</td><td><span className={'pill'+(m.qty<m.min?' p':'')}>{t(m.qty<m.min?'low':'ok')}</span></td>
    <td><div className="row"><button className="btn sm" onClick={()=>setQ({m})}>{t('addst')}</button><button className="btn alt sm" onClick={()=>setQ({m,use:1})}>{t('use')}</button><button className="btn alt sm" onClick={()=>setEd(m)}>{t('edit')}</button><button className="btn red sm" onClick={async()=>{if(confirm(t('sure'))){await api('/materials/'+m._id,'DELETE');load()}}}>{t('del')}</button></div></td></tr>)}</tbody></table></div>
  {ed&&<Form title={t('materials')} fields={[['name','mname'],['unit','unit'],['qty','avl','number'],['min','minl','number']]} init={ed} onSave={sv} onClose={()=>setEd(null)}/>}
  {q&&<Form title={t(q.use?'use':'addst')+': '+q.m.name} fields={[['q','amount','number']]} init={{q:''}} onSave={ap} onClose={()=>setQ(null)}/>}</div>}

function Production(){const{S,t,load}=useC();const[ed,setEd]=useState(null);const pn=id=>S.products.find(p=>p._id===id)?.name;
 const prog=async(k,n)=>{await api(`/tasks/${k._id}/progress`,'PUT',{progress:n});load()};
 const Card=k=><div className="card" key={k._id}><div className="row"><h3 className="sp">{pn(k.product)}</h3><span className="pill">{k.qty}</span></div><div className="mut">{k.order?S.orders.find(o=>o._id===k.order)?.code+' · ':''}{t('due')}: {String(k.due).slice(0,10)}</div>
  <div className="bar" style={{margin:'10px 0'}}><i style={{width:k.progress+'%'}}/></div><div className="row"><b>{k.progress}%</b><span className="sp"/>{k.progress<100&&<><button className="btn sm" onClick={()=>prog(k,k.progress+25)}>+25%</button><button className="btn alt sm" onClick={()=>prog(k,100)}>{t('finish')}</button></>}
  <button className="btn red sm" onClick={async()=>{if(confirm(t('sure'))){await api('/tasks/'+k._id,'DELETE');load()}}}>{t('del')}</button></div></div>;
 const pe=S.tasks.filter(k=>k.progress<100),dn=S.tasks.filter(k=>k.progress>=100);
 return <div><div className="hdr"><h2>{t('production')}</h2><button className="btn" onClick={()=>setEd({qty:10,due:new Date().toISOString().slice(0,10)})}>+ {t('newt')}</button></div>
  <h3 style={{margin:'4px 0 10px'}}>{t('pend')} ({pe.length})</h3><div className="grid">{pe.map(Card)}</div><h3 style={{margin:'18px 0 10px'}}>{t('comp')} ({dn.length})</h3><div className="grid">{dn.map(Card)}</div>
  {ed&&<Form title={t('production')} fields={[['product','product','select',{list:S.products.map(p=>[p._id,p.name])}],['qty','howmany','number'],['due','due','date']]} init={ed} onSave={async o=>{await api('/tasks','POST',o);setEd(null);load()}} onClose={()=>setEd(null)}/>}</div>}

function Reviews(){const{S,t,lang}=useC();const[det,setDet]=useState(null);const l=S.orders.filter(o=>o.review?.stars);const avg=k=>l.length?l.reduce((s,o)=>s+o.review[k],0)/l.length:0;
 return <div><div className="hdr"><h2>{t('reviews')}</h2></div><div className="grid" style={{marginBottom:16}}>{[['rall','stars'],['rq','quality'],['rd','delivery']].map(([a,b])=><div className="card" key={a}><span className="mut">{t(a)}</span><div className="price" style={{fontSize:28}}>{avg(b)?avg(b).toFixed(1):'–'}</div><Stars v={avg(b)}/></div>)}</div>
  {l.map(o=><div className="card" key={o._id} style={{marginBottom:12}}><div className="row"><b className="sp">{o.code} · {o.cname}</b><Stars v={o.review.stars}/></div><p>{o.review.comment||'—'}</p>{o.review.reply?<div className="mut">↳ {o.review.reply}</div>:<button className="btn alt sm" onClick={()=>setDet(o._id)}>{t('reply')}</button>}</div>)}
  {!l.length&&<div className="card mut">{t('norev')}</div>}{det&&<OrderModal id={det} onClose={()=>setDet(null)}/>}</div>}

function Users(){const{S,t,me,load}=useC();return <div><div className="hdr"><h2>{t('users')}</h2></div><div className="card scroll"><table className="tbl"><thead><tr><th>{t('name')}</th><th>{t('phone')}</th><th>{t('role')}</th><th/></tr></thead><tbody>
 {S.users.map(u=><tr key={u._id}><td><b>{u.name}</b><div className="mut">{u.biz}</div></td><td>{u.phone}</td><td><span className="pill">{t(u.role)}</span></td><td>{u._id!==me.id&&<button className="btn red sm" onClick={async()=>{if(confirm(t('sure'))){await api('/users/'+u._id,'DELETE');load()}}}>{t('del')}</button>}</td></tr>)}</tbody></table></div></div>}

function Track(){const{t}=useC();const[q,setQ]=useState('');const[o,setO]=useState(null);const[err,setErr]=useState('');
 return <div><div className="hdr"><h2>{t('track')}</h2></div><form className="row" onSubmit={async e=>{e.preventDefault();setErr('');try{setO(await api('/track/'+encodeURIComponent(q)))}catch{setO(null);setErr(t('nf'))}}}><input style={{maxWidth:320}} placeholder={t('enterid')} value={q} onChange={e=>setQ(e.target.value)}/><button className="btn">{t('track')}</button></form>
  {err&&<p className="err">{err}</p>}{o&&<div className="card" style={{marginTop:14,maxWidth:520}}><b>{o.code}</b><Timeline o={o}/></div>}</div>}

function Auth({onLogin}){const{t}=useC();const[tab,setTab]=useState('login');const[v,setV]=useState({role:'artisan'});const[err,setErr]=useState('');const ch=k=>e=>setV({...v,[k]:e.target.value});
 const run=async(path,b)=>{setErr('');try{onLogin(await api(path,'POST',b))}catch(x){setErr(x.message)}};
 return <div className="auth"><div className="card" style={{width:'100%',maxWidth:440}}><div className="row"><h2 className="sp" style={{color:'var(--pri)'}}>🌾 {t('brand')}</h2><LangSw/></div><p className="mut">{t('tag')}</p>
  <div className="tabs">{['login','register'].map(k=><button key={k} className={tab===k?'on':''} onClick={()=>{setTab(k);setErr('')}}>{t(k)}</button>)}</div>
  <form onSubmit={e=>{e.preventDefault();run(tab==='login'?'/auth/login':'/auth/register',v)}}>
   {tab==='register'&&<><label>{t('role')}</label><select value={v.role} onChange={ch('role')}><option value="artisan">{t('artisan')}</option><option value="customer">{t('customer')}</option></select><label>{t('name')}</label><input required onChange={ch('name')}/></>}
   <label>{t('phone')}</label><input required maxLength="10" onChange={ch('phone')}/><label>{t('password')}</label><input required type="password" minLength="4" onChange={ch('password')}/>
   {tab==='register'&&(v.role==='artisan'?<><label>{t('loc')}</label><input required onChange={ch('location')}/><label>{t('biz')}</label><input required onChange={ch('biz')}/></>:<><label>{t('addr')}</label><textarea rows="2" onChange={ch('address')}/></>)}
   {err&&<div className="err">{err}</div>}<button className="btn" style={{width:'100%',marginTop:14}}>{t(tab==='login'?'login':'create')}</button></form>
  {tab==='login'&&<div style={{marginTop:14}}><div className="mut">{t('demos')}</div><div className="row" style={{marginTop:6}}>{[['artisan','9876543210','demo123'],['customer','9000000001','demo123'],['admin','9000000000','admin123']].map(([r,p,w])=><button key={r} className="btn alt sm" onClick={()=>run('/auth/login',{phone:p,password:w})}>{t(r)}</button>)}</div></div>}</div></div>}

const NAV={artisan:['dash','orders','products','materials','production','reviews','track'],admin:['dash','orders','products','materials','production','reviews','users','track'],customer:['shop','myorders','track']};
function Shell(){const base=useC();const{t,me,lang,logout}=base;const[S,setS]=useState(null);const[page,setPage]=useState('');const[bell,setBell]=useState(false);const[open,setOpen]=useState(false);
 const load=()=>api('/all').then(setS).catch(e=>e.message.includes('Login')&&logout());useEffect(()=>{load();const i=setInterval(load,8000);return()=>clearInterval(i)},[]);
 if(!S)return <div className="auth"><div className="card">Loading…</div></div>;
 const nav=NAV[me.role],cur=page||nav[0],un=S.notes.filter(n=>!n.read).length;
 const V={dash:Dashboard,orders:Orders,products:()=><Catalogue manage/>,materials:Materials,production:Production,reviews:Reviews,users:Users,track:Track,shop:Catalogue,myorders:()=><Orders mine/>}[cur];
 return <C.Provider value={{...base,S,load}}><div className="app"><aside className={'side'+(open?' open':'')}><div className="brand">🌾 {t('brand')}</div>
  {nav.map(k=><button key={k} className={'nav'+(cur===k?' on':'')} onClick={()=>{setPage(k);setOpen(false)}}>{t(k)}</button>)}<div className="sp"/>
  <div style={{padding:'6px 12px',fontSize:13}}>{me.name}<br/>{t(me.role)}{me.biz?' · '+me.biz:''}</div><button className="nav" onClick={logout}>{t('logout')}</button></aside>
  <div className="main"><div className="topbar"><button className="btn alt menu" onClick={()=>setOpen(!open)}>☰</button><b className="sp">{t('welcome')}, {me.name}</b><LangSw/><button className="bell" onClick={()=>setBell(true)}>🔔{un>0&&<b>{un}</b>}</button></div><div className="page"><V key={cur}/></div></div>
  {bell&&<Modal title={t('notes')} onClose={()=>setBell(false)}><button className="btn alt sm" onClick={async()=>{await api('/notes/read','POST');load()}}>{t('markr')}</button>
   {S.notes.map(n=><div key={n._id} className={'note'+(n.read?'':' un')}>{n[lang]}<div className="mut">{dt(n.createdAt,lang)}</div></div>)}{!S.notes.length&&<p className="mut">{t('nonote')}</p>}</Modal>}</div></C.Provider>}

export default function Root(){const[lang,setL]=useState(localStorage.lang||'en');const[me,setMe]=useState(()=>JSON.parse(localStorage.me||'null'));
 const login=r=>{setTok(r.token);localStorage.me=JSON.stringify(r.user);setMe(r.user)},logout=()=>{setTok(null);localStorage.removeItem('me');setMe(null)};
 return <C.Provider value={{lang,setLang:l=>{localStorage.lang=l;setL(l)},t:k=>tr(lang,k),me,logout}}>{me?<Shell/>:<Auth onLogin={login}/>}</C.Provider>}
