import {useEffect,useState} from "react";
import {getAdminSettings,getAdminAnalyses,updateGroq,deleteAdminAnalysis,deleteAllAdminAnalyses,adminLogout} from "../lib/api";

export default function Admin(){
  const [authed,setAuthed]=useState<boolean|null>(null),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[loginError,setLoginError]=useState(""),[rows,setRows]=useState<any[]>([]),[enabled,setEnabled]=useState(true),[configured,setConfigured]=useState(false),[key,setKey]=useState(""),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const load=async()=>{
    try{
      const s=await getAdminSettings();
      const data=await getAdminAnalyses();
      setEnabled(s.groq.enabled); setConfigured(s.groq.configured); setRows(data); setAuthed(true); setError("");
    }catch(e){
      const message=(e as Error).message||"";
      if(/authentication|session|expired|401/i.test(message)) setAuthed(false);
      else { setError(message||"Could not load admin data."); setAuthed(true); }
    }
  };
  useEffect(()=>{load()},[]);

  const login=async()=>{
    setBusy(true); setLoginError("");
    try{
      const r=await fetch("/api/admin/login",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.message||"Invalid email or password");
      setEmail(""); setPassword(""); setAuthed(true);
      await load();
    }catch(e){setAuthed(false);setLoginError((e as Error).message||"Login failed")}finally{setBusy(false)}
  };

  if(authed===null)return <section className="adminAuth"><div className="authCard"><p className="eyebrow">ADMIN PORTAL</p><h1>Checking session…</h1></div></section>;
  if(authed===false)return <section className="adminAuth"><div className="authCard"><p className="eyebrow">ADMIN PORTAL</p><h1>Sign in.</h1><input placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)}/><input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&login()}/><button onClick={login} disabled={busy}>{busy?"Signing in…":"Sign in"}</button>{loginError&&<div className="error">{loginError}</div>}</div></section>;

  const save=async()=>{try{setBusy(true);setError("");const d=await updateGroq({enabled,apiKey:key||undefined});setConfigured(d.configured);setKey("");setMsg("API settings saved.");}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
  const del=async(id:string)=>{if(!confirm("Delete this saved analysis?"))return;try{setBusy(true);setError("");await deleteAdminAnalysis(id);setRows(r=>r.filter(x=>String(x._id||x.id)!==id));}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
  const delAll=async()=>{if(!confirm("Delete ALL saved analyses? This cannot be undone."))return;try{setBusy(true);setError("");await deleteAllAdminAnalyses();setRows([]);}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
  return <section className="page"><div className="hero compact"><p className="eyebrow">ADMIN PORTAL</p><h1>Control center.</h1><p className="sub">Securely manage saved MongoDB data and Groq settings.</p></div>{error&&<div className="error">{error}</div>}<div className="settings"><div className="selectHead"><b>Groq API</b><span className={enabled?"status on":"status"}>{enabled?"Enabled":"Disabled"}</span></div><p className="muted">Key: {configured?"Configured":"Not configured"}</p><label className="switchRow">Enable Groq<input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/></label><label>Replace API key<input type="password" value={key} onChange={e=>setKey(e.target.value)} placeholder={configured?"Leave blank to keep current":"gsk_…"}/></label><button onClick={save} disabled={busy}>Save API settings</button>{msg&&<div className="success">{msg}</div>}<button className="ghost" disabled={busy} onClick={async()=>{await adminLogout();setRows([]);setAuthed(false)}}>Sign out</button></div><div className="adminData"><div className="selectHead"><div><b>Saved data</b><p className="muted">{rows.length} records loaded from MongoDB</p></div><button className="smallButton danger" disabled={!rows.length||busy} onClick={delAll}>Delete all</button></div>{rows.map(x=><article className="historyItem" key={x.id||x._id}><img src={x.imageUrl}/><div className="historyBody"><div className="muted">{new Date(x.createdAt).toLocaleString()}</div><b>{x.tags?.slice(0,5).join(" · ")||"Image analysis"}</b><p>{x.combinedSummary?.slice(0,220)}</p><button className="smallButton danger" disabled={busy} onClick={()=>del(String(x._id||x.id))}>Delete</button></div></article>)}</div></section>
}
