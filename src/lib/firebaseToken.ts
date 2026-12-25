const project='lunar-setting-m3zd3';
const decode=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
export async function verifiedFirebaseUser(request:Request):Promise<string|null>{
 try {
  const token=request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]; if(!token)return null;
  const parts=token.split('.'); if(parts.length!==3)return null;
  const header=JSON.parse(new TextDecoder().decode(decode(parts[0])));
  const claims=JSON.parse(new TextDecoder().decode(decode(parts[1])));
  const now=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||!header.kid||claims.aud!==project||claims.iss!==`https://securetoken.google.com/${project}`||!claims.sub||typeof claims.sub!=='string'||claims.sub.length>128||typeof claims.exp!=='number'||claims.exp<=now||typeof claims.iat!=='number'||claims.iat>now||claims.auth_time>now||claims.email_verified!==true)return null;
  const res=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); if(!res.ok)return null;
  const data=await res.json() as {keys:JsonWebKey[]};
  const jwk=data.keys.find(k=>(k as JsonWebKey & {kid?:string}).kid===header.kid); if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  return ok?claims.sub:null;
 }catch{return null;}
}
