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

// X-Robots-Tag can carry multiple generic or user-agent-specific directives.
// Only generic restrictions fail the baseline; bot-specific restrictions are reported by probes.
export function globalHeaderBlocked(value){
 const blocking=/\b(?:noindex|nosnippet|none)\b|max-snippet\s*:\s*0\b/i;
 let scoped=false;
 for(const raw of value.split(',')){
  const part=raw.trim();
  const prefix=part.match(/^([a-z][a-z0-9_-]*)\s*:/i)?.[1]?.toLowerCase();
  if(prefix&&!['max-snippet','max-image-preview','max-video-preview','unavailable_after'].includes(prefix)){scoped=true;continue;}
  if(!scoped&&blocking.test(part))return true;
 }
 return false;
}
