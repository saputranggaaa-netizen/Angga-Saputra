const lastSent=new Map<string,number>();
export type IssueModule="app"|"customer-engagement"|"feedback"|"nirwana"|"bnpl-manual-input";
export function reportSmartIssue(module:IssueModule,code:string,httpStatus=0):void{
 try{
  const safeCode=/^[A-Z0-9_]{3,60}$/.test(code)?code:"CLIENT_ERROR";
  const key=module+"|"+safeCode+"|"+httpStatus,now=Date.now();
  if((lastSent.get(key)||0)>now-30000)return;
  lastSent.set(key,now);
  const payload={action:"report",module,code:safeCode,httpStatus:Number.isInteger(httpStatus)?Math.max(0,Math.min(599,httpStatus)):0};
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1500);
  void fetch("/api/smart-issue-monitor",{method:"POST",cache:"no-store",keepalive:true,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:controller.signal}).catch(()=>{}).finally(()=>clearTimeout(timer));
 }catch{/* Monitoring is best-effort and never blocks the feature being monitored. */}
}
export function installSmartIssueErrorListeners():()=>void{
 const onError=()=>reportSmartIssue("app","UNHANDLED_ERROR");
 const onRejection=()=>reportSmartIssue("app","UNHANDLED_REJECTION");
 window.addEventListener("error",onError);
 window.addEventListener("unhandledrejection",onRejection);
 return ()=>{window.removeEventListener("error",onError);window.removeEventListener("unhandledrejection",onRejection)};
}
