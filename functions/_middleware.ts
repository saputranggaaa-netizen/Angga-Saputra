// Temporary private migration test gate, not a replacement for staff identity/authorization.
type Context = { request: Request; env: { DIGIPLUS_PREVIEW_PASSWORD?: string; DIGIPLUS_PREVIEW_PASSWORD_V2?: string }; next: () => Promise<Response> };
const encoder = new TextEncoder();
async function same(a:string,b:string):Promise<boolean>{
  const [x,y]=await Promise.all([crypto.subtle.digest("SHA-256",encoder.encode(a)),crypto.subtle.digest("SHA-256",encoder.encode(b))]);
  const p=new Uint8Array(x),q=new Uint8Array(y);let diff=0;
  for(let i=0;i<p.length;i++)diff|=p[i]^q[i];
  return diff===0;
}
const securityHeaders={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
function denied():Response{
  return new Response("Private Digiplus migration preview. Login required.",{status:401,headers:{...securityHeaders,"WWW-Authenticate":'Basic realm="Digiplus private preview", charset="UTF-8"'}});
}
export async function onRequest(context:Context):Promise<Response>{
  const {request,env}=context;
  const usingV2=env.DIGIPLUS_PREVIEW_PASSWORD_V2!==undefined;
  const secret=usingV2?env.DIGIPLUS_PREVIEW_PASSWORD_V2:env.DIGIPLUS_PREVIEW_PASSWORD;
  const binding=usingV2?"V2":"original";
  if(typeof secret!=="string" || !/^[!-~]{24,128}$/.test(secret)){
    console.warn(typeof secret!=="string" || secret.length===0
      ? `Digiplus preview gate: ${binding} password binding missing or empty`
      : `Digiplus preview gate: ${binding} password format invalid`);
    return new Response("Private preview is not configured.",{status:503,headers:securityHeaders});
  }
  const authorization=request.headers.get("Authorization")||"";
  if(!authorization.startsWith("Basic ")||authorization.length>1024){
    console.info(`Digiplus preview gate: ${binding} password configured; authentication required`);
    return denied();
  }
  let value:string;
  try{value=atob(authorization.slice(6));}catch{return denied();}
  if(!await same(value,"admin:"+secret))return denied();
  if(!["GET","HEAD","OPTIONS"].includes(request.method)){
    if(request.headers.get("Origin")!==new URL(request.url).origin)
      return new Response("Cross-origin request rejected.",{status:403,headers:securityHeaders});
  }
  const response=await context.next();
  const headers=new Headers(response.headers);
  for(const [key,v] of Object.entries(securityHeaders))headers.set(key,v);
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
