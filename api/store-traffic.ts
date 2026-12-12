import {timingSafeEqual} from "node:crypto";
import {googleSheetsAccessToken} from "../functions/_lib/google-readonly";
const spreadsheet="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const spreadsheetFor=(env:any)=>typeof env?.DIGIPLUS_PREVIEW_TEST_QF01_ID==="string"?env.DIGIPLUS_PREVIEW_TEST_QF01_ID:spreadsheet;
const range="'STORE_TRAFFIC'!A:H";
const b64=(v:any)=>Buffer.from(JSON.stringify(v)).toString("base64url");
const equal=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
async function accessToken(env?:any){ return googleSheetsAccessToken(env,"https://www.googleapis.com/auth/spreadsheets"); }catch(e:any){return res.status(500).json({error:e.message||"Gagal menyimpan traffic"})}
}
