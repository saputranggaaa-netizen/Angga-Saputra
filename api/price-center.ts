import {timingSafeEqual,randomUUID} from "node:crypto";
import {googleSheetsAccessToken} from "../functions/_lib/google-readonly";
const spreadsheet="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const tab="'PRICE CENTER IMPORT'";
const headers=["Batch ID","Uploaded At","File Name","Document Type","Article","Product","Brand","Category","Price","Stock Qty","Promo","Valid From","Valid Until","Uploaded By","Status"];
const safe=(a:any,b:any)=>{const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&timingSafeEqual(x,y)};
const b64=(v:any)=>Buffer.from(typeof v==="string"?v:JSON.stringify(v)).toString("base64url");
async function auth(env?:any){ return googleSheetsAccessToken(env,"https://www.googleapis.com/auth/spreadsheets"); }catch(e){console.error("Price import error",e instanceof Error?e.message:"unknown");return res.status(503).json({error:e instanceof Error?e.message:"Import gagal"});}
}
