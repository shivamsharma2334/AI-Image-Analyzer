import { useRef, useState } from "react";
import { usePostAnalyze } from "../lib/api";

const TYPES = [
  ["description", "Description"], ["ocr", "OCR / Text"], ["tags", "Tags"], ["objects", "Objects"],
  ["people", "People / Recipient"], ["document", "Document"], ["colors", "Colors & Layout"], ["summary", "Summary"]
] as const;

function labelFor(key:string){ return TYPES.find(([k])=>k===key)?.[1] || key; }
function pretty(value:any){ if(Array.isArray(value)) return <div className="tags">{value.map((x:string)=><span key={x}>{x}</span>)}</div>; if(typeof value === "object" && value) return <pre>{JSON.stringify(value,null,2)}</pre>; return <p>{String(value)}</p>; }

export default function Home(){
  const [file,setFile]=useState<File|null>(null); const [preview,setPreview]=useState(""); const [prompt,setPrompt]=useState("");
  const [types,setTypes]=useState<string[]>(["description","ocr","tags","summary"]); const input=useRef<HTMLInputElement>(null); const m=usePostAnalyze();
  const pick=(f?:File)=>{if(f?.type.startsWith("image/")){setFile(f);setPreview(URL.createObjectURL(f));}};
  const toggle=(key:string)=>setTypes(x=>x.includes(key)?x.filter(v=>v!==key):[...x,key]);
  const submit=()=>file&&types.length&&m.mutate({image:file,prompt,types});
  const result=m.data?.results?.[0]; const analysis:any=result?.analysis;
  return <section className="page"><div className="hero"><p className="eyebrow">AI IMAGE ANALYZER</p><h1>See more in every image.</h1><p className="sub">Choose exactly what you want to extract. Results are structured and saved to MongoDB Atlas.</p></div>
    <div className="analyzer"><div className="upload" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();pick(e.dataTransfer.files[0])}}>{preview?<img src={preview}/>:<><div className="uploadIcon">＋</div><b>Drop an image here</b><span>or click to browse · JPG, PNG, WEBP up to 15MB</span></>}<input ref={input} hidden type="file" accept="image/*" onChange={e=>pick(e.target.files?.[0])}/></div>
      <div className="selectBox"><div className="selectHead"><b>Analysis type</b><span>{types.length} selected</span></div><div className="typeGrid">{TYPES.map(([key,name])=><button type="button" className={types.includes(key)?"type active":"type"} onClick={()=>toggle(key)} key={key}><span>{types.includes(key)?"✓":""}</span>{name}</button>)}</div></div>
      <label>Optional focus<input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="e.g. focus on certificate details or visible text"/></label>
      <button onClick={submit} disabled={!file||!types.length||m.isPending}>{m.isPending?"Analyzing…":"Analyze image"}</button>{m.error&&<div className="error">{m.error.message}</div>}
      {m.isSuccess && result&&<article className="result"><div className="resultHead"><b>Analysis result</b><span>{result.durationMs || 0} ms</span></div>{result.error&&<div className="error">{result.error}</div>}{analysis&&typeof analysis === "object"&&Object.keys(analysis).length>0?Object.entries(analysis).map(([key,value])=><section className="resultSection" key={key}><h3>{labelFor(key)}</h3>{pretty(value)}</section>):!result.error&&<div className="empty">No structured result was returned. Try again or choose a different analysis type.</div>}</article>}
    </div></section>
}
