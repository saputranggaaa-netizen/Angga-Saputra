export type SpecCatalogProduct={article:string;ean?:string|null;eans?:string[];name:string;brand:string;normal:number|null;price:number|null;stock:number|null};
export type MatchCandidate={product:SpecCatalogProduct;score:number;reason:"sap"|"ean"|"name"};
const normalize=(value:unknown)=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const tokens=(value:unknown)=>new Set(normalize(value).split(" ").filter(x=>x.length>1&&!["the","with","and","for","from","black","white","silver","blue","green","gray","grey"].includes(x)));
export function rankSpecCardMatches(cardText:string,products:SpecCatalogProduct[],brandHint=""):MatchCandidate[]{
 const raw=String(cardText||"").toUpperCase(),normalized=normalize(raw),eanTokens=new Set((raw.match(/\b\d{8,14}\b/g)||[]));
 const brand=normalize(brandHint==="Need Review"?"":brandHint);
 const scored:MatchCandidate[]=[];
 for(const product of products){
  const article=String(product.article||"").trim().toUpperCase();
  const eans=[...(product.eans||[]),product.ean||""].map(x=>String(x).replace(/\s/g,"")).filter(Boolean);
  if(article&&new RegExp("(^|[^A-Z0-9])"+article.replace(/[.*+?^$()|[\]\\]/g,"\\$&")+"($|[^A-Z0-9])","i").test(raw)){
   scored.push({product,score:1,reason:"sap"});continue;
  }
  if(eans.some(value=>eanTokens.has(value)||raw.includes(value))){
   scored.push({product,score:.99,reason:"ean"});continue;
  }
  const productTokens=tokens(product.name),cardTokens=tokens(normalized);
  if(!productTokens.size)continue;
  let overlap=0;for(const token of productTokens)if(cardTokens.has(token))overlap++;
  const coverage=overlap/productTokens.size;
  const productBrand=normalize(product.brand);
  const brandMatch=!brand||productBrand===brand||brand==="xiaomi"&&productBrand==="redmi"||brand==="redmi"&&productBrand==="xiaomi";
  if(!brandMatch&&brand)continue;
  const score=Math.min(.94,coverage*.82+(brandMatch ? .12 : 0));
  if(score>=.34)scored.push({product,score,reason:"name"});
 }
 return scored.sort((a,b)=>b.score-a.score||String(a.product.name).localeCompare(String(b.product.name)));
}
export function chooseSpecCardMatch(candidates:MatchCandidate[]):string{
 const first=candidates[0],second=candidates[1];
 if(!first)return "";
 if(first.reason==="sap"||first.reason==="ean")return first.product.article;
 if(first.score>=.78&&(!second||first.score-second.score>=.13))return first.product.article;
 return "";
}
export function specCardBrandFromText(text:string):string{
 const value=normalize(text);
 if(/\b(xiaomi|redmi|poco)\b/.test(value))return "Xiaomi";
 if(/\b(samsung|galaxy)\b/.test(value))return "Samsung";
 if(/\b(oppo|reno|find x)\b/.test(value))return "OPPO";
 if(/\b(motorola|moto|razr)\b/.test(value))return "Motorola";
 if(/\b(huawei)\b/.test(value))return "Huawei";
 if(/\b(infinix)\b/.test(value))return "Infinix";
 if(/\b(apple|iphone|ipad|macbook|airpods|apple watch)\b/.test(value))return "Apple";
 if(/\b(amazfit)\b/.test(value))return "Amazfit";
 return "Need Review";
}
