// Vérifie la séparation des données entre entreprises et le quota de 3 projets.
// Usage (base de test locale uniquement) : node --env-file=.env.local scripts/test-securite.mjs
import { createClient } from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
async function user(n){ const c=createClient(url,key,{auth:{persistSession:false}}); const {error}=await c.auth.signUp({email:`${n}${Date.now()}@x.fr`,password:'motdepasse123'}); if(error) throw error; return c; }
const a=await user('a'), b=await user('b');
for (let i=1;i<=4;i++){ const {error}=await a.from('projects').insert({title:'P'+i}); console.log('projet',i, error? 'REFUSÉ: '+error.message : 'ok'); }
const {data:bp}=await b.from('projects').select('*'); console.log('B voit projets de A:', bp.length);
const {error:qe, data:qd}=await a.from('quotas').update({projects_limit:999}).neq('plan','x').select(); console.log('A modifie son quota:', qe?qe.message:`${qd.length} ligne(s) modifiée(s)`);
const {data:q}=await a.from('quotas').select('projects_used,projects_limit').single(); console.log('quota A', q);
const {data:ap}=await a.from('projects').select('id'); await b.from('projects').delete().eq('id',ap[0].id); const {data:still}=await a.from('projects').select('id'); console.log('B supprime projet de A -> A a encore', still.length);
const {data:{user:ua}}=await a.auth.getUser();
const up=await b.storage.from('photos').upload(`${ua.id}/x/hack.png`, new Blob([new Uint8Array([1])],{type:'image/png'})); console.log('B écrit dans dossier de A:', up.error? 'REFUSÉ':'ACCEPTÉ');
const anon=createClient(url,key); const {data:an}=await anon.from('projects').select('*'); console.log('anonyme voit', an?.length);
const r=await anon.rpc('consume_credit',{kind:'image'}); console.log('anonyme consume_credit:', r.error? 'REFUSÉ':'accepté');
