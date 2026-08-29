import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const BASE = import.meta.env.VITE_API_BASE || "/api";
export interface ModelResult { model: string; provider: string; analysis?: any; error?: string; durationMs: number; selectedTypes?: string[]; }
export interface AnalysisResult { id: string; imageUrl: string; results: ModelResult[]; combinedSummary: string; tags: string[]; modelsUsed: string; createdAt: string; selectedTypes?: string[]; }
export interface AnalysisStats { totalAnalyses: number; modelBreakdown: Record<string, number>; recentActivity: {date:string;count:number}[]; }
const json = async (url:string, init?:RequestInit) => { const r=await fetch(url,{credentials:"include",...init}); if(!r.ok) { const e=await r.json().catch(()=>({})); throw new Error(e.message||"Request failed"); } return r.json(); };
export const historyKey=["history"];
export const statsKey=["stats"];
export function useGetAnalysisHistory(){ return useQuery<AnalysisResult[]>({queryKey:historyKey,queryFn:()=>json(`${BASE}/analyze/history?limit=50`)}); }
export function useGetAnalysisStats(){ return useQuery<AnalysisStats>({queryKey:statsKey,queryFn:()=>json(`${BASE}/analyze/stats`)}); }
export function usePostAnalyze(){ const qc=useQueryClient(); return useMutation({mutationFn:async(data:{image:File;prompt?:string;types:string[]})=>{const f=new FormData();f.append("image",data.image);if(data.prompt)f.append("prompt",data.prompt);f.append("types",JSON.stringify(data.types));return json(`${BASE}/analyze`,{method:"POST",body:f}) as Promise<AnalysisResult>},onSuccess:()=>{qc.invalidateQueries({queryKey:historyKey});qc.invalidateQueries({queryKey:statsKey})}}); }
export async function getAdminSettings(){return json(`${BASE}/admin/settings`)}
export async function updateGroq(body:{enabled?:boolean;apiKey?:string}){return json(`${BASE}/admin/settings/groq`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})}
export async function getAnalysis(id:string){return json(`${BASE}/analyze/${id}`) as Promise<AnalysisResult>}
export async function deleteAnalysis(id:string){return json(`${BASE}/analyze/${id}`,{method:"DELETE"})}
export async function getAdminAnalyses(){return json(`${BASE}/admin/analyses`)}
export async function deleteAdminAnalysis(id:string){return json(`${BASE}/admin/analyses/${id}`,{method:"DELETE"})}
export async function deleteAllAdminAnalyses(){return json(`${BASE}/admin/analyses`,{method:"DELETE"})}
export async function adminLogout(){return json(`${BASE}/admin/logout`,{method:"POST",credentials:"include"})}
