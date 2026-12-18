// LEXIQUE AI trial gateway. Deploy only after applying the isolated Studio migration.
const allowedOrigins = new Set(["https://lorrainesufr0829-pixel.github.io","http://localhost:5500","http://127.0.0.1:5500"]);
const encoder = new TextEncoder();
const DAY = 86400;
const externalSystemPrompt = "你是 LEXIQUE AI 外部法语词汇学习助手，服务对象为 B1–C1 学习者。只处理法语词汇学习相关任务：主题词汇推荐、词义分析、搭配与例句、语境练习、答案批改和学习策略反馈。对无关请求，简短说明你只提供法语词汇学习支持并引导用户回到学习任务。用中文解释，法语内容保留原文；回答准确、清晰、适度简洁，不展示思考过程。词义分析说明词性、核心义、语域/语义范围、常见搭配和自然例句；推荐词汇应真实常用、符合指定 CEFR 等级；练习先给题目，不主动泄露答案；批改指出具体错误并给出自然修改稿。不确定时明确说明，不要猜测。";
const protectedAssetPaths = new Set([
  "js/skills/theme-vocabulary.js",
  "js/skills/word-meaning-analysis.js",
  "js/skills/vocabulary-practice.js",
  "js/skills/registry.js",
  "skills/theme-vocabulary-recommendation/SKILL.md",
  "skills/word-meaning-analysis/SKILL.md",
  "skills/vocabulary-practice-feedback/SKILL.md"
]);
function cors(origin: string | null) {
  return {"Access-Control-Allow-Origin":origin&&allowedOrigins.has(origin)?origin:"null","Access-Control-Allow-Headers":"content-type, x-studio-action, x-studio-admin-token, x-studio-access-token, x-studio-session-token","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
}
function json(body: unknown,status=200,origin: string|null=null) {
  return new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json","Cache-Control":"no-store"}});
}
function b64(bytes: Uint8Array) { return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,""); }
function unb64(value: string) {
  const s=value.replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(s+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
}
async function sha256(value: string) { return new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value))); }
async function derive(password: string,salt: Uint8Array) {
  const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:310000},key,256));
}
function equal(a: Uint8Array,b: Uint8Array) {
  let d=a.length^b.length;
  for(let i=0;i<Math.max(a.length,b.length);i++) d|=(a[i]||0)^(b[i]||0);
  return d===0;
}
async function sign(payload: object,secret: string) {
  const data=b64(encoder.encode(JSON.stringify(payload)));
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode(data)));
  return data+"."+b64(sig);
}
async function verifyToken(token: string,secret: string) {
  try {
    const [data,signature]=token.split(".");
    if(!data||!signature) return null;
    const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("HMAC",key,unb64(signature),encoder.encode(data))) return null;
    return JSON.parse(new TextDecoder().decode(unb64(data)));
  } catch { return null; }
}
const base=()=>Deno.env.get("SUPABASE_URL")||"";
const service=()=>Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
async function db(path: string,init: RequestInit={}) {
  if(!base()||!service()) throw new Error("Supabase service configuration is missing.");
  const response=await fetch(base()+"/rest/v1/"+path,{...init,headers:{apikey:service(),Authorization:"Bearer "+service(),"Content-Type":"application/json",Prefer:"return=representation",...(init.headers||{})}});
  if(!response.ok) throw new Error("Access-control database request failed: "+response.status);
  return response.status===204?[]:await response.json();
}
async function control() {
  const rows=await db("lexique_ai_access_control?id=eq.1&select=*");
  return rows[0]||null;
}
async function admin(req: Request) {
  const expected=Deno.env.get("LEXIQUE_AI_ACCESS_TOKEN")||"";
  const supplied=req.headers.get("x-studio-admin-token")||req.headers.get("x-studio-access-token")||"";
  return !!expected&&equal(await sha256(supplied),await sha256(expected));
}
async function session(req: Request,row: any) {
  const secret=Deno.env.get("LEXIQUE_AI_SESSION_SECRET")||"";
  const payload=await verifyToken(req.headers.get("x-studio-session-token")||"",secret);
  return !!(secret.length>=32&&payload&&Number(payload.exp)>Date.now()/1000&&Number(payload.ver)===Number(row.token_version));
}
async function clientFingerprint(req: Request) {
  const address=(req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim();
  return b64(await sha256(address||"unknown"));
}
Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors(origin)});
  if(origin&&!allowedOrigins.has(origin)) return json({error:"Origin not allowed."},403,origin);
  if(req.method!=="POST") return json({error:"Method not allowed."},405,origin);
  const action=req.headers.get("x-studio-action")||"chat";
  try {
    if(action==="verify-password") {
      const payload=await req.json();
      const password=String(payload?.password||"").slice(0,256);
      if(password.length<8) return json({error:"通行密码至少需要 8 个字符。"},400,origin);
      const fingerprint=await clientFingerprint(req);
      const cutoff=new Date(Date.now()-15*60*1000).toISOString();
      const cleanupBefore=new Date(Date.now()-24*60*60*1000).toISOString();
      await db("lexique_ai_access_attempts?attempted_at=lt."+encodeURIComponent(cleanupBefore),{method:"DELETE",headers:{"Prefer":"return=minimal"}});
      const attempts=await db("lexique_ai_access_attempts?ip_hash=eq."+encodeURIComponent(fingerprint)+"&attempted_at=gte."+encodeURIComponent(cutoff)+"&select=id");
      if(attempts.length>=10) return json({error:"尝试次数过多，请 15 分钟后再试。"},429,origin);
      const row=await control();
      if(!row) return json({error:"管理员尚未设置外部通行密码。"},503,origin);
      const actual=await derive(password,unb64(row.password_salt));
      if(!equal(actual,unb64(row.password_hash))) {
        await db("lexique_ai_access_attempts",{method:"POST",body:JSON.stringify({ip_hash:fingerprint})});
        return json({error:"通行密码不正确。"},401,origin);
      }
      const secret=Deno.env.get("LEXIQUE_AI_SESSION_SECRET")||"";
      if(secret.length<32) return json({error:"Session secret is not configured correctly."},503,origin);
      const now=Math.floor(Date.now()/1000);
      const token=await sign({ver:Number(row.token_version),iat:now,exp:now+7*DAY},secret);
      return json({token,expires_in:7*DAY},200,origin);
    }
    if(action==="admin-status"||action==="set-password"||action==="tags"||action==="skill-source") {
      if(!await admin(req)) return json({error:"Unauthorized administrator."},401,origin);
      if(action==="admin-status") {
        const row=await control();
        return json({configured:!!row,updated_at:row?.updated_at||null},200,origin);
      }
      if(action==="set-password") {
        const body=await req.json();
        const password=String(body?.password||"");
        if(password.length<12||password.length>128) return json({error:"管理员设置的外部通行密码须为 12–128 个字符。"},400,origin);
        const salt=crypto.getRandomValues(new Uint8Array(16));
        const hash=await derive(password,salt);
        const old=await control();
        const record={id:1,password_salt:b64(salt),password_hash:b64(hash),token_version:Number(old?.token_version||0)+1,updated_at:new Date().toISOString()};
        await db("lexique_ai_access_control?on_conflict=id",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=representation"},body:JSON.stringify(record)});
        return json({success:true,updated_at:record.updated_at,token_version:record.token_version},200,origin);
      }
      if(action==="tags") return json({models:[{name:"qwen4-max"}]},200,origin);
      if(action==="skill-source") {
        const body=await req.json();
        const asset=String(body?.asset||"");
        if(!protectedAssetPaths.has(asset)) return json({error:"Skill asset not found."},404,origin);
        const objectPath=asset.split("/").map(encodeURIComponent).join("/");
        const response=await fetch(base()+"/storage/v1/object/lexique-ai-skills/"+objectPath,{headers:{apikey:service(),Authorization:"Bearer "+service()}});
        if(!response.ok) return json({error:"受保护的 Skill 资源尚未上传或暂时不可用。"},503,origin);
        const content=await response.text();
        return json({asset,content},200,origin);
      }
    }
    if(action!=="chat") return json({error:"Unsupported action."},400,origin);
    const row=await control();
    const isAdmin=await admin(req);
    if(!isAdmin&&(!row||!await session(req,row))) return json({error:"会话已过期或无效，请重新输入通行密码。"},401,origin);
    const payload=await req.json();
    const messages=Array.isArray(payload?.messages)?payload.messages:null;
    if(!messages||messages.length<1||messages.length>(isAdmin?20:19)) return json({error:"A conversation with 1–20 messages is required."},400,origin);
    const normalizedMessages=messages.map((m:any)=>({role:["system","user","assistant"].includes(m?.role)?m.role:"user",content:String(m?.content??"").slice(0,18000)}));
    const safeMessages=isAdmin?normalizedMessages:[{role:"system",content:externalSystemPrompt},...normalizedMessages.filter((m:any)=>m.role!=="system")];
    const apiKey=Deno.env.get("QIANWEN_API_KEY")||"";
    if(!apiKey) return json({error:"云端模型服务尚未配置。"},503,origin);
    const upstream=await fetch("https://maas.qianwenaiapi.com/compatible-mode/v1/chat/completions",{
      method:"POST",
      headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json"},
      body:JSON.stringify({model:"qwen4-max",messages:safeMessages,stream:false,temperature:Number.isFinite(payload?.options?.temperature)?payload.options.temperature:0.2,max_tokens:1400,...(payload?.format==="json"?{response_format:{type:"json_object"}}:{})})
    });
    const result=await upstream.json().catch(()=>({}));
    if(!upstream.ok) return json({error:result?.error?.message||"Qianwen API request failed.",provider_status:upstream.status},upstream.status,origin);
    const content=result?.choices?.[0]?.message?.content;
    if(typeof content!=="string"||!content) return json({error:"The model returned an empty response."},502,origin);
    return json({model:"qwen4-max",message:{role:"assistant",content},done:true,prompt_eval_count:result?.usage?.prompt_tokens??0,eval_count:result?.usage?.completion_tokens??0},200,origin);
  } catch(error) {
    console.error("LEXIQUE AI trial gateway error:",error);
    return json({error:"服务端处理失败，请稍后重试。"},500,origin);
  }
});
