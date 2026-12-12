// Translate Fetch API requests to the limited Vercel req/res contract used by this repo.
export async function adaptHandler(request:Request, handler:(req:any,res:any)=>Promise<any>, env?:Record<string,unknown>, identity?:{id:string;name:string;role:"Admin"|"PIC"|"Staff"}):Promise<Response> {
  const url=new URL(request.url);
  const headers=Object.fromEntries(request.headers.entries());
  const query:Record<string,string|string[]>=Object.create(null);
  for(const [key,value] of url.searchParams){
    const old=query[key];
    query[key]=old===undefined?value:Array.isArray(old)?[...old,value]:[old,value];
  }
  let body:unknown=undefined;
  if(request.method!=="GET" && request.method!=="HEAD" && request.body){
    try {
      const raw=await request.text();
      if(raw.trim()) body=JSON.parse(raw);
    } catch {
      return Response.json({error:"Invalid JSON request"},{status:400,headers:{"Cache-Control":"no-store"}});
    }
  }
  const outgoing=new Headers({"Cache-Control":"no-store"});
  let status=200;
  let response:Response|undefined;
  const res={
    setHeader(name:string,value:string|number|Array<string>){
      outgoing.delete(name);
      for(const v of Array.isArray(value)?value:[value]) outgoing.append(name,String(v));
      return res;
    },
    status(code:number){status=code;return res;},
    json(value:unknown){
      if(response)throw new Error("Response already sent");
      outgoing.set("Content-Type","application/json; charset=utf-8");
      response=new Response(request.method==="HEAD"?null:JSON.stringify(value),{status,headers:outgoing});
      return response;
    }
  };
  try {
    await handler({method:request.method,headers,query,body,url:request.url,env,identity},res);
    return response??Response.json({error:"API returned no response"},{status:502,headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Cloudflare API execution failed"},{status:500,headers:{"Cache-Control":"no-store"}});
  }
}
