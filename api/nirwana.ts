import {googleSheetsAccessToken} from "../functions/_lib/google-readonly";
const spreadsheet="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const spreadsheetFor=(env:any)=>typeof env?.DIGIPLUS_PREVIEW_TEST_QF01_ID==="string"?env.DIGIPLUS_PREVIEW_TEST_QF01_ID:spreadsheet;
const range="'NIRWANA_TRACKING'!A:N";
const b64=(v:any)=>Buffer.from(JSON.stringify(v)).toString("base64url");
async function accessToken(env?:any){ return googleSheetsAccessToken(env,"https://www.googleapis.com/auth/spreadsheets"); }catch(e:any){return res.status(500).json({error:e.message||"Gagal mengakses data Nirwana"})}
}
