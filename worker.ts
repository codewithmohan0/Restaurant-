export interface Env {
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  META_APP_ID?: string;
  META_APP_SECRET?: string;
  META_REDIRECT_URI?: string;
  STRIPE_SECRET_KEY?: string;
}
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url);
  if(url.pathname==="/api/health") return json({ok:true,timestamp:new Date().toISOString()});
  if(url.pathname==="/api/integrations/status") return json({
   gemini:{configured:Boolean(env.GEMINI_API_KEY),label:"Gemini AI Marketing Engine"},
   meta:{configured:Boolean(env.META_APP_ID&&env.META_APP_SECRET),label:"Meta Graph API (Instagram & Facebook)",redirectUriConfigured:Boolean(env.META_REDIRECT_URI)},
   stripe:{configured:Boolean(env.STRIPE_SECRET_KEY),label:"Stripe Billing (Japan & International)"}
  });
  if(url.pathname.startsWith("/api/")){
   return json({error:env.GEMINI_API_KEY?"This API route is not yet ported to the Cloudflare Worker runtime.":"Gemini API key is not configured on the Worker. Add GEMINI_API_KEY in Worker Settings > Variables and Secrets."},503);
  }
  return env.ASSETS.fetch(request);
 }
} satisfies ExportedHandler<Env>;
