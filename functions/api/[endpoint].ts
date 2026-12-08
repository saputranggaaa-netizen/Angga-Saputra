// Cloudflare Pages compatibility bridge. Existing API handlers remain unchanged.
import { adaptHandler } from "../_lib/vercel-adapter";
import h0 from "../../api/access-log";
import h1 from "../../api/admin-session";
import h2 from "../../api/customer-engagement";
import h3 from "../../api/feedback";
import h4 from "../../api/nirwana";
import h5 from "../../api/price-catalog-sheet";
import h6 from "../../api/price-catalog-upload";
import h7 from "../../api/price-center";
import h8 from "../../api/price-list-documents";
import h9 from "../../api/product-catalog";
import h10 from "../../api/samsung-promos";
import h11 from "../../api/store-traffic";
const handlers: Record<string, (req:any,res:any)=>Promise<any>> = {
  "access-log": h0,
  "admin-session": h1,
  "customer-engagement": h2,
  "feedback": h3,
  "nirwana": h4,
  "price-catalog-sheet": h5,
  "price-catalog-upload": h6,
  "price-center": h7,
  "price-list-documents": h8,
  "product-catalog": h9,
  "samsung-promos": h10,
  "store-traffic": h11,
};
export async function onRequest(context: {request:Request; env:Record<string,unknown>; params:Record<string,string|string[]>}) {
  const {request,env,params}=context;
  const endpoint=params.endpoint;
  if(typeof endpoint!=="string" || !Object.prototype.hasOwnProperty.call(handlers,endpoint))
    return Response.json({error:"API not found"},{status:404,headers:{"Cache-Control":"no-store"}});
  // Explicit opt-in: existing endpoints use the real store's Sheets and other services.
  // Protect the preview with Cloudflare Access before enabling.
  if(env.DIGIPLUS_API_ENABLED!=="true")
    return Response.json({error:"Cloudflare API belum dikonfigurasi. Hubungi admin."},{status:503,headers:{"Cache-Control":"no-store"}});
  return adaptHandler(request,handlers[endpoint]);
}
