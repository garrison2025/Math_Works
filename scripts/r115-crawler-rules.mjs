export function robotsAllows(body,agent,path){
  const groups=[];let g=null;
  for(const raw of body.split(/\r?\n/)){
   const line=raw.split('#')[0].trim(),m=line.match(/^([^:]+):\s*(.*)$/);
   if(!m)continue;
   const key=m[1].trim().toLowerCase(),value=m[2].trim();
   if(key==='user-agent'){
    if(!g||g.rules.length){g={agents:[],rules:[]};groups.push(g);}
    g.agents.push(value.toLowerCase());
   }else if(g&&(key==='allow'||key==='disallow'))g.rules.push({allow:key==='allow',pattern:value});
  }
  const token=agent.toLowerCase();
  const exact=groups.filter(g=>g.agents.includes(token));
  const selected=exact.length?exact:groups.filter(g=>g.agents.includes('*'));
  function matchesPath(pattern){
   if(!pattern)return false;
   const end=pattern.endsWith('$');
   const raw=end?pattern.slice(0,-1):pattern;
   const escaped=raw.split('*').map(p=>p.replace(/[.*+?^$(){}|[\]\\]/g,m=>'\\'+m)).join('.*');
   return new RegExp('^'+escaped+(end?'$':'')).test(path);
  }
  const matches=selected.flatMap(g=>g.rules).filter(r=>matchesPath(r.pattern));
  matches.sort((a,b)=>b.pattern.replace(/[*$]/g,'').length-a.pattern.replace(/[*$]/g,'').length||Number(b.allow)-Number(a.allow));
  return matches[0]?.allow??true;
 }

// Fetch combines repeated headers and loses their original boundaries.
// An unqualified restrictive directive after a scoped one may belong to a
// separate generic header. Treat that ambiguity conservatively, never as a pass.
export function indexRestricted(value){
 return /\b(?:noindex|nosnippet|none)\b|max-snippet\s*:\s*0\b/i.test(value);
}
export function headerRestricted(value,agent=''){
 for(const raw of value.split(',')){
  const part=raw.trim();
  const prefix=part.match(/^([a-z][a-z0-9_-]*)\s*:/i);
  const scoped=prefix&&!['max-snippet','max-image-preview','max-video-preview','unavailable_after'].includes(prefix[1].toLowerCase());
  if(scoped){
   if(agent&&prefix[1].toLowerCase()===agent.toLowerCase()&&indexRestricted(part.slice(prefix[0].length)))return true;
  }else if(indexRestricted(part))return true;
 }
 return false;
}
export const globalHeaderBlocked=value=>headerRestricted(value);
// Check all generic and named robot meta tags; an additional CDN-injected tag
// may restrict the response even if the first build-generated tag allows it.
export function metaRestricted(html,agent){
 for(const [tag] of html.matchAll(/<meta\b[^>]*>/gi)){
  const attrs=new Map([...tag.matchAll(/\b([a-z][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))/gi)].map(m=>[m[1].toLowerCase(),m[2]??m[3]??m[4]]));
  const name=(attrs.get('name')||'').toLowerCase();
  if((name==='robots'||(agent&&name===agent.toLowerCase()))&&indexRestricted(attrs.get('content')||''))return true;
 }
 return false;
}
