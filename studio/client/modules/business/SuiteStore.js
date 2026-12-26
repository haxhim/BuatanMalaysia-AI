import {useCallback,useEffect,useRef,useState} from "react";
import {api} from "../../ui";

// Each installation gets its own record set. Never replace a local write with a
// page that was fetched before the write finished.
export function useSuite(integration){
  const path=integration?"integrations/"+integration+"/business/records":"";
  const [state,set]=useState({path,rows:[],loading:!!path,busy:false,error:""});
  const queue=useRef(Promise.resolve());
  const active=useRef(path);
  const work=useCallback((operation,loading=false)=>{
    const run=async()=>{
      if(!path||active.current!==path)throw Error("Business workspace unavailable.");
      const patch=fn=>set(prev=>prev.path===path?{...prev,...fn(prev)}:prev);
      patch(()=>({busy:!loading,loading,error:""}));
      try{return await operation(patch)}
      catch(e){patch(()=>({error:e.message}));throw e}
      finally{patch(()=>({busy:false,loading:false}))}
    };
    const next=queue.current.then(run);
    queue.current=next.catch(()=>{});
    return next;
  },[path]);
  const refresh=useCallback(()=>work(async patch=>{
    const all=[];let after="";
    do{
      const page=await api(path+(after?"?after="+encodeURIComponent(after):""));
      all.push(...page.rows);after=page.after;
    }while(after && active.current===path);
    all.sort((a,b)=>b.updated-a.updated);
    patch(()=>({rows:all}));
    return all;
  },true),[work,path]);
  useEffect(()=>{
    active.current=path;
    set({path,rows:[],loading:!!path,busy:false,error:""});
    if(path)refresh().catch(()=>{});
    return ()=>{active.current=""};
  },[path,refresh]);
  const save=useCallback((kind,data,previous)=>work(async patch=>{
    const {row}=await api(path,previous?"PUT":"POST",{
      kind,data,...(previous?{id:previous.id,version:previous.version}:{})
    });
    patch(({rows})=>({rows:[row,...rows.filter(r=>r.id!==row.id)]}));
    return row;
  }),[path,work]);
  const remove=useCallback(row=>work(async patch=>{
    await api(path,"DELETE",{kind:row.kind,id:row.id,version:row.version});
    patch(({rows})=>({rows:rows.filter(r=>r.id!==row.id)}));
  }),[path,work]);
  return {...state,rows:state.path===path?state.rows:[],save,remove,refresh};
}
