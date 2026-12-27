import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { verifiedFirebaseUser } from "./src/lib/firebaseToken";

export interface Env {
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  META_APP_ID?: string; META_APP_SECRET?: string; META_REDIRECT_URI?: string;
  STRIPE_SECRET_KEY?: string;
}
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const lang=z.enum(["en","ja","ne","hi"]).default("en");
const brand=z.object({
 restaurantId:z.string().max(128),name:z.string().max(120),cuisineType:z.string().max(100),
 city:z.string().max(80).default("Tokyo"),country:z.string().max(80).default("Japan"),
 address:z.string().max(300).optional().default(""),openingHours:z.string().max(240).optional().default(""),
 phone:z.string().max(40).optional().default(""),description:z.string().max(1200).optional().default(""),
 brandPersonality:z.string().max(60).optional().default("contemporary"),designPreference:z.string().max(60).optional().default("modern"),
 primaryColor:z.string().max(20).optional().default("#1E40AF"),
 menuItems:z.array(z.object({name:z.string().max(120),price:z.number(),currency:z.string().max(10).default("JPY"),description:z.string().max(400).optional().default("")})).max(60).optional().default([])
});
type Brand=z.infer<typeof brand>;
function system(b:Brand,l:string){
 const names={en:"English",ja:"Japanese (polite hospitality register)",ne:"Nepali (natural Devanagari)",hi:"Hindi (natural Devanagari)"};
 const menu=b.menuItems.length?b.menuItems.map(x=>`- ${x.name}: ${x.currency==="JPY"?"¥":x.currency+" "}${x.price}${x.description?` (${x.description})`:""}`).join("\n"):"(No verified menu items. Never invent prices.)";
 return `You are the AI Marketing Director for ${b.name}. Cuisine: ${b.cuisineType}. Location: ${b.city}, ${b.country}. Address: ${b.address||"not provided"}. Hours: ${b.openingHours||"not provided"}. Phone: ${b.phone||"not provided"}. Personality: ${b.brandPersonality}. Design: ${b.designPreference}. Description: ${b.description}. Verified menu:\n${menu}\nWrite in ${names[l]||"English"}. Never invent prices, discounts, promo codes, dates, hours, or addresses. Keep copy refined and appetizing.`;
}
async function ai<T>(env:Env,sys:string,input:string,schema?:Record<string,unknown>):Promise<T|string>{
 if(!env.GEMINI_API_KEY||env.GEMINI_API_KEY==="MY_GEMINI_API_KEY")throw Error("GEMINI_NOT_CONFIGURED");
 const client=new GoogleGenAI({apiKey:env.GEMINI_API_KEY,httpOptions:{headers:{"User-Agent":"aistudio-build"}}});
 const result=await client.interactions.create({model:"gemini-helium",system_instruction:sys,input,store:false,...(schema?{response_format:{type:"text",mime_type:"application/json",schema}}:{})});
 const output=result.output_text?.trim(); if(!output)throw Error("EMPTY_MODEL_RESPONSE");
 return schema?JSON.parse(output) as T:output;
}
const schemas:Record<string,z.ZodTypeAny>={
 "/api/ai/poster-copy":z.object({brand,prompt:z.string().min(3).max(800),format:z.enum(["ig_square","ig_portrait","ig_story","fb_post","fb_cover","a4_flyer","digital_ad"]),language:lang,selectedDish:z.string().max(120).optional()}),
 "/api/ai/caption":z.object({brand,prompt:z.string().min(3).max(800),platform:z.enum(["instagram","facebook","announcement","story"]),language:lang,tone:z.enum(["warm","refined","direct","festive"]).default("warm")}),
 "/api/ai/campaign":z.object({brand,campaignType:z.string().min(2).max(100),goal:z.string().min(3).max(600),language:lang,postCount:z.number().int().min(2).max(12).default(5)}),
 "/api/ai/calendar":z.object({brand,month:z.string().regex(/^\\d{4}-\\d{2}$/),language:lang,includeJapanHolidays:z.boolean().default(true),includeNepaliFestivals:z.boolean().default(true),includeIndianFestivals:z.boolean().default(false),postsPerWeek:z.number().int().min(1).max(7).default(3),focusNote:z.string().max(400).optional().default("")}),
 "/api/ai/chat":z.object({brand,language:lang,messages:z.array(z.object({role:z.enum(["user","assistant"]),content:z.string().max(2000)})).min(1).max(20)})
};
const outputSchemas:Record<string,Record<string,unknown>>={
 "/api/ai/poster-copy":{type:"object",properties:{headline:{type:"string"},subheadline:{type:"string"},offerText:{type:"string"},ctaText:{type:"string"},caption:{type:"string"},hashtags:{type:"string"},suggestedLayout:{type:"string"},warnings:{type:"array",items:{type:"string"}}},required:["headline","subheadline","offerText","ctaText","caption","hashtags","suggestedLayout","warnings"]},
 "/api/ai/caption":{type:"object",properties:{variants:{type:"array",items:{type:"object",properties:{title:{type:"string"},caption:{type:"string"},cta:{type:"string"},hashtags:{type:"string"}},required:["title","caption","cta","hashtags"]}},warnings:{type:"array",items:{type:"string"}}},required:["variants","warnings"]},
 "/api/ai/campaign":{type:"object",properties:{campaignName:{type:"string"},summary:{type:"string"},posts:{type:"array",items:{type:"object",properties:{dayOffset:{type:"integer"},title:{type:"string"},platform:{type:"string"},hook:{type:"string"},caption:{type:"string"},cta:{type:"string"}},required:["dayOffset","title","platform","hook","caption","cta"]}},warnings:{type:"array",items:{type:"string"}}},required:["campaignName","summary","posts","warnings"]},
 "/api/ai/calendar":{type:"object",properties:{monthSummary:{type:"string"},entries:{type:"array",items:{type:"object",properties:{day:{type:"integer"},title:{type:"string"},pillar:{type:"string"},platform:{type:"string"},occasion:{type:"string"},captionDraft:{type:"string"}},required:["day","title","pillar","platform","occasion","captionDraft"]}}},required:["monthSummary","entries"]}
};
async function api(path:string,body:unknown,env:Env):Promise<Response>{
 const validator=schemas[path]; if(!validator)return json({error:"API route not found."},404);
 const parsed=validator.safeParse(body);if(!parsed.success)return json({error:"Invalid request input.",details:parsed.error.flatten()},400);
 const p=parsed.data as any;const b=p.brand as Brand;const prompt=p.prompt||"";
 try{
  if(path==="/api/ai/chat"){
   const messages=p.messages.map((m:any)=>`${m.role==="user"?"Owner":"Marketing Director"}: ${m.content}`).join("\n\n");
   const reply=await ai<string>(env,system(b,p.language)+" Respond concisely with actionable marketing advice.",messages);
   return json({ok:true,reply});
  }
  let task="";
  if(path==="/api/ai/poster-copy")task=`Create poster copy for ${p.format}${p.selectedDish?` featuring ${p.selectedDish}`:""}. Owner request: ${prompt}. Return headline (max 8 words), subheadline (max 16), offerText only if verified otherwise empty, ctaText (max 4), caption, hashtags, suggestedLayout (full-bleed/editorial-split/framed-card/minimal-top/bold-bottom), warnings for missing promo details.`;
  if(path==="/api/ai/caption")task=`Generate 3 distinct ${p.platform} caption variations with a ${p.tone} tone for: ${prompt}. Do not invent prices or discounts.`;
  if(path==="/api/ai/campaign")task=`Design a ${p.postCount} post ${p.campaignType} campaign. Goal: ${p.goal}. Return campaignName, summary, posts (dayOffset,title,platform,hook,caption,cta), warnings. Never invent discounts or prices.`;
  if(path==="/api/ai/calendar")task=`Create a monthly restaurant marketing plan for ${p.month} at approximately ${p.postsPerWeek} posts per week. Spread posts across the entire month, including the last week. Use relevant festival promotions, food highlights, and restaurant updates. Every post is a draft for owner approval, never imply it has been published. Use only verified restaurant details and never invent offers. Include Japan holidays: ${p.includeJapanHolidays}; Nepali festivals: ${p.includeNepaliFestivals}; Indian festivals: ${p.includeIndianFestivals}. Focus: ${p.focusNote}. Return monthSummary and entries (day,title,pillar,platform,occasion,captionDraft). Platforms: instagram, facebook, both.`;
  const data=await ai(env,system(b,p.language),task,outputSchemas[path]);
  return json({ok:true,data});
 }catch(e){const m=e instanceof Error?e.message:"AI request failed";if(m==="GEMINI_NOT_CONFIGURED")return json({error:"Gemini API key is not configured. Add GEMINI_API_KEY to Worker secrets."},503);return json({error:`AI service error: ${m}`},502);}
}
export default {async fetch(request:Request,env:Env):Promise<Response>{
 const url=new URL(request.url);
 if(url.pathname==="/api/health")return json({ok:true,timestamp:new Date().toISOString()});
 if(url.pathname==="/api/integrations/status")return json({gemini:{configured:Boolean(env.GEMINI_API_KEY&&env.GEMINI_API_KEY!=="MY_GEMINI_API_KEY"),label:"Gemini AI Marketing Engine"},meta:{configured:false,label:"Meta Graph API (Instagram & Facebook)",ownerManaged:true},stripe:{configured:false,label:"Stripe Billing (Japan & International)",ownerManaged:true}});
 if(url.pathname.startsWith("/api/ai/")){const uid=await verifiedFirebaseUser(request);if(!uid)return json({error:"Verified Firebase authentication required."},401);if(request.method!=="POST")return json({error:"Method not allowed."},405);let body:any;try{body=await request.json()}catch{return json({error:"Invalid JSON body."},400)}if(!body||typeof body!=="object"||!body.brand||typeof body.brand!=="object"||body.brand.restaurantId!==`rest-${uid}`)return json({error:"You can only use AI services for your own restaurant."},403);return api(url.pathname,body,env);}
 if(url.pathname==="/api/social/connect/init"||url.pathname==="/api/billing/checkout-preview")return json({configured:false,ownerManaged:true,message:"Intentionally left for owner configuration."},503);
 if(url.pathname.startsWith("/api/"))return json({error:"API route not found."},404);
 return env.ASSETS.fetch(request);
}} satisfies ExportedHandler<Env>;
