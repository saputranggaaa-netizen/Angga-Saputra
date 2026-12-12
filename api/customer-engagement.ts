import {randomUUID,timingSafeEqual} from "node:crypto";
import {googleSheetsAccessToken} from "../functions/_lib/google-readonly";
const spreadsheet="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const spreadsheetFor=(env:any)=>typeof env?.DIGIPLUS_PREVIEW_TEST_QF01_ID==="string"?env.DIGIPLUS_PREVIEW_TEST_QF01_ID:spreadsheet;
const tab="'CUSTOMER ENGAGEMENT'";
const clean=(s:any)=>String(s??"").trim().slice(0,120);
const safe=(a:any,b:any)=>{const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&timingSafeEqual(x,y)};
const b64=(v:any)=>Buffer.from(typeof v==="string"?v:JSON.stringify(v)).toString("base64url");
let cached:{token:string,until:number}|null=null;
async function token(env?:any){ return googleSheetsAccessToken(env,"https://www.googleapis.com/auth/spreadsheets"); }catch(e){console.error("Engagement Sheets error",e);return res.status(503).json({error:e instanceof Error?e.message:"Gagal mengakses Google Sheets"});}
}
