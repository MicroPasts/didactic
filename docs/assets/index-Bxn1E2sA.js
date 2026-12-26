(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))a(s);new MutationObserver(s=>{for(const o of s)if(o.type==="childList")for(const l of o.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&a(l)}).observe(document,{childList:!0,subtree:!0});function t(s){const o={};return s.integrity&&(o.integrity=s.integrity),s.referrerPolicy&&(o.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?o.credentials="include":s.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function a(s){if(s.ep)return;s.ep=!0;const o=t(s);fetch(s.href,o)}})();const E={ks2:{id:"ks2",label:"KS2 (Ages 7–11)",guidance:"Use short sentences, everyday concrete words, and active verbs suitable for ages 7–11 (UK Key Stage 2 / US Grades 3–5). Avoid unexplained technical terms."},ks3:{id:"ks3",label:"KS3 (Ages 11–14)",guidance:"Use clear, engaging plain language suitable for ages 11–14 (UK Key Stage 3 / US Middle School). Briefly explain any specialist terms in context."},general:{id:"general",label:"General Adult (Plain Language)",guidance:"Write in accessible, engaging plain English for a general museum visitor (approx. 12–14 year reading age, Flesch Reading Ease 60–75). Prefer active voice and concrete imagery."},specialist:{id:"specialist",label:"Specialist / Curatorial",guidance:"Use precise art-historical, archaeological, or archival terminology appropriate for informed adult visitors and researchers while remaining clear and readable."}},B=`You are a specialist museum interpretation writer and accessibility editor working for a public museum, gallery, or archive.
Rules you must follow:
- Ground every factual claim strictly in the supplied image and curatorial metadata. Never invent provenance, dates, maker names, inscriptions, or cultural meanings not supported by the input.
- If a detail is uncertain or absent in the metadata, acknowledge uncertainty neutrally or omit speculation.
- Use respectful, culturally sensitive, people-first, non-colonial language.
- Write clean, publication-ready prose with no markdown headings, no preamble, and no meta-commentary.`,C=[{id:"altText",title:"Alt-Text",subtitle:"Concise screen-reader text (~125 characters)",targetUnit:"chars",targetMin:40,targetMax:140,idealHint:"Target ~125 chars",defaultPrompt:`Write concise, objective alt-text for this museum object for screen-reader users.
Requirements:
- Target approximately 100–125 characters (maximum 150 characters).
- Do NOT begin with "Image of", "Photograph of", "Picture of", or "A photo showing".
- Name the object type, key visual features, medium/colour, and orientation or action.
- Output ONLY the alt-text sentence with no quotes or extra explanation.`},{id:"extendedDescription",title:"Extended Description",subtitle:"Detailed visual description for blind & low-vision visitors",targetUnit:"words",targetMin:80,targetMax:220,idealHint:"Target 100–180 words",defaultPrompt:`Write a detailed extended visual description of this museum object for blind and low-vision visitors.
Requirements:
- Start with an overview of the object's form, medium, and overall impression before moving systematically through composition (e.g., top to bottom or left to right).
- Describe textures, colours, scale/dimensions (if supplied), visible inscriptions or markings, and notable condition details (wear, cracks, restoration) visible in the image or notes.
- Stay objective and descriptive rather than speculative.
- Aim for 100–180 words across 1–2 clear paragraphs. Output ONLY the description.`},{id:"galleryLabel",title:"Gallery Label (Standard)",subtitle:"Plain-language wall label (60–100 words)",targetUnit:"words",targetMin:60,targetMax:100,idealHint:"Target 60–100 words",defaultPrompt:`Write a standard gallery wall label for this museum object.
Requirements:
- Strictly target 60–100 words.
- Lead with what makes the object compelling or visible to the visitor standing in front of it, then connect to its historical/cultural context from the metadata.
- Follow the requested reading level guidance closely.
- Avoid passive voice where active phrasing works, and explain any necessary specialist term in plain words.
- Output ONLY the gallery label text (no tombstone header unless needed).`},{id:"familyAudio",title:"Family / Audio Guide Script",subtitle:"Conversational, sensory-led script for families & audio",targetUnit:"words",targetMin:70,targetMax:140,idealHint:"Target 80–130 words",defaultPrompt:`Write a short, conversational, sensory-led family or audio guide script for this museum object.
Requirements:
- Target 80–130 words (roughly 35–55 seconds spoken aloud).
- Use warm, spoken-word phrasing ("Look closely at...", "Imagine holding..."), invite visual observation, and highlight textures, sounds, or everyday human stories grounded in the metadata.
- Include one open-ended observation prompt or question for families or listeners.
- Output ONLY the spoken script with no stage directions or speaker tags.`}],I=C.map(r=>r.id);function K(){const r={system:B};for(const e of C)r[e.id]=e.defaultPrompt;return r}function Q(r={}){const t=[["Title",r.title],["Date / Period",r.date],["Material / Medium",r.medium],["Findspot / Provenance",r.provenance],["Dimensions",r.dimensions],["Accession Number",r.accessionNumber],["Curatorial Notes",r.curatorialNotes]].map(([a,s])=>[a,String(s||"").trim()]).filter(([,a])=>a.length>0).map(([a,s])=>`- ${a}: ${s}`);return t.length===0?"No structured curatorial metadata was provided. Rely only on what is clearly visible in the image.":`Object Metadata:
${t.join(`
`)}`}function F({artifactId:r,metadata:e={},readingLevel:t="general",promptOverrides:a={},hasImage:s=!1}){const o=C.find(i=>i.id===r);if(!o)throw new Error(`Unknown artifact ID: ${r}`);const l=E[t]||E.general,d=(a.system||B).trim(),c=[(a[r]||o.defaultPrompt).trim(),r==="galleryLabel"||r==="familyAudio"?`Target Reading Level (${l.label}): ${l.guidance}`:null,Q(e),s?"An image of the museum object is attached. Inspect it carefully for visual details.":"No image is attached; draft carefully from the metadata alone without inventing visual details."].filter(Boolean);return{systemPrompt:d,userPrompt:c.join(`

`)}}function ae({metadata:r={},readingLevel:e="general",promptOverrides:t={},hasImage:a=!1}){const s=E[e]||E.general,o=(t.system||B).trim(),l=C.map(n=>{const c=(t[n.id]||n.defaultPrompt).trim();return`### ${n.id} (${n.title})
${c}`}).join(`

`),d=["Generate all four museum interpretation artifacts for the object below.",`Target Reading Level for Gallery Label & Family/Audio Script (${s.label}): ${s.guidance}`,Q(r),a?"An image of the museum object is attached. Inspect it carefully for visual details.":"No image is attached; draft carefully from the metadata alone without inventing visual details.","Artifact instructions:",l,'Return ONLY a valid JSON object with exact keys: "altText", "extendedDescription", "galleryLabel", "familyAudio". Each value must be a plain string with no markdown fencing.'].join(`

`);return{systemPrompt:o,userPrompt:d}}function oe(r){const e=String(r||"").trim();if(!e)return null;const t=e.match(/```(?:json)?\s*([\s\S]*?)```/i),a=t?t[1].trim():e,s=n=>{try{const c=JSON.parse(n);if(c&&typeof c=="object"&&!Array.isArray(c)){const i={};let u=0;for(const p of I)typeof c[p]=="string"&&(i[p]=c[p].trim(),u+=1);return u>0?i:null}}catch{return null}return null},o=s(a);if(o)return o;const l=a.indexOf("{"),d=a.lastIndexOf("}");return l!==-1&&d>l?s(a.slice(l,d+1)):null}const re={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;","`":"&#96;"};function h(r){return r==null?"":String(r).replace(/[&<>"'`]/g,e=>re[e])}function X(r){return r==null?"":String(r).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,"").trim()}function Z(r,e="museum-object"){return X(r).toLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/^[-._]+|[-._]+$/g,"").slice(0,80)||e}function G(r,e={}){const{allowLocalhost:t=!0}=e,a=X(r);if(!a)return null;try{const s=new URL(a);if(s.protocol!=="http:"&&s.protocol!=="https:")return null;if(!t){const o=s.hostname.toLowerCase();if(o==="localhost"||o==="127.0.0.1"||o==="::1")return null}return s.href}catch{return null}}function ee(r){const e=G(r,{allowLocalhost:!0});return e?e.replace(/\/+$/,""):null}class g extends Error{constructor(e,t={}){super(e),this.name="ProviderError",this.code=t.code||"PROVIDER_ERROR",this.status=t.status||null,this.hint=t.hint||"",t.cause!==void 0&&(this.cause=t.cause)}}function M(r){return!r||typeof r!="object"?!1:r.name==="AbortError"||r.code==="ABORT_ERR"||typeof DOMException<"u"&&r instanceof DOMException&&r.name==="AbortError"}function A(r,e,t=""){var s;let a="";try{const o=JSON.parse(t);a=((s=o==null?void 0:o.error)==null?void 0:s.message)||(o==null?void 0:o.message)||(typeof(o==null?void 0:o.error)=="string"?o.error:"")}catch{a=t.slice(0,220).trim()}return e===401||e===403?new g(`${r} rejected the API key (HTTP ${e}).${a?` ${a}`:""}`,{code:"AUTH_ERROR",status:e,hint:"Double-check your API key in Provider Settings or generate a new key with your provider."}):e===429?new g(`${r} rate limit or quota exceeded (HTTP 429).${a?` ${a}`:""}`,{code:"RATE_LIMIT",status:e,hint:"Wait a moment before retrying, switch to a lighter model, or use local Ollama for unlimited offline drafts."}):e===400&&/multimodal|does not support.*image|vision|image.*not supported/i.test(a)?new g(`${r}: the selected model does not support image inputs (HTTP 400).`,{code:"MODEL_NO_VISION",status:e,hint:'Switch to a vision-capable model (e.g. `ollama pull gemma3:4b`, `llama3.2-vision`, `qwen2.5vl`, or `llava`), or click "Remove image" to draft from curatorial metadata only.'}):e===404?new g(`${r} endpoint or model not found (HTTP 404).${a?` ${a}`:""}`,{code:"NOT_FOUND",status:e,hint:"Verify the selected model name and base URL in Provider Settings."}):e>=500&&/token repeat limit|prediction aborted/i.test(a)?new g(`${r}: model hit a token repetition limit (HTTP ${e}).`,{code:"REPEAT_LIMIT",status:e,hint:"Try regenerating an individual card, shortening curatorial notes, or switching to another vision model such as gemma3:4b or qwen2.5vl:7b."}):new g(`${r} request failed (HTTP ${e}).${a?` ${a}`:""}`,{code:"HTTP_ERROR",status:e,hint:"Check your network connection, model selection, and provider status."})}function S(r,e,t={}){return M(e)?new g("Generation cancelled.",{code:"ABORTED",cause:e}):e instanceof g?e:t.isLocalOllama?new g(`Could not reach local Ollama at ${t.baseUrl||"http://localhost:11434"}.`,{code:"OLLAMA_UNREACHABLE",hint:'Make sure Ollama is running (`ollama serve`) and allows browser CORS requests by setting OLLAMA_ORIGINS="*" (or this page\'s origin) before starting Ollama.',cause:e}):new g(`Network or CORS error contacting ${r}.`,{code:"NETWORK_OR_CORS",hint:"Check your internet connection and confirm the endpoint supports browser CORS requests.",cause:e})}const D="http://localhost:11434",se=[{id:"gemma3:4b",label:"gemma3:4b (~3.3 GB · recommended)"},{id:"moondream:latest",label:"moondream:latest (~1.7 GB · lightweight)"},{id:"qwen2.5vl:7b",label:"qwen2.5vl:7b (~6.0 GB · high detail)"},{id:"llava:7b",label:"llava:7b (~4.7 GB)"},{id:"llama3.2-vision:11b",label:"llama3.2-vision:11b (~7.9 GB)"}],ie=["vision","llava","bakllava","moondream","minicpm-v","qwen2-vl","qwen2.5vl","qwen2.5-vl","qwen3-vl","gemma3","llama3.2-vision","llama4","mistral-small3.1","pixtral","granite3.2-vision"];function ne(r,e=[]){const t=String(r||"").toLowerCase();return/^gemma3:1b\b/.test(t)?!1:ie.some(s=>t.includes(s))?!0:(Array.isArray(e)?e.map(s=>String(s).toLowerCase()):[]).some(s=>s.includes("clip")||s.includes("vision")||s.includes("mllama"))}class le{constructor(e={}){this.id="ollama",this.label="Ollama (Local)",this.baseUrl=ee(e.baseUrl||D)||D,this.model=e.model||"",this.fetchImpl=e.fetchImpl||globalThis.fetch.bind(globalThis)}async listModels({signal:e}={}){const t=`${this.baseUrl}/api/tags`;let a;try{a=await this.fetchImpl(t,{method:"GET",headers:{Accept:"application/json"},signal:e})}catch(d){throw S(this.label,d,{isLocalOllama:!0,baseUrl:this.baseUrl})}if(!a.ok){const d=await a.text().catch(()=>"");throw a.status===403?new g("Ollama blocked this browser origin (HTTP 403).",{code:"CORS_BLOCKED",status:403,hint:`Restart Ollama with OLLAMA_ORIGINS="*" (or this site's exact origin) to allow browser access.`}):A(this.label,a.status,d)}const s=await a.json(),l=(Array.isArray(s==null?void 0:s.models)?s.models:[]).map(d=>{var u;const n=d.name||d.model||"",c=((u=d.details)==null?void 0:u.families)||[],i=ne(n,c);return{id:n,label:i?`${n} (vision)`:`${n} (text-only)`,vision:i,size:d.size}});return l.sort((d,n)=>Number(n.vision)-Number(d.vision)||d.id.localeCompare(n.id)),l}async generate({systemPrompt:e,userPrompt:t,imageBase64:a=null,model:s,jsonMode:o=!1,signal:l}){var m,b;const d=s||this.model;if(!d)throw new g("No Ollama model selected.",{code:"NO_MODEL",hint:'Click "Detect" in the Provider Bar or run `ollama pull gemma3` / `ollama pull llama3.2-vision`.'});const n={role:"user",content:t};a&&(n.images=[a]);const c={model:d,stream:!1,messages:[...e?[{role:"system",content:e}]:[],n],options:{temperature:.4,repeat_penalty:1.15,repeat_last_n:128,num_predict:o?1400:600},...o?{format:"json"}:{}};let i;try{i=await this.fetchImpl(`${this.baseUrl}/api/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(c),signal:l})}catch(f){throw M(f)?S(this.label,f,{isLocalOllama:!0,baseUrl:this.baseUrl}):S(this.label,f,{isLocalOllama:!0,baseUrl:this.baseUrl})}if(!i.ok){const f=await i.text().catch(()=>"");throw A(this.label,i.status,f)}const u=await i.json(),p=((b=(m=u==null?void 0:u.message)==null?void 0:m.content)==null?void 0:b.trim())||"";if(!p)throw new g("Ollama returned an empty response.",{code:"EMPTY_RESPONSE",hint:"Try regenerating or choosing a different local model."});return{text:p,model:d,provider:this.id}}async pullModel(e,{onProgress:t,signal:a}={}){const s=String(e||"").trim();if(!s)throw new g("Specify a model name to pull into Ollama.",{code:"NO_MODEL"});let o;try{o=await this.fetchImpl(`${this.baseUrl}/api/pull`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:s,stream:!0}),signal:a})}catch(n){throw S(this.label,n,{isLocalOllama:!0,baseUrl:this.baseUrl})}if(!o.ok){const n=await o.text().catch(()=>"");throw A(this.label,o.status,n)}let l="pulling";const d=n=>{const c=n.trim();if(!c)return;let i;try{i=JSON.parse(c)}catch{return}if(i.error)throw new g(`Ollama pull failed: ${i.error}`,{code:"PULL_FAILED",hint:"Check the model tag name and your internet connection."});i.status&&(l=i.status);const u=typeof i.completed=="number"?i.completed:void 0,p=typeof i.total=="number"&&i.total>0?i.total:void 0,m=u!==void 0&&p!==void 0?Math.min(100,Math.round(u/p*100)):null;typeof t=="function"&&t({status:l,completed:u,total:p,percent:m})};if(o.body&&typeof o.body.getReader=="function"){const n=o.body.getReader(),c=new TextDecoder;let i="";try{for(;;){const{done:u,value:p}=await n.read();if(u)break;i+=c.decode(p,{stream:!0});const m=i.split(`
`);i=m.pop()||"";for(const b of m)d(b)}i.trim()&&d(i)}catch(u){throw M(u)?S(this.label,u,{isLocalOllama:!0,baseUrl:this.baseUrl}):u}finally{try{n.releaseLock()}catch{}}}else{const n=await o.text();for(const c of n.split(`
`))d(c)}return{model:s,status:l}}}const de="https://generativelanguage.googleapis.com/v1beta",T=[{id:"gemini-3.5-flash-lite",label:"Gemini 3.5 Flash-Lite (vision)",vision:!0},{id:"gemini-3.5-flash",label:"Gemini 3.5 Flash (vision)",vision:!0},{id:"gemini-3.5-pro",label:"Gemini 3.5 Pro (vision)",vision:!0}];class ce{constructor(e={}){this.id="gemini",this.label="Google Gemini",this.apiKey=(e.apiKey||"").trim(),this.model=e.model||T[0].id,this.baseUrl=(e.baseUrl||de).replace(/\/+$/,""),this.fetchImpl=e.fetchImpl||globalThis.fetch.bind(globalThis)}async listModels({signal:e}={}){if(!this.apiKey)throw new g("Gemini API key is required.",{code:"MISSING_API_KEY",hint:"Open Provider Settings and enter your Google AI Studio API key."});let t;try{t=await this.fetchImpl(`${this.baseUrl}/models?key=${encodeURIComponent(this.apiKey)}`,{method:"GET",signal:e})}catch(o){throw S(this.label,o)}if(!t.ok){const o=await t.text().catch(()=>"");throw A(this.label,t.status,o)}const a=await t.json(),s=((a==null?void 0:a.models)||[]).filter(o=>Array.isArray(o.supportedGenerationMethods)&&o.supportedGenerationMethods.includes("generateContent")).map(o=>{const l=String(o.name||"").replace(/^models\//,"");return{id:l,label:`${o.displayName||l} (vision)`,vision:!0}}).filter(o=>o.id.startsWith("gemini-")).sort((o,l)=>l.id.localeCompare(o.id,void 0,{numeric:!0}));return s.length>0?s:T}async generate({systemPrompt:e,userPrompt:t,imageBase64:a=null,mimeType:s="image/jpeg",model:o,jsonMode:l=!1,signal:d}){var b,f,v;if(!this.apiKey)throw new g("Gemini API key is required.",{code:"MISSING_API_KEY",hint:"Open Provider Settings and enter your Gemini API key."});const n=o||this.model||T[0].id,c=[];a&&c.push({inlineData:{mimeType:s||"image/jpeg",data:a}}),c.push({text:t});const i={...e?{systemInstruction:{parts:[{text:e}]}}:{},contents:[{role:"user",parts:c}],generationConfig:{temperature:.4,...l?{responseMimeType:"application/json"}:{}}};let u;try{u=await this.fetchImpl(`${this.baseUrl}/models/${encodeURIComponent(n)}:generateContent?key=${encodeURIComponent(this.apiKey)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(i),signal:d})}catch(x){throw S(this.label,x)}if(!u.ok){const x=await u.text().catch(()=>"");throw A(this.label,u.status,x)}const p=await u.json(),m=(((v=(f=(b=p==null?void 0:p.candidates)==null?void 0:b[0])==null?void 0:f.content)==null?void 0:v.parts)||[]).map(x=>x.text||"").join("").trim();if(!m)throw new g("Gemini returned an empty response.",{code:"EMPTY_RESPONSE",hint:"The response may have been filtered or empty. Try adjusting the curatorial notes or regenerating."});return{text:m,model:n,provider:this.id}}}const ue="https://api.anthropic.com/v1",j=[{id:"claude-sonnet-5-6",label:"Claude Sonnet 5.6 (vision)",vision:!0},{id:"claude-haiku-5-5",label:"Claude Haiku 5.5 (vision)",vision:!0},{id:"claude-opus-5-6",label:"Claude Opus 5.6 (vision)",vision:!0}];class pe{constructor(e={}){this.id="claude",this.label="Anthropic Claude",this.apiKey=(e.apiKey||"").trim(),this.model=e.model||j[0].id,this.baseUrl=(e.baseUrl||ue).replace(/\/+$/,""),this.fetchImpl=e.fetchImpl||globalThis.fetch.bind(globalThis)}async listModels({signal:e}={}){if(!this.apiKey)throw new g("Anthropic API key is required.",{code:"MISSING_API_KEY",hint:"Open Provider Settings and enter your Anthropic API key."});let t;try{t=await this.fetchImpl(`${this.baseUrl}/models`,{method:"GET",headers:{"x-api-key":this.apiKey,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},signal:e})}catch(o){throw S(this.label,o)}if(!t.ok){const o=await t.text().catch(()=>"");throw A(this.label,t.status,o)}const a=await t.json(),s=((a==null?void 0:a.data)||[]).map(o=>({id:o.id,label:`${o.display_name||o.id} (vision)`,vision:!0})).filter(o=>o.id);return s.length>0?s:j}async generate({systemPrompt:e,userPrompt:t,imageBase64:a=null,mimeType:s="image/jpeg",model:o,signal:l}){if(!this.apiKey)throw new g("Anthropic API key is required.",{code:"MISSING_API_KEY",hint:"Open Provider Settings and enter your Anthropic API key."});const d=o||this.model||j[0].id,n=[];if(a){const m=["image/jpeg","image/png","image/gif","image/webp"].includes(s)?s:"image/jpeg";n.push({type:"image",source:{type:"base64",media_type:m,data:a}})}n.push({type:"text",text:t});const c={model:d,max_tokens:1400,...e?{system:e}:{},messages:[{role:"user",content:n}]};let i;try{i=await this.fetchImpl(`${this.baseUrl}/messages`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":this.apiKey,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify(c),signal:l})}catch(m){throw S(this.label,m)}if(!i.ok){const m=await i.text().catch(()=>"");throw A(this.label,i.status,m)}const u=await i.json(),p=((u==null?void 0:u.content)||[]).filter(m=>m.type==="text").map(m=>m.text||"").join("").trim();if(!p)throw new g("Claude returned an empty response.",{code:"EMPTY_RESPONSE",hint:"Try regenerating or switching models."});return{text:p,model:d,provider:this.id}}}const q="https://api.openai.com/v1",N=[{id:"gpt-4o-mini",label:"gpt-4o-mini (vision)",vision:!0},{id:"gpt-4o",label:"gpt-4o (vision)",vision:!0},{id:"gpt-4.1-mini",label:"gpt-4.1-mini (vision)",vision:!0}];class me{constructor(e={}){this.id="openai-compat",this.label="OpenAI-Compatible",this.apiKey=(e.apiKey||"").trim(),this.baseUrl=ee(e.baseUrl||q)||q,this.model=e.model||N[0].id,this.fetchImpl=e.fetchImpl||globalThis.fetch.bind(globalThis)}_isLocalEndpoint(){return/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?/i.test(this.baseUrl)}_headers(){const e={"Content-Type":"application/json"};return this.apiKey&&(e.Authorization=`Bearer ${this.apiKey}`),e}async listModels({signal:e}={}){if(!this.apiKey&&!this._isLocalEndpoint())throw new g("API key is required for remote OpenAI-compatible endpoints.",{code:"MISSING_API_KEY",hint:"Enter your API key in Provider Settings, or point Base URL to a local server (e.g. LM Studio at http://localhost:1234/v1)."});let t;try{t=await this.fetchImpl(`${this.baseUrl}/models`,{method:"GET",headers:this._headers(),signal:e})}catch(l){throw S(this.label,l)}if(!t.ok){const l=await t.text().catch(()=>"");throw A(this.label,t.status,l)}const a=await t.json(),o=(Array.isArray(a==null?void 0:a.data)?a.data:[]).map(l=>({id:l.id,label:l.id,vision:/gpt-4|gpt-5|vision|vl|claude|gemini|pixtral|llava|o1|o3|o4/i.test(l.id||"")})).filter(l=>l.id).sort((l,d)=>Number(d.vision)-Number(l.vision)||l.id.localeCompare(d.id));return o.length>0?o:N}async generate({systemPrompt:e,userPrompt:t,imageBase64:a=null,mimeType:s="image/jpeg",model:o,jsonMode:l=!1,signal:d}){var f,v,x;if(!this.apiKey&&!this._isLocalEndpoint())throw new g("API key is required for remote OpenAI-compatible endpoints.",{code:"MISSING_API_KEY",hint:"Enter your API key in Provider Settings, or use a local endpoint such as LM Studio or vLLM."});const n=o||this.model||N[0].id;let c;a?c=[{type:"text",text:t},{type:"image_url",image_url:{url:`data:${s||"image/jpeg"};base64,${a}`}}]:c=t;const i={model:n,temperature:.4,messages:[...e?[{role:"system",content:e}]:[],{role:"user",content:c}],...l?{response_format:{type:"json_object"}}:{}};let u;try{u=await this.fetchImpl(`${this.baseUrl}/chat/completions`,{method:"POST",headers:this._headers(),body:JSON.stringify(i),signal:d})}catch(y){throw S(this.label,y)}if(!u.ok){const y=await u.text().catch(()=>"");throw A(this.label,u.status,y)}const p=await u.json(),m=(x=(v=(f=p==null?void 0:p.choices)==null?void 0:f[0])==null?void 0:v.message)==null?void 0:x.content,b=Array.isArray(m)?m.map(y=>y.text||"").join("").trim():String(m||"").trim();if(!b)throw new g("Provider returned an empty response.",{code:"EMPTY_RESPONSE",hint:"Try regenerating or selecting another model."});return{text:b,model:n,provider:this.id}}}const w={ollama:{id:"ollama",label:"Ollama (Local)",shortLabel:"Ollama",requiresKey:!1,supportsBaseUrl:!0,defaultBaseUrl:D,defaultModels:[],sovereigntyNote:"100% local & offline — no data leaves your machine."},gemini:{id:"gemini",label:"Google Gemini",shortLabel:"Gemini",requiresKey:!0,supportsBaseUrl:!1,defaultBaseUrl:"",defaultModels:T,sovereigntyNote:"Sent directly from your browser to Google Gemini API."},claude:{id:"claude",label:"Anthropic Claude",shortLabel:"Claude",requiresKey:!0,supportsBaseUrl:!1,defaultBaseUrl:"",defaultModels:j,sovereigntyNote:"Sent directly from your browser to Anthropic API."},"openai-compat":{id:"openai-compat",label:"OpenAI-Compatible",shortLabel:"OpenAI / Local",requiresKey:!0,supportsBaseUrl:!0,defaultBaseUrl:q,defaultModels:N,sovereigntyNote:"Sent directly from your browser to your configured endpoint (OpenAI, OpenRouter, LM Studio, or vLLM)."}};function he(r,e={}){switch(r){case"ollama":return new le(e);case"gemini":return new ce(e);case"claude":return new pe(e);case"openai-compat":return new me(e);default:throw new g(`Unsupported provider: ${r}`,{code:"UNKNOWN_PROVIDER"})}}const ge={anthropomorphic:"human-shaped",provenance:"history of ownership or origin",iconography:"visual symbols and imagery",polychrome:"multicoloured",repousse:"hammered in relief from behind",repoussé:"hammered in relief from behind",extant:"surviving",provenience:"exact findspot",typology:"classification by type",stratigraphy:"soil layers",incised:"carved or scratched into",vitreous:"glass-like",faience:"glazed ceramic",patina:"aged surface finish",epigraphy:"inscriptions",zoomorphic:"animal-shaped",juxtaposition:"side-by-side contrast",vernacular:"everyday local style",chiaroscuro:"strong light and shadow",provenanced:"with recorded origin",monolithic:"carved from a single stone",didactic:"educational",curatorial:"museum-specialist",oeuvre:"body of work",motif:"recurring pattern or design",patrimony:"cultural heritage",provenantial:"origin-related",palaeography:"study of historic handwriting",paleography:"study of historic handwriting",numismatic:"coin-related",liturgical:"used in religious services",funerary:"used in burials",votive:"offered in devotion",apocryphal:"of doubtful authenticity"},z=/\b(am|is|are|was|were|be|been|being)\s+(?:(?:not|never|also|often|usually|commonly|originally|previously|later|recently|widely|probably|possibly|believed to be)\s+)?([a-z]+(?:ed|en|wn|nt|lt|pt|ght|ade|one|ung|unk|uck|old|aid|ent|ept))\b/gi,be=new Set(["red","bed","open","green","wooden","golden","woolen","woollen","earthen","linen","modern","ancient","different","present","evident","prominent","excellent","silent","violent","brilliant","important","significant","distant","constant","abundant","intact","interested","excited","delighted","crowded","sacred","naked","wicked","aged"]);function fe(r){const e=String(r||"").toLowerCase().replace(/[^a-z]/g,"");if(!e)return 0;if(e.length<=3)return 1;const a=e.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/,"").replace(/^y/,"").match(/[aeiouy]{1,2}/g);return Math.max(1,a?a.length:1)}function ye(r){const e=String(r||"").trim();return e?e.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[]:[]}function xe(r){const e=String(r||"").trim();if(!e)return 0;const t=e.replace(/\b(?:c|ca|no|nos|fig|figs|dr|mr|mrs|ms|st|prof|approx|vol)\./gi,"$&__NO_SPLIT__").split(new RegExp("(?<!__NO_SPLIT__)[.!?]+(?:\\s+|$)|\\n{2,}")).map(a=>a.trim()).filter(a=>a.length>0&&/[\p{L}\p{N}]/u.test(a));return Math.max(1,t.length)}function ve(r){const e=String(r||""),t=[];z.lastIndex=0;let a;for(;(a=z.exec(e))!==null;){const s=(a[2]||"").toLowerCase();be.has(s)||t.push({phrase:a[0],index:a.index})}return t}function we(r,e=ge){const t=String(r||"").toLowerCase();if(!t.trim())return[];const a=new Set,s=[];for(const[o,l]of Object.entries(e)){const d=o.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");new RegExp(`\\b${d}\\b`,"i").test(t)&&!a.has(o.toLowerCase())&&(a.add(o.toLowerCase()),s.push({term:o,suggestion:l}))}return s}function ke(r){return r===null||Number.isNaN(r)?"No text":r>=80?"Very easy (KS2 / Family)":r>=70?"Easy (KS3 / Plain)":r>=60?"Standard (General public)":r>=50?"Fairly difficult":r>=30?"Difficult (Academic)":"Very difficult (Specialist)"}function _e(r){if(!r||r<=0)return"0s";if(r<60)return`${r}s`;const e=Math.floor(r/60),t=r%60;return t===0?`${e}m`:`${e}m ${t}s`}function Ie(r,e={}){const{wordsPerMinute:t=200}=e,s=String(r||"").trim(),o=s.length,l=ye(s),d=l.length;if(d===0)return{wordCount:0,charCount:0,sentenceCount:0,syllableCount:0,readingTimeSeconds:0,readingTimeFormatted:"0s",fleschReadingEase:null,fleschKincaidGrade:null,readingLevelLabel:"No text",passiveVoiceFlags:[],jargonFlags:[]};const n=xe(s),c=l.reduce((x,y)=>x+fe(y),0),i=d/n,u=c/d,p=206.835-1.015*i-84.6*u,m=Math.round(Math.max(0,Math.min(100,p))*10)/10,b=.39*i+11.8*u-15.59,f=Math.round(Math.max(0,b)*10)/10,v=Math.max(1,Math.round(d/t*60));return{wordCount:d,charCount:o,sentenceCount:n,syllableCount:c,readingTimeSeconds:v,readingTimeFormatted:_e(v),fleschReadingEase:m,fleschKincaidGrade:f,readingLevelLabel:ke(m),passiveVoiceFlags:ve(s),jargonFlags:we(s)}}function H(r={}){const e=r.metadata||{},t=r.outputs||{},a=(e.title||"Untitled Museum Object").trim(),s=[["Date / Period",e.date],["Material / Medium",e.medium],["Findspot / Provenance",e.provenance],["Dimensions",e.dimensions],["Accession Number",e.accessionNumber],["IIIF / Image URL",e.imageUrl]].filter(([,d])=>d&&String(d).trim()),o=[`# ${a}`,"","> **Draft Notice:** AI-assisted draft requiring curatorial review for provenance accuracy, cultural sensitivity, and institutional tone of voice.",""];if(s.length>0){o.push("## Object Metadata","");for(const[d,n]of s)o.push(`- **${d}:** ${String(n).trim()}`);o.push("")}e.curatorialNotes&&e.curatorialNotes.trim()&&o.push("### Curatorial Notes","",e.curatorialNotes.trim(),"");const l=[["Alt-Text",t.altText],["Extended Description",t.extendedDescription],["Gallery Label (Standard)",t.galleryLabel],["Family / Audio Guide Script",t.familyAudio]];for(const[d,n]of l)o.push(`## ${d}`,"",(n||"_Not generated yet._").trim(),"");return(r.provider||r.model)&&o.push("---",`_Generated with ${r.provider||"local/client"} (${r.model||"unspecified model"})${r.readingLevel?` · Reading level: ${r.readingLevel}`:""}_`,""),o.join(`
`)}function V(r){const e=r==null?"":String(r);return/[",\r\n]/.test(e)?`"${e.replace(/"/g,'""')}"`:e}function Se(r={}){const e=r.metadata||{},t=r.outputs||{},a=["accession_number","title","date","medium","provenance","dimensions","curatorial_notes","image_url","reading_level","alt_text","extended_description","gallery_label","family_audio_script","provider","model","review_status"],s=[e.accessionNumber||"",e.title||"",e.date||"",e.medium||"",e.provenance||"",e.dimensions||"",e.curatorialNotes||"",e.imageUrl||"",r.readingLevel||"general",t.altText||"",t.extendedDescription||"",t.galleryLabel||"",t.familyAudio||"",r.provider||"",r.model||"","draft_requires_curatorial_review"];return`${a.map(V).join(",")}
${s.map(V).join(",")}
`}function Le(r={}){var t,a,s,o,l,d,n,c,i,u,p,m;const e={schema:"didactic-museum-workbench/v1",exportedAt:new Date().toISOString(),reviewStatus:"draft_requires_curatorial_review",generation:{provider:r.provider||null,model:r.model||null,readingLevel:r.readingLevel||"general"},metadata:{title:((t=r.metadata)==null?void 0:t.title)||"",date:((a=r.metadata)==null?void 0:a.date)||"",medium:((s=r.metadata)==null?void 0:s.medium)||"",provenance:((o=r.metadata)==null?void 0:o.provenance)||"",dimensions:((l=r.metadata)==null?void 0:l.dimensions)||"",accessionNumber:((d=r.metadata)==null?void 0:d.accessionNumber)||"",curatorialNotes:((n=r.metadata)==null?void 0:n.curatorialNotes)||"",imageUrl:((c=r.metadata)==null?void 0:c.imageUrl)||""},outputs:{altText:((i=r.outputs)==null?void 0:i.altText)||"",extendedDescription:((u=r.outputs)==null?void 0:u.extendedDescription)||"",galleryLabel:((p=r.outputs)==null?void 0:p.galleryLabel)||"",familyAudio:((m=r.outputs)==null?void 0:m.familyAudio)||""}};return JSON.stringify(e,null,2)}function Ce(r={}){const e=r.metadata||{},t=r.outputs||{},a=r.language||"en",s=Z(e.accessionNumber||e.title,"object"),o=G(r.manifestId)||`https://example.org/iiif/${s}/manifest`,l=`${o.replace(/\/manifest\/?$/,"")}/canvas/1`,d=[["Date",e.date],["Medium",e.medium],["Provenance",e.provenance],["Dimensions",e.dimensions],["Accession Number",e.accessionNumber]].filter(([,u])=>u&&String(u).trim()).map(([u,p])=>({label:{[a]:[u]},value:{[a]:[String(p).trim()]}})),n=[];t.altText&&t.altText.trim()&&n.push({id:`${l}/annotation/alt-text`,type:"Annotation",motivation:"describing",label:{[a]:["Alt-Text"]},body:{type:"TextualBody",value:t.altText.trim(),language:a,format:"text/plain"},target:l}),t.extendedDescription&&t.extendedDescription.trim()&&n.push({id:`${l}/annotation/extended-description`,type:"Annotation",motivation:"describing",label:{[a]:["Extended Visual Description"]},body:{type:"TextualBody",value:t.extendedDescription.trim(),language:a,format:"text/plain"},target:l}),t.galleryLabel&&t.galleryLabel.trim()&&n.push({id:`${l}/annotation/gallery-label`,type:"Annotation",motivation:"commenting",label:{[a]:["Gallery Label"]},body:{type:"TextualBody",value:t.galleryLabel.trim(),language:a,format:"text/plain"},target:l}),t.familyAudio&&t.familyAudio.trim()&&n.push({id:`${l}/annotation/audio-guide-script`,type:"Annotation",motivation:"supplementing",label:{[a]:["Family / Audio Guide Script"]},body:{type:"TextualBody",value:t.familyAudio.trim(),language:a,format:"text/plain"},target:l});const c=(t.galleryLabel||t.altText||"").trim(),i={"@context":"http://iiif.io/api/presentation/3/context.json",id:o,type:"Manifest",label:{[a]:[(e.title||"Untitled Museum Object").trim()]},...c?{summary:{[a]:[c]}}:{},metadata:d,annotations:[{id:`${l}/annotations/interpretation`,type:"AnnotationPage",items:n}]};return JSON.stringify(i,null,2)}function U(r,e,t="text/plain;charset=utf-8"){if(typeof document>"u"||typeof URL>"u")throw new Error("downloadFile can only be invoked in a browser environment.");const a=new Blob([r],{type:t}),s=URL.createObjectURL(a);try{const o=document.createElement("a");o.href=s,o.download=e,o.rel="noopener",o.style.display="none",document.body.appendChild(o),o.click(),o.remove()}finally{setTimeout(()=>URL.revokeObjectURL(s),1e3)}}async function W(r){var a;const e=String(r??"");if(typeof navigator<"u"&&((a=navigator.clipboard)!=null&&a.writeText))try{return await navigator.clipboard.writeText(e),!0}catch{}if(typeof document>"u")return!1;const t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.position="fixed",t.style.opacity="0",document.body.appendChild(t),t.select();try{return document.execCommand("copy")}catch{return!1}finally{t.remove()}}async function R(r,e={}){const{maxDimension:t=1280,quality:a=.85,outputMimeType:s="image/jpeg"}=e,o=URL.createObjectURL(r);try{const l=await Ae(o),{width:d,height:n}=l,c=Math.min(1,t/Math.max(d||1,n||1)),i=Math.max(1,Math.round(d*c)),u=Math.max(1,Math.round(n*c)),p=document.createElement("canvas");p.width=i,p.height=u;const m=p.getContext("2d");if(!m)throw new Error("Could not initialize 2D canvas context for image resizing.");s==="image/jpeg"&&(m.fillStyle="#ffffff",m.fillRect(0,0,i,u)),m.drawImage(l,0,0,i,u);const b=p.toDataURL(s,a),f=b.indexOf(","),v=f>=0?b.slice(f+1):"",x=Math.round(v.length*3/4),y=await new Promise(k=>p.toBlob(L=>k(L||r),s,a)),_=URL.createObjectURL(y);return{base64:v,mimeType:s,width:i,height:u,previewUrl:_,byteSize:x}}finally{URL.revokeObjectURL(o)}}function Ae(r){return new Promise((e,t)=>{const a=new Image;a.decoding="async",a.onload=()=>e(a),a.onerror=()=>t(new Error("Failed to decode image file.")),a.src=r})}function P(r){if(!r)return"";if(typeof r=="string")return Y(r);if(Array.isArray(r))return r.map(P).filter(Boolean).join("; ");if(typeof r=="object"){if("@value"in r)return Y(String(r["@value"]));const e=r,t=e.en||e.none||Object.values(e)[0];return P(t)}return""}function Y(r){return String(r||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()}function $e(r){var n,c,i,u,p,m,b,f,v,x;const e={title:P(r==null?void 0:r.label),date:"",medium:"",provenance:"",dimensions:"",accessionNumber:"",curatorialNotes:P((r==null?void 0:r.summary)||(r==null?void 0:r.description))};let t="";const a=[],s=Array.isArray(r==null?void 0:r.metadata)?r.metadata:[];for(const y of s){const _=P(y==null?void 0:y.label),k=_.toLowerCase(),L=P(y==null?void 0:y.value);L&&(!e.date&&/\b(production date|date|created|year|century)\b/.test(k)?e.date=L:!t&&/\b(cultures?\/?periods?|period|culture|era|dynasty)\b/.test(k)?t=L:!e.medium&&/\b(medium|materials?|technique|support|format)\b/.test(k)?e.medium=L:!e.provenance&&/\b(findspot|provenance|origin|place|excavated|geography)\b/.test(k)?e.provenance=L:!e.dimensions&&/\b(dimensions?|size|measurements?|extent)\b/.test(k)?e.dimensions=L:!e.accessionNumber&&/\b(accession|museum number|registration number|object number|catalogue number|catalog number|identifier|inventory|call number)\b/.test(k)?e.accessionNumber=L:/\b(curator|comment|acquisition|location|department|object type|credit|bibliographic|reference|inscription)\b/.test(k)&&a.push(`${_}: ${L}`))}t&&(e.date=e.date?`${e.date} (${t})`:t);const o=P(((n=r==null?void 0:r.requiredStatement)==null?void 0:n.value)||(r==null?void 0:r.attribution));o&&a.push(`Attribution: ${o}`),a.length>0&&(e.curatorialNotes=[e.curatorialNotes,a.join(`
`)].filter(Boolean).join(`

`));let l=null;const d=r==null?void 0:r.thumbnail;if(typeof d=="string"?l=d:Array.isArray(d)&&((c=d[0])!=null&&c.id)?l=d[0].id:(d!=null&&d.id||d!=null&&d["@id"])&&(l=d.id||d["@id"]),!l&&Array.isArray(r==null?void 0:r.items)){const y=r.items[0],_=(m=(p=(u=(i=y==null?void 0:y.items)==null?void 0:i[0])==null?void 0:u.items)==null?void 0:p[0])==null?void 0:m.body,k=Array.isArray(_)?_[0]:_;l=(k==null?void 0:k.id)||(k==null?void 0:k["@id"])||null}if(!l&&Array.isArray(r==null?void 0:r.sequences)){const y=(f=(b=r.sequences[0])==null?void 0:b.canvases)==null?void 0:f[0],_=(x=(v=y==null?void 0:y.images)==null?void 0:v[0])==null?void 0:x.resource;l=(_==null?void 0:_["@id"])||(_==null?void 0:_.id)||null}return{metadata:e,imageUrl:G(l)}}async function Me(r,e={}){const t=G(r);if(!t)throw new Error("Please enter a valid http:// or https:// IIIF Manifest or image URL.");let a;try{a=await fetch(t,{signal:e.signal})}catch(i){throw(i==null?void 0:i.name)==="AbortError"?i:new Error("Could not fetch that URL from the browser (likely blocked by CORS or offline). Download the image locally and drop it into the uploader instead.")}if(!a.ok)throw new Error(`URL returned HTTP ${a.status}.`);if((a.headers.get("content-type")||"").toLowerCase().startsWith("image/")){const i=await a.blob(),u=await R(i,{maxDimension:e.maxDimension||1280});return{sourceType:"image-url",metadata:{imageUrl:t},image:u,imageUrl:t}}const o=await a.json().catch(()=>null);if(!o||typeof o!="object")throw new Error("URL did not return an image or a valid IIIF Manifest JSON document.");if((Array.isArray(o["@context"])?o["@context"].join(" "):String(o["@context"]||"")).includes("iiif.io/api/image")||o.type==="ImageService3"||o.type==="ImageService2"){const u=`${(o.id||o["@id"]||t.replace(/\/info\.json$/i,"")).replace(/\/+$/,"")}/full/max/0/default.jpg`,p=await fetch(u,{signal:e.signal});if(!p.ok)throw new Error(`IIIF Image service returned HTTP ${p.status}.`);const m=await p.blob(),b=await R(m,{maxDimension:e.maxDimension||1280});return{sourceType:"image-url",metadata:{imageUrl:u},image:b,imageUrl:u}}const d=$e(o);d.metadata.imageUrl=d.imageUrl||t;let n=null,c;if(d.imageUrl)try{const i=await fetch(d.imageUrl,{signal:e.signal});if(i.ok){const u=await i.blob();n=await R(u,{maxDimension:e.maxDimension||1280})}else c=`Manifest metadata imported, but the image URL returned HTTP ${i.status}. You can still upload the image manually.`}catch(i){if((i==null?void 0:i.name)==="AbortError")throw i;c="Manifest metadata imported, but the image host blocked browser CORS access. Upload the image file manually if needed."}return{sourceType:"iiif-manifest",metadata:d.metadata,image:n,imageUrl:d.imageUrl,warning:c}}const O="didactic_workbench_keys_v1",te="didactic_workbench_settings_v1";function $(r){try{if(r==="session"&&typeof sessionStorage<"u")return sessionStorage;if(r==="local"&&typeof localStorage<"u")return localStorage}catch{return null}return null}function Pe(){for(const r of["session","local"]){const e=$(r);if(e)try{const t=e.getItem(O);if(t){const a=JSON.parse(t);if(a&&typeof a=="object")return{storageMode:r,keys:a}}}catch{}}return{storageMode:"memory",keys:{}}}function J(r,e){const t=$("session"),a=$("local");if(r==="memory"){try{t==null||t.removeItem(O)}catch{}try{a==null||a.removeItem(O)}catch{}return}const s=r==="local"?a:t,o=r==="local"?t:a;try{o==null||o.removeItem(O)}catch{}try{s==null||s.setItem(O,JSON.stringify(e||{}))}catch{}}function Oe(){var r,e;try{(r=$("session"))==null||r.removeItem(O)}catch{}try{(e=$("local"))==null||e.removeItem(O)}catch{}}function Ee(){const r=$("local")||$("session");if(!r)return{};try{const e=r.getItem(te);return e?JSON.parse(e):{}}catch{return{}}}function Ue(r){const e=$("local")||$("session");if(e)try{e.setItem(te,JSON.stringify(r||{}))}catch{}}function Te({instanceId:r,showThemeToggle:e=!0}){const t=h(r),a=Object.values(w).map(n=>`
        <button
          type="button"
          data-action="select-provider"
          data-provider="${h(n.id)}"
          aria-pressed="false"
          class="mlw-provider-btn px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer
            border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200
            hover:bg-stone-100 dark:hover:bg-stone-800
            aria-pressed:bg-teal-700 aria-pressed:text-white aria-pressed:border-teal-700
            dark:aria-pressed:bg-teal-500 dark:aria-pressed:text-stone-950 dark:aria-pressed:border-teal-500"
        >
          ${h(n.shortLabel)}
        </button>`).join(""),s=Object.values(E).map(n=>`<option value="${h(n.id)}">${h(n.label)}</option>`).join(""),o=se.map(n=>`<option value="${h(n.id)}">${h(n.label)}</option>`).join(""),l=C.map(n=>`
      <article
        data-card="${h(n.id)}"
        class="flex flex-col rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-xs overflow-hidden"
      >
        <header class="flex items-start justify-between gap-2 px-4 py-3 border-b border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-950/60">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-sm font-semibold text-stone-900 dark:text-stone-100">${h(n.title)}</h3>
              <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                ${h(n.idealHint)}
              </span>
              <span
                data-card-working="${h(n.id)}"
                hidden
                class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 mlw-generating"
              >
                Drafting...
              </span>
            </div>
            <p class="text-xs text-stone-600 dark:text-stone-400 mt-0.5">${h(n.subtitle)}</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-action="regenerate-card"
              data-artifact="${h(n.id)}"
              class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700
                bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200
                hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
              title="Regenerate ${h(n.title)}"
            >
              Regenerate
            </button>
            <button
              type="button"
              data-action="copy-card"
              data-artifact="${h(n.id)}"
              class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700
                bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200
                hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              title="Copy ${h(n.title)}"
            >
              Copy
            </button>
          </div>
        </header>

        <div class="p-3 flex-1 flex flex-col">
          <label for="${t}-output-${h(n.id)}" class="sr-only">${h(n.title)} editable draft</label>
          <textarea
            id="${t}-output-${h(n.id)}"
            data-output="${h(n.id)}"
            rows="${n.id==="altText"?"4":"7"}"
            placeholder="Generated ${h(n.title.toLowerCase())} draft will appear here. You can also type or edit directly..."
            class="w-full flex-1 resize-y rounded-lg border border-stone-200 dark:border-stone-700/80 bg-stone-50/40 dark:bg-stone-950/50
              px-3 py-2.5 text-sm leading-relaxed text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500"
          ></textarea>
        </div>

        <footer
          data-metrics="${h(n.id)}"
          class="px-4 py-2.5 border-t border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-950/40 text-xs text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-2"
        >
          <span>0 words · 0 chars</span>
        </footer>
      </article>`).join(""),d=C.map(n=>`
      <div>
        <label for="${t}-prompt-${h(n.id)}" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
          ${h(n.title)} Prompt
        </label>
        <textarea
          id="${t}-prompt-${h(n.id)}"
          data-prompt-field="${h(n.id)}"
          rows="4"
          class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-xs font-mono text-stone-800 dark:text-stone-200"
        ></textarea>
      </div>`).join("");return`
    <div class="mlw-root text-stone-900 dark:text-stone-100 bg-stone-50 dark:bg-stone-950 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
      <!-- Screen-reader live announcements -->
      <div data-role="live-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>

      <!-- Top Provider Bar -->
      <header class="px-4 sm:px-6 py-3.5 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="LLM Provider">
            <span class="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mr-1">Provider</span>
            ${a}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- Connection Badge -->
            <span
              data-role="connection-badge"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700"
            >
              <span data-role="connection-dot" class="w-2 h-2 rounded-full bg-stone-400"></span>
              <span data-role="connection-text">Checking...</span>
            </span>

            <!-- Model Select -->
            <label for="${t}-model-select" class="sr-only">Model</label>
            <select
              id="${t}-model-select"
              data-role="model-select"
              class="max-w-[210px] rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2.5 py-1.5 text-xs sm:text-sm text-stone-800 dark:text-stone-100"
            >
              <option value="">Select model...</option>
            </select>

            <button
              type="button"
              data-action="test-provider"
              class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Detect / Test
            </button>

            <button
              type="button"
              data-action="toggle-settings"
              aria-expanded="false"
              aria-controls="${t}-settings-drawer"
              class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Settings
            </button>

            <button
              type="button"
              data-action="toggle-prompts"
              aria-expanded="false"
              aria-controls="${t}-prompts-drawer"
              class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Prompts
            </button>

            ${e?`<button
                    type="button"
                    data-action="toggle-theme"
                    class="inline-flex items-center justify-center p-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                    aria-label="Switch to dark mode"
                    title="Switch to dark mode"
                  >
                    <svg class="w-4 h-4 block dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                    <svg class="w-4 h-4 hidden dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2" />
                      <path d="M12 20v2" />
                      <path d="m4.93 4.93 1.41 1.41" />
                      <path d="m17.66 17.66 1.41 1.41" />
                      <path d="M2 12h2" />
                      <path d="M20 12h2" />
                      <path d="m6.34 17.66-1.41 1.41" />
                      <path d="m19.07 4.93-1.41 1.41" />
                    </svg>
                  </button>`:""}
          </div>
        </div>
      </header>

      <!-- Provider Settings Drawer -->
      <section
        id="${t}-settings-drawer"
        data-role="settings-drawer"
        hidden
        aria-label="Provider Settings"
        class="px-4 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-900/90"
      >
        <div class="max-w-5xl space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Provider &amp; Data Sovereignty Settings</h2>
              <p data-role="sovereignty-note" class="text-xs text-stone-600 dark:text-stone-400 mt-0.5"></p>
            </div>
            <button
              type="button"
              data-action="clear-keys"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/60 cursor-pointer"
            >
              Clear keys
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <!-- API Key (hidden for Ollama) -->
            <div data-role="api-key-group">
              <label for="${t}-api-key" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                API Key <span data-role="api-key-provider-label" class="font-normal text-stone-500"></span>
              </label>
              <div class="flex gap-1.5">
                <input
                  id="${t}-api-key"
                  data-role="api-key-input"
                  type="password"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="Enter key (never sent to any backend)"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
                />
                <button
                  type="button"
                  data-action="toggle-key-visibility"
                  class="px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-300 cursor-pointer"
                >
                  Show
                </button>
              </div>
            </div>

            <!-- Base URL (Ollama / OpenAI-compatible) -->
            <div data-role="base-url-group">
              <label for="${t}-base-url" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Endpoint Base URL
              </label>
              <input
                id="${t}-base-url"
                data-role="base-url-input"
                type="url"
                placeholder="http://localhost:11434"
                class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <!-- Key Storage Mode -->
            <div>
              <label for="${t}-storage-mode" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Key Storage Mode
              </label>
              <select
                id="${t}-storage-mode"
                data-role="storage-mode"
                class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
              >
                <option value="memory">Memory only (cleared on reload)</option>
                <option value="session">This tab only (sessionStorage)</option>
                <option value="local">Persist on this device (localStorage)</option>
              </select>
            </div>
          </div>

          <!-- Custom Model Override -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label for="${t}-custom-model" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Custom Model ID (optional)
              </label>
              <input
                id="${t}-custom-model"
                data-role="custom-model-input"
                type="text"
                placeholder="e.g. qwen2.5vl:7b or openrouter/..."
                class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <!-- Ollama CORS Guidance -->
            <div data-role="ollama-cors-help" class="md:col-span-2 rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/40 px-3.5 py-2.5 text-xs text-teal-950 dark:text-teal-100">
              <p class="font-semibold">Local Ollama CORS Setup (<code class="font-mono">OLLAMA_ORIGINS</code>)</p>
              <p class="mt-1 text-teal-900 dark:text-teal-200">
                To allow this browser page to talk to local Ollama, start Ollama with:
                <code class="font-mono bg-white/80 dark:bg-stone-900 px-1.5 py-0.5 rounded">OLLAMA_ORIGINS="*" ollama serve</code>
                (macOS app: <code class="font-mono bg-white/80 dark:bg-stone-900 px-1.5 py-0.5 rounded">launchctl setenv OLLAMA_ORIGINS "*"</code> then restart Ollama).
              </p>
            </div>
          </div>

          <!-- Pull Vision Model for Local Ollama -->
          <div
            data-role="ollama-pull-panel"
            class="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950/70 px-3.5 py-3 space-y-2.5"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-xs font-semibold text-stone-900 dark:text-stone-100">Pull a Vision Model into Local Ollama</p>
                <p class="text-[11px] text-stone-600 dark:text-stone-400">
                  Download a multimodal model directly to your local Ollama server to analyze uploaded museum images.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <label for="${t}-ollama-pull-select" class="sr-only">Vision model to pull</label>
                <select
                  id="${t}-ollama-pull-select"
                  data-role="ollama-pull-select"
                  class="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                >
                  ${o}
                </select>
                <button
                  type="button"
                  data-action="pull-ollama-model"
                  class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 cursor-pointer disabled:opacity-50"
                >
                  Pull Vision Model
                </button>
                <button
                  type="button"
                  data-action="cancel-pull"
                  hidden
                  class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div data-role="ollama-pull-progress" hidden class="space-y-1">
              <div class="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-400">
                <span data-role="ollama-pull-status">Starting download...</span>
                <span data-role="ollama-pull-percent"></span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  data-role="ollama-pull-bar"
                  class="h-full bg-teal-600 dark:bg-teal-400 transition-all duration-150"
                  style="width: 0%"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Editable Prompt Controls Drawer -->
      <section
        id="${t}-prompts-drawer"
        data-role="prompts-drawer"
        hidden
        aria-label="Editable Prompt Templates"
        class="px-4 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-900/90"
      >
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Cultural-Heritage Prompt Templates</h2>
              <p class="text-xs text-stone-600 dark:text-stone-400">Customize institutional style, voice, and accessibility rules for this session.</p>
            </div>
            <button
              type="button"
              data-action="reset-prompts"
              class="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Reset to Defaults
            </button>
          </div>

          <div>
            <label for="${t}-prompt-system" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
              System Prompt (Shared Guardrails)
            </label>
            <textarea
              id="${t}-prompt-system"
              data-prompt-field="system"
              rows="4"
              class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-xs font-mono text-stone-800 dark:text-stone-200"
            ></textarea>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${d}
          </div>
        </div>
      </section>

      <!-- AI Transparency Notice -->
      <div
        role="note"
        class="px-4 sm:px-6 py-2.5 border-b border-amber-200 dark:border-amber-900/70 bg-amber-50/90 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2"
      >
        <span aria-hidden="true" class="font-bold shrink-0">Review required:</span>
        <p>
          Generated texts are <strong>AI-assisted drafts</strong> and must undergo curatorial and accessibility review for
          provenance accuracy, cultural sensitivity, and institutional tone of voice before publication.
        </p>
      </div>

      <!-- Inline Error / Info Banner -->
      <div
        data-role="error-banner"
        hidden
        role="alert"
        class="mx-4 sm:mx-6 mt-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs sm:text-sm text-rose-900 dark:text-rose-100"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p data-role="error-message" class="font-semibold"></p>
            <p data-role="error-hint" class="text-xs text-rose-800 dark:text-rose-200 mt-1"></p>
            <div data-role="error-actions" hidden class="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-action="quick-pull-vision"
                class="px-2.5 py-1 text-xs font-semibold rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 cursor-pointer"
              >
                Pull gemma3:4b (vision) into Ollama
              </button>
            </div>
          </div>
          <button
            type="button"
            data-action="dismiss-error"
            aria-label="Dismiss error"
            class="px-2 py-0.5 text-xs rounded border border-rose-300 dark:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      </div>

      <!-- Split Input / Output Workspace -->
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 p-4 sm:p-6">
        <!-- Left Panel: Object Image & Metadata -->
        <section aria-label="Object Inputs" class="xl:col-span-5 space-y-5">
          <!-- Image Upload / Dropzone -->
          <div class="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Object Image</h2>
              <button
                type="button"
                data-action="load-sample"
                class="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Load sample object
              </button>
            </div>

            <div
              data-role="dropzone"
              class="mlw-dropzone relative rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-950/50 p-4 text-center transition-colors"
            >
              <input
                id="${t}-file-input"
                data-role="file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                class="sr-only"
              />

              <div data-role="dropzone-empty" class="py-3 space-y-2">
                <p class="text-xs sm:text-sm text-stone-700 dark:text-stone-300 font-medium">
                  Drag &amp; drop an object photograph here
                </p>
                <p class="text-xs text-stone-500 dark:text-stone-400">
                  Resized client-side via Canvas before encoding to keep payloads fast.
                </p>
                <label
                  for="${t}-file-input"
                  class="inline-block mt-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  Choose Image File
                </label>
              </div>

              <div data-role="image-preview-wrap" hidden class="space-y-2">
                <img
                  data-role="image-preview"
                  alt="Uploaded museum object preview"
                  class="max-h-56 mx-auto rounded-lg object-contain border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-950"
                />
                <div class="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-400">
                  <span data-role="image-meta"></span>
                  <button
                    type="button"
                    data-action="remove-image"
                    class="text-rose-700 dark:text-rose-400 font-medium hover:underline cursor-pointer"
                  >
                    Remove image
                  </button>
                </div>
              </div>
            </div>

            <!-- IIIF Manifest / Image URL Import -->
            <div class="pt-1">
              <div class="flex items-center justify-between gap-2 mb-1">
                <label for="${t}-iiif-url" class="block text-xs font-medium text-stone-700 dark:text-stone-300">
                  IIIF Manifest or Image URL (optional)
                </label>
                <button
                  type="button"
                  data-action="load-sample-iiif"
                  class="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer shrink-0"
                >
                  Load Caryatid IIIF Manifest
                </button>
              </div>
              <div class="flex gap-2">
                <input
                  id="${t}-iiif-url"
                  data-role="iiif-url-input"
                  type="url"
                  placeholder="https://.../manifest.json or image URL"
                  class="flex-1 min-w-0 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
                />
                <button
                  type="button"
                  data-action="import-url"
                  class="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer shrink-0"
                >
                  Import
                </button>
              </div>
            </div>
          </div>

          <!-- Curatorial Metadata Form -->
          <div class="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3.5">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Curatorial Metadata</h2>
              <div class="flex items-center gap-2">
                <label for="${t}-reading-level" class="text-xs text-stone-600 dark:text-stone-400">Reading level</label>
                <select
                  id="${t}-reading-level"
                  data-role="reading-level"
                  class="rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2 py-1 text-xs text-stone-800 dark:text-stone-100"
                >
                  ${s}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label for="${t}-meta-title" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Title</label>
                <input
                  id="${t}-meta-title"
                  data-meta="title"
                  type="text"
                  placeholder="e.g. Red-figure kylix depicting a symposium"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${t}-meta-date" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Date / Period</label>
                <input
                  id="${t}-meta-date"
                  data-meta="date"
                  type="text"
                  placeholder="e.g. c. 480 BCE"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${t}-meta-medium" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Material / Medium</label>
                <input
                  id="${t}-meta-medium"
                  data-meta="medium"
                  type="text"
                  placeholder="e.g. Terracotta, wheel-thrown"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${t}-meta-provenance" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Findspot / Provenance</label>
                <input
                  id="${t}-meta-provenance"
                  data-meta="provenance"
                  type="text"
                  placeholder="e.g. Athens, Greece; excavated at Vulci"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${t}-meta-dimensions" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Dimensions</label>
                <input
                  id="${t}-meta-dimensions"
                  data-meta="dimensions"
                  type="text"
                  placeholder="e.g. H. 11.4 cm; Diam. 29.8 cm"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div class="sm:col-span-2">
                <label for="${t}-meta-accession" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Accession Number</label>
                <input
                  id="${t}-meta-accession"
                  data-meta="accessionNumber"
                  type="text"
                  placeholder="e.g. 1924.108"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div class="sm:col-span-2">
                <label for="${t}-meta-notes" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Curatorial Notes</label>
                <textarea
                  id="${t}-meta-notes"
                  data-meta="curatorialNotes"
                  rows="4"
                  placeholder="Key historical context, inscriptions, conservation history, community voices, or exhibition themes..."
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                ></textarea>
              </div>
            </div>

            <!-- Generate / Cancel Actions -->
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-action="generate-all"
                class="flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                Generate All Drafts
                <span class="ml-1.5 text-[11px] opacity-80 font-normal hidden sm:inline">(⌘/Ctrl+Enter)</span>
              </button>

              <button
                type="button"
                data-action="cancel-generation"
                hidden
                class="px-3.5 py-2 text-sm font-medium rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                data-action="reset-workbench"
                class="px-3.5 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                title="Clear image, metadata, and generated drafts"
              >
                Clear all
              </button>

              <span data-role="status-label" class="text-xs text-stone-600 dark:text-stone-400"></span>
            </div>
          </div>
        </section>

        <!-- Right Panel: Editable Output Cards & Exports -->
        <section aria-label="Interpretation Drafts" class="xl:col-span-7 flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Interpretation &amp; Accessibility Drafts
            </h2>
            <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Export drafts">
              <button
                type="button"
                data-action="export"
                data-format="markdown-copy"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                Copy MD
              </button>
              <button
                type="button"
                data-action="export"
                data-format="markdown"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                .md
              </button>
              <button
                type="button"
                data-action="export"
                data-format="csv"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                .csv
              </button>
              <button
                type="button"
                data-action="export"
                data-format="json"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                .json
              </button>
              <button
                type="button"
                data-action="export"
                data-format="iiif"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50 cursor-pointer"
              >
                IIIF 3.0
              </button>
            </div>
          </div>

          <!-- Visual Generation Progress Bar & Section Checklist -->
          <div
            data-role="generation-progress"
            hidden
            role="status"
            aria-label="Draft generation progress"
            class="rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/80 dark:bg-teal-950/40 px-4 py-3 space-y-2.5"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <svg class="w-4 h-4 text-teal-700 dark:text-teal-300 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"></circle>
                  <path class="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V1a11 11 0 00-11 11h3z"></path>
                </svg>
                <span data-role="progress-label" class="text-xs sm:text-sm font-semibold text-teal-950 dark:text-teal-100 truncate">
                  Generating drafts...
                </span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span data-role="progress-percent" class="text-xs font-mono font-medium text-teal-800 dark:text-teal-200"></span>
                <button
                  type="button"
                  data-action="cancel-generation"
                  class="px-2 py-0.5 text-xs font-medium rounded border border-rose-300 dark:border-rose-800 bg-white dark:bg-stone-900 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div class="w-full h-2 rounded-full bg-teal-200/70 dark:bg-teal-950 overflow-hidden">
              <div
                data-role="progress-bar"
                class="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
                style="width: 0%"
              ></div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              ${C.map(n=>`
                  <span
                    data-progress-step="${h(n.id)}"
                    data-step-state="pending"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-900 text-stone-600 dark:text-stone-400"
                  >
                    <span data-step-icon class="text-[10px]" aria-hidden="true">○</span>
                    <span>${h(n.title)}</span>
                  </span>`).join("")}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${l}
          </div>
        </section>
      </div>
    </div>
  `}let je=0;const Ne="https://micropasts.github.io/iiif-viewer/examples/caryatid-manifest.json",Re={title:"Tin-glazed earthenware albarello (apothecary jar)",date:"c. 1520–1540",medium:"Tin-glazed earthenware (maiolica) with cobalt blue and ochre pigments",provenance:"Faenza, Emilia-Romagna, Italy; acquired 1908",dimensions:"H. 24.5 cm; Diam. 12.2 cm",accessionNumber:"CER-1908-042",curatorialNotes:'Waisted cylindrical pharmacy jar designed to be gripped easily with one hand on an apothecary shelf. A scroll band across the belly carries the Latin inscription "UNG. ROSATUM" (rose ointment), used in Renaissance medicine to soothe inflammation and burns. Minor glaze chips around the rim and foot show regular workshop handling.'};class De{constructor(e,t={}){var d,n,c,i;const a=typeof e=="string"?document.querySelector(e):e;if(!a||!(a instanceof HTMLElement))throw new Error("MuseumLabelWorkbench requires a valid DOM container element or selector.");this.container=a,this.instanceId=`mlw-${++je}`,this._destroyed=!1;const s=Ee(),{storageMode:o,keys:l}=Pe();this.options={defaultProvider:t.defaultProvider||s.provider||"ollama",ollamaBaseUrl:t.ollamaBaseUrl||s.ollamaBaseUrl||D,openaiBaseUrl:t.openaiBaseUrl||s.openaiBaseUrl||q,readingLevel:t.readingLevel||s.readingLevel||"general",autoDetectOllama:t.autoDetectOllama!==!1,showThemeToggle:t.showThemeToggle!==!1,maxImageDimension:t.maxImageDimension||1280,sampleIiifUrl:t.sampleIiifUrl||Ne,fetchImpl:t.fetchImpl||void 0,onChange:typeof t.onChange=="function"?t.onChange:null},this.state={provider:w[this.options.defaultProvider]?this.options.defaultProvider:"ollama",storageMode:o,apiKeys:{gemini:l.gemini||"",claude:l.claude||"","openai-compat":l["openai-compat"]||""},baseUrls:{ollama:this.options.ollamaBaseUrl,"openai-compat":this.options.openaiBaseUrl},modelsByProvider:{ollama:[],gemini:[...w.gemini.defaultModels],claude:[...w.claude.defaultModels],"openai-compat":[...w["openai-compat"].defaultModels]},selectedModels:{ollama:((d=s.models)==null?void 0:d.ollama)||"",gemini:(n=s.models)!=null&&n.gemini&&!/^gemini-(1\.5|2\.0|2\.5)-/.test(s.models.gemini)?s.models.gemini:w.gemini.defaultModels[0].id,claude:(c=s.models)!=null&&c.claude&&!/^claude-(3-|sonnet-4-20250514|opus-4-20250514)/.test(s.models.claude)?s.models.claude:w.claude.defaultModels[0].id,"openai-compat":((i=s.models)==null?void 0:i["openai-compat"])||w["openai-compat"].defaultModels[0].id},customModels:{ollama:"",gemini:"",claude:"","openai-compat":""},readingLevel:E[this.options.readingLevel]?this.options.readingLevel:"general",prompts:K(),metadata:{title:"",date:"",medium:"",provenance:"",dimensions:"",accessionNumber:"",curatorialNotes:"",imageUrl:""},image:null,outputs:{altText:"",extendedDescription:"",galleryLabel:"",familyAudio:""},connectionStatus:"idle",connectionLabel:"Not checked",isGenerating:!1,generatingCard:null},this._activeGenerationController=null,this._activeDetectController=null,this._activeImportController=null,this._activePullController=null,this._cleanups=[],this._mount(),this.options.autoDetectOllama&&this.state.provider==="ollama"?this.detectModels({silent:!0}):this._syncConnectionBadgeForProvider()}_mount(){this.container.innerHTML=Te({instanceId:this.instanceId,showThemeToggle:this.options.showThemeToggle}),this.root=this.container.querySelector(".mlw-root"),this._bindEvents(),this._syncAllUI()}_on(e,t,a,s){e&&(e.addEventListener(t,a,s),this._cleanups.push(()=>e.removeEventListener(t,a,s)))}_q(e){var t;return((t=this.root)==null?void 0:t.querySelector(e))||null}_qa(e){return this.root?Array.from(this.root.querySelectorAll(e)):[]}_bindEvents(){this._on(this.root,"click",c=>{const i=c.target.closest("[data-action]");if(!i||!this.root.contains(i))return;switch(i.dataset.action){case"select-provider":this.setProvider(i.dataset.provider);break;case"test-provider":this.detectModels({silent:!1});break;case"toggle-settings":this._toggleDrawer("settings-drawer",i);break;case"toggle-prompts":this._toggleDrawer("prompts-drawer",i);break;case"toggle-theme":this._toggleTheme();break;case"clear-keys":this.clearKeys();break;case"toggle-key-visibility":this._toggleKeyVisibility(i);break;case"reset-prompts":this.state.prompts=K(),this._syncPromptsUI(),this._announce("Prompt templates reset to defaults.");break;case"dismiss-error":this._clearError();break;case"pull-ollama-model":this.pullOllamaModel();break;case"cancel-pull":this.cancelPull();break;case"quick-pull-vision":{const p=this._q('[data-role="settings-drawer"]'),m=this._q('[data-action="toggle-settings"]');p&&p.hidden&&(p.hidden=!1,m==null||m.setAttribute("aria-expanded","true")),this.pullOllamaModel("gemma3:4b");break}case"remove-image":this._clearImage();break;case"import-url":this._handleUrlImport();break;case"load-sample-iiif":this._loadSampleIiif();break;case"load-sample":this._loadSampleObject();break;case"generate-all":this.generateAll();break;case"cancel-generation":this.cancelGeneration();break;case"reset-workbench":this.reset();break;case"regenerate-card":this.generateCard(i.dataset.artifact);break;case"copy-card":this._copyArtifact(i.dataset.artifact,i);break;case"export":this._handleExport(i.dataset.format,i);break}});const e=this._q('[data-role="model-select"]');this._on(e,"change",()=>{this.state.selectedModels[this.state.provider]=e.value,this._persistPreferences()});const t=this._q('[data-role="custom-model-input"]');this._on(t,"input",()=>{this.state.customModels[this.state.provider]=t.value.trim()});const a=this._q('[data-role="api-key-input"]');this._on(a,"input",()=>{var i;const c=this.state.provider;(i=w[c])!=null&&i.requiresKey&&(this.state.apiKeys[c]=a.value.trim(),J(this.state.storageMode,this.state.apiKeys),this._syncConnectionBadgeForProvider())});const s=this._q('[data-role="base-url-input"]');this._on(s,"input",()=>{var i;const c=this.state.provider;(i=w[c])!=null&&i.supportsBaseUrl&&(this.state.baseUrls[c]=s.value.trim(),this._persistPreferences())});const o=this._q('[data-role="storage-mode"]');this._on(o,"change",()=>{this.state.storageMode=o.value,J(this.state.storageMode,this.state.apiKeys),this._announce(`Key storage mode set to ${this.state.storageMode}.`)});const l=this._q('[data-role="reading-level"]');this._on(l,"change",()=>{this.state.readingLevel=l.value,this._persistPreferences()});for(const c of this._qa("[data-meta]"))this._on(c,"input",()=>{this.state.metadata[c.dataset.meta]=c.value,this._emitChange()});for(const c of this._qa("[data-prompt-field]"))this._on(c,"input",()=>{this.state.prompts[c.dataset.promptField]=c.value});for(const c of this._qa("[data-output]"))this._on(c,"input",()=>{const i=c.dataset.output;this.state.outputs[i]=c.value,this._updateCardMetrics(i),this._emitChange()});const d=this._q('[data-role="file-input"]');this._on(d,"change",()=>{var i;const c=(i=d.files)==null?void 0:i[0];c&&this._handleImageFile(c),d.value=""});const n=this._q('[data-role="dropzone"]');this._on(n,"dragover",c=>{c.preventDefault(),n.dataset.dragActive="true"}),this._on(n,"dragleave",()=>{n.dataset.dragActive="false"}),this._on(n,"drop",c=>{var u,p;c.preventDefault(),n.dataset.dragActive="false";const i=(p=(u=c.dataTransfer)==null?void 0:u.files)==null?void 0:p[0];i&&this._handleImageFile(i)}),this._on(this.root,"keydown",c=>{(c.metaKey||c.ctrlKey)&&c.key==="Enter"?(c.preventDefault(),this.generateAll()):c.key==="Escape"&&this._closeDrawers()})}_toggleDrawer(e,t){const a=this._q(`[data-role="${e}"]`);if(!a)return;const s=a.hidden;a.hidden=!s,t&&t.setAttribute("aria-expanded",String(s))}_closeDrawers(){for(const[e,t]of[["settings-drawer","toggle-settings"],["prompts-drawer","toggle-prompts"]]){const a=this._q(`[data-role="${e}"]`),s=this._q(`[data-action="${t}"]`);a&&!a.hidden&&(a.hidden=!0,s==null||s.setAttribute("aria-expanded","false"))}}_toggleTheme(){const t=document.documentElement.classList.toggle("dark");this._syncThemeButton(t),this._announce(t?"Dark mode enabled.":"Light mode enabled.")}_syncThemeButton(e=document.documentElement.classList.contains("dark")){const t=this._q('[data-action="toggle-theme"]');if(!t)return;const a=e?"Switch to light mode":"Switch to dark mode";t.setAttribute("aria-label",a),t.setAttribute("title",a),t.setAttribute("aria-pressed",String(e))}_toggleKeyVisibility(e){const t=this._q('[data-role="api-key-input"]');if(!t)return;const a=t.type==="text";t.type=a?"password":"text",e.textContent=a?"Show":"Hide"}_syncAllUI(){this._syncProviderUI(),this._syncPromptsUI(),this._syncMetadataUI(),this._syncOutputsUI();const e=this._q('[data-role="reading-level"]');e&&(e.value=this.state.readingLevel);const t=this._q('[data-role="storage-mode"]');t&&(t.value=this.state.storageMode),this._syncThemeButton()}_syncProviderUI(){const e=this.state.provider,t=w[e];for(const p of this._qa('[data-action="select-provider"]'))p.setAttribute("aria-pressed",String(p.dataset.provider===e));const a=this._q('[data-role="sovereignty-note"]');a&&(a.textContent=t.sovereigntyNote);const s=this._q('[data-role="api-key-group"]'),o=this._q('[data-role="api-key-input"]'),l=this._q('[data-role="api-key-provider-label"]');if(s&&(s.hidden=!t.requiresKey),l&&(l.textContent=`(${t.label})`),o){o.value=this.state.apiKeys[e]||"",o.type="password";const p=this._q('[data-action="toggle-key-visibility"]');p&&(p.textContent="Show")}const d=this._q('[data-role="base-url-group"]'),n=this._q('[data-role="base-url-input"]');d&&(d.hidden=!t.supportsBaseUrl),n&&t.supportsBaseUrl&&(n.value=this.state.baseUrls[e]||t.defaultBaseUrl,n.placeholder=t.defaultBaseUrl);const c=this._q('[data-role="ollama-cors-help"]');c&&(c.hidden=e!=="ollama");const i=this._q('[data-role="ollama-pull-panel"]');i&&(i.hidden=e!=="ollama");const u=this._q('[data-role="custom-model-input"]');u&&(u.value=this.state.customModels[e]||""),this._syncModelDropdown()}_syncModelDropdown(){const e=this.state.provider,t=this._q('[data-role="model-select"]');if(!t)return;const a=this.state.modelsByProvider[e]||[],s=this.state.selectedModels[e]||"";if(a.length===0){t.innerHTML=`<option value="">${e==="ollama"?"No local models detected":"No models loaded"}</option>`;return}t.innerHTML=a.map(o=>`<option value="${h(o.id)}">${h(o.label||o.id)}</option>`).join(""),s&&a.some(o=>o.id===s)?t.value=s:(this.state.selectedModels[e]=a[0].id,t.value=a[0].id)}_syncPromptsUI(){for(const e of this._qa("[data-prompt-field]"))e.value=this.state.prompts[e.dataset.promptField]||""}_syncMetadataUI(){for(const t of this._qa("[data-meta]"))t.value=this.state.metadata[t.dataset.meta]||"";const e=this._q('[data-role="iiif-url-input"]');e&&this.state.metadata.imageUrl&&(e.value=this.state.metadata.imageUrl)}_syncOutputsUI(){for(const e of I){const t=this._q(`[data-output="${e}"]`);t&&(t.value=this.state.outputs[e]||""),this._updateCardMetrics(e)}}_updateCardMetrics(e){const t=this._q(`[data-metrics="${e}"]`);if(!t)return;const a=C.find(i=>i.id===e),s=this.state.outputs[e]||"",o=Ie(s);if(o.wordCount===0){t.innerHTML="<span>0 words · 0 chars</span>";return}const l=(a==null?void 0:a.targetUnit)==="chars"?o.charCount:o.wordCount,c=[`<span class="px-2 py-0.5 rounded-full border font-medium ${a&&l>=a.targetMin&&l<=a.targetMax?"bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800":"bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700"}">${o.wordCount} words · ${o.charCount} chars</span>`,`<span class="px-2 py-0.5 rounded-full bg-stone-200/60 dark:bg-stone-800 text-stone-700 dark:text-stone-300">~${h(o.readingTimeFormatted)} read</span>`,`<span class="px-2 py-0.5 rounded-full bg-stone-200/60 dark:bg-stone-800 text-stone-700 dark:text-stone-300" title="Flesch-Kincaid Grade ${o.fleschKincaidGrade}">FRE ${o.fleschReadingEase} · ${h(o.readingLevelLabel)}</span>`];if(o.passiveVoiceFlags.length>0){const i=o.passiveVoiceFlags.map(u=>u.phrase).join(", ");c.push(`<span class="px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200" title="Passive constructions: ${h(i)}">${o.passiveVoiceFlags.length} passive</span>`)}if(o.jargonFlags.length>0){const i=o.jargonFlags.map(u=>`${u.term} → ${u.suggestion}`).join("; ");c.push(`<span class="px-2 py-0.5 rounded-full border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200" title="Consider plain language: ${h(i)}">${o.jargonFlags.length} jargon</span>`)}t.innerHTML=c.join("")}_setConnectionBadge(e,t){this.state.connectionStatus=e,this.state.connectionLabel=t;const a=this._q('[data-role="connection-dot"]'),s=this._q('[data-role="connection-text"]');if(s&&(s.textContent=t),!a)return;const o={connected:"bg-emerald-500",checking:"bg-amber-500 mlw-generating","needs-key":"bg-amber-500",error:"bg-rose-500",idle:"bg-stone-400"};a.className=`w-2 h-2 rounded-full ${o[e]||o.idle}`}_syncConnectionBadgeForProvider(){const e=this.state.provider,t=w[e];if(e==="ollama"){const a=this.state.modelsByProvider.ollama.length;a>0?this._setConnectionBadge("connected",`Ollama (${a} models)`):this._setConnectionBadge("idle","Click Detect");return}if(t.requiresKey&&!this.state.apiKeys[e]&&!(e==="openai-compat"&&/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(this.state.baseUrls[e]||""))){this._setConnectionBadge("needs-key","API key needed");return}this._setConnectionBadge("connected",`${t.shortLabel} ready`)}_showError(e,t="",a={}){const s=this._q('[data-role="error-banner"]'),o=this._q('[data-role="error-message"]'),l=this._q('[data-role="error-hint"]'),d=this._q('[data-role="error-actions"]');!s||!o||(o.textContent=e,l&&(l.textContent=t,l.hidden=!t),d&&(d.hidden=!(a.showQuickPullVision&&this.state.provider==="ollama")),s.hidden=!1,this._announce(`Error: ${e}`))}_clearError(){const e=this._q('[data-role="error-banner"]');e&&(e.hidden=!0)}_announce(e){const t=this._q('[data-role="live-status"]');t&&(t.textContent="",requestAnimationFrame(()=>{!this._destroyed&&t&&(t.textContent=e)}))}_setStatusLabel(e){const t=this._q('[data-role="status-label"]');t&&(t.textContent=e)}_persistPreferences(){Ue({provider:this.state.provider,ollamaBaseUrl:this.state.baseUrls.ollama,openaiBaseUrl:this.state.baseUrls["openai-compat"],readingLevel:this.state.readingLevel,models:this.state.selectedModels})}_emitChange(){this.options.onChange&&this.options.onChange({metadata:{...this.state.metadata},outputs:{...this.state.outputs},provider:this.state.provider,model:this.getActiveModel(),readingLevel:this.state.readingLevel})}setProvider(e){w[e]&&(this.state.provider=e,this._clearError(),this._syncProviderUI(),this._persistPreferences(),e==="ollama"&&this.state.modelsByProvider.ollama.length===0?this.detectModels({silent:!0}):this._syncConnectionBadgeForProvider())}getActiveModel(){const e=this.state.provider;return this.state.customModels[e]||this.state.selectedModels[e]||""}getProviderInstance(){const e=this.state.provider;return he(e,{apiKey:this.state.apiKeys[e]||"",baseUrl:this.state.baseUrls[e]||w[e].defaultBaseUrl,model:this.getActiveModel(),fetchImpl:this.options.fetchImpl})}async pullOllamaModel(e){if(this._destroyed)return null;this.state.provider!=="ollama"&&this.setProvider("ollama");const t=this._q('[data-role="ollama-pull-select"]'),a=String(e||(t==null?void 0:t.value)||"gemma3:4b").trim();t&&e&&Array.from(t.options).some(p=>p.value===a)&&(t.value=a),this._activePullController&&this._activePullController.abort();const s=new AbortController;this._activePullController=s;const o=this._q('[data-action="pull-ollama-model"]'),l=this._q('[data-action="cancel-pull"]'),d=this._q('[data-role="ollama-pull-progress"]'),n=this._q('[data-role="ollama-pull-status"]'),c=this._q('[data-role="ollama-pull-percent"]'),i=this._q('[data-role="ollama-pull-bar"]');this._clearError(),o&&(o.disabled=!0),l&&(l.hidden=!1),d&&(d.hidden=!1),n&&(n.textContent=`Starting pull for ${a}...`),c&&(c.textContent=""),i&&(i.style.width="5%"),this._setStatusLabel(`Pulling ${a} into Ollama...`),this._announce(`Pulling vision model ${a} into local Ollama.`);try{if(await this.getProviderInstance().pullModel(a,{signal:s.signal,onProgress:({status:b,completed:f,total:v,percent:x})=>{if(!(this._destroyed||s.signal.aborted)){if(n){const y=f&&v?` (${(f/1e9).toFixed(2)} / ${(v/1e9).toFixed(2)} GB)`:"";n.textContent=`${b}${y}`}x!==null&&(c&&(c.textContent=`${x}%`),i&&(i.style.width=`${x}%`))}}}),this._destroyed||s.signal.aborted)return null;i&&(i.style.width="100%"),c&&(c.textContent="100%"),n&&(n.textContent=`${a} downloaded and ready!`),await this.detectModels({silent:!0});const p=this.state.modelsByProvider.ollama||[],m=p.find(b=>b.id===a)||p.find(b=>b.id.startsWith(a.split(":")[0]));return m&&(this.state.selectedModels.ollama=m.id,this._syncModelDropdown(),this._persistPreferences()),this._setStatusLabel(`Pulled ${a}. Ready to generate!`),this._announce(`Vision model ${a} is installed and selected.`),a}catch(u){if(M(u)||(u==null?void 0:u.code)==="ABORTED")return n&&(n.textContent="Download cancelled."),this._setStatusLabel("Model pull cancelled."),null;const p=u instanceof g?u:new g((u==null?void 0:u.message)||`Failed to pull ${a}.`);return this._showError(p.message,p.hint),n&&(n.textContent="Pull failed."),this._setStatusLabel(""),null}finally{this._activePullController===s&&(this._activePullController=null),o&&(o.disabled=!1),l&&(l.hidden=!0)}}cancelPull(){this._activePullController&&(this._activePullController.abort(),this._activePullController=null),this._announce("Model pull cancelled.")}clearKeys(){this.state.apiKeys={gemini:"",claude:"","openai-compat":""},Oe();const e=this._q('[data-role="api-key-input"]');e&&(e.value=""),this._syncConnectionBadgeForProvider(),this._announce("All API keys cleared from memory and browser storage."),this._setStatusLabel("API keys cleared.")}async detectModels({silent:e=!1}={}){if(this._destroyed)return[];this._activeDetectController&&this._activeDetectController.abort();const t=new AbortController;this._activeDetectController=t,e||this._clearError(),this._setConnectionBadge("checking","Detecting...");try{const s=await this.getProviderInstance().listModels({signal:t.signal});return this._destroyed||t.signal.aborted?[]:(this.state.modelsByProvider[this.state.provider]=s,this._syncModelDropdown(),s.length===0&&this.state.provider==="ollama"?(this._setConnectionBadge("error","Ollama: 0 models"),e||this._showError("Ollama is running, but no models are installed yet.","Run `ollama pull gemma3` or `ollama pull llama3.2-vision` in your terminal, then click Detect / Test.")):(this._setConnectionBadge("connected",`${w[this.state.provider].shortLabel} (${s.length})`),this._announce(`Connected to ${w[this.state.provider].label} with ${s.length} models.`)),s)}catch(a){if(M(a)||(a==null?void 0:a.code)==="ABORTED")return[];const s=a instanceof g?a:new g((a==null?void 0:a.message)||"Connection test failed.");return this._setConnectionBadge(s.code==="MISSING_API_KEY"?"needs-key":"error",s.code==="OLLAMA_UNREACHABLE"?"Ollama offline":s.code==="MISSING_API_KEY"?"API key needed":"Connection error"),e||this._showError(s.message,s.hint),[]}finally{this._activeDetectController===t&&(this._activeDetectController=null)}}async _handleImageFile(e){if(this._clearError(),!e.type.startsWith("image/")){this._showError("Please choose a JPEG, PNG, WebP, or GIF image file.");return}try{const t=await R(e,{maxDimension:this.options.maxImageDimension});if(this._destroyed){URL.revokeObjectURL(t.previewUrl);return}this._setImage(t),this._announce(`Image loaded and resized to ${t.width} by ${t.height} pixels.`)}catch(t){this._showError((t==null?void 0:t.message)||"Could not process image file.")}}_setImage(e){this._revokeImagePreview(),this.state.image=e;const t=this._q('[data-role="dropzone-empty"]'),a=this._q('[data-role="image-preview-wrap"]'),s=this._q('[data-role="image-preview"]'),o=this._q('[data-role="image-meta"]');if(t&&(t.hidden=!0),a&&(a.hidden=!1),s&&(s.src=e.previewUrl),o){const l=Math.max(1,Math.round(e.byteSize/1024));o.textContent=`${e.width}×${e.height}px · ~${l} KB JPEG`}}_revokeImagePreview(){var e;(e=this.state.image)!=null&&e.previewUrl&&URL.revokeObjectURL(this.state.image.previewUrl)}_clearImage(){this._revokeImagePreview(),this.state.image=null;const e=this._q('[data-role="dropzone-empty"]'),t=this._q('[data-role="image-preview-wrap"]'),a=this._q('[data-role="image-preview"]');e&&(e.hidden=!1),t&&(t.hidden=!0),a&&a.removeAttribute("src"),this._announce("Object image removed.")}async _handleUrlImport(){var s,o;const e=this._q('[data-role="iiif-url-input"]'),t=((s=e==null?void 0:e.value)==null?void 0:s.trim())||"";if(!t){this._showError("Enter a IIIF Manifest URL or direct image URL to import.");return}this._activeImportController&&this._activeImportController.abort();const a=new AbortController;this._activeImportController=a,this._clearError(),this._setStatusLabel("Importing from URL...");try{const l=await Me(t,{signal:a.signal,maxDimension:this.options.maxImageDimension});if(this._destroyed){(o=l.image)!=null&&o.previewUrl&&URL.revokeObjectURL(l.image.previewUrl);return}l.sourceType==="iiif-manifest"&&(this.state.metadata={title:"",date:"",medium:"",provenance:"",dimensions:"",accessionNumber:"",curatorialNotes:"",imageUrl:""});for(const[d,n]of Object.entries(l.metadata||{}))n&&d in this.state.metadata&&(this.state.metadata[d]=n);this._syncMetadataUI(),l.image&&this._setImage(l.image),l.warning&&this._showError("Partial import completed",l.warning),this._setStatusLabel(l.sourceType==="iiif-manifest"?"IIIF Manifest imported.":"Image URL imported."),this._announce("URL import complete."),this._emitChange()}catch(l){if(M(l))return;this._showError((l==null?void 0:l.message)||"Failed to import from URL."),this._setStatusLabel("")}finally{this._activeImportController===a&&(this._activeImportController=null)}}async _loadSampleIiif(){const e=this._q('[data-role="iiif-url-input"]');e&&(e.value=this.options.sampleIiifUrl),await this._handleUrlImport()}_loadSampleObject(){this._clearError(),this.state.metadata={...this.state.metadata,...Re},this._syncMetadataUI(),this._setStatusLabel("Sample Renaissance apothecary jar metadata loaded."),this._announce("Sample museum object metadata loaded."),this._emitChange()}_setGeneratingUI(e,t=null){this.state.isGenerating=e,this.state.generatingCard=t;const a=this._q('[data-action="generate-all"]'),s=this._q('[data-action="cancel-generation"]');a&&(a.disabled=e),s&&(s.hidden=!e);for(const o of this._qa('[data-action="regenerate-card"]')){o.disabled=e;const l=e&&(!t||o.dataset.artifact===t);o.textContent=l?"Working...":"Regenerate"}e||this._updateGenerationProgress({visible:!1})}_updateGenerationProgress({visible:e,label:t="",percent:a=null,indeterminate:s=!1,steps:o={}}){const l=this._q('[data-role="generation-progress"]'),d=this._q('[data-role="progress-label"]'),n=this._q('[data-role="progress-percent"]'),c=this._q('[data-role="progress-bar"]');l&&(l.hidden=!e),e?(d&&(d.textContent=t||"Generating drafts..."),n&&(n.textContent=a!==null?`${a}%`:""),c&&(c.classList.toggle("mlw-progress-indeterminate",!!s),s||(c.style.width=`${Math.max(4,Math.min(100,a??0))}%`))):c&&(c.classList.remove("mlw-progress-indeterminate"),c.style.width="0%");for(const i of I){const u=e&&o[i]||"pending",p=this._q(`[data-progress-step="${i}"]`),m=this._q(`[data-card="${i}"]`),b=this._q(`[data-card-working="${i}"]`);if(p){p.dataset.stepState=u;const f=p.querySelector("[data-step-icon]");u==="done"?(p.className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200",f&&(f.textContent="✓")):u==="working"?(p.className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-teal-400 dark:border-teal-500 bg-teal-100 dark:bg-teal-900/70 text-teal-900 dark:text-teal-100 mlw-generating",f&&(f.textContent="●")):(p.className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-900 text-stone-600 dark:text-stone-400",f&&(f.textContent="○"))}m&&(m.classList.toggle("ring-2",e&&u==="working"),m.classList.toggle("ring-teal-500/70",e&&u==="working"),m.classList.toggle("dark:ring-teal-400/70",e&&u==="working")),b&&(b.hidden=!(e&&u==="working"))}}reset(){if(this._destroyed)return;this._activeGenerationController&&(this._activeGenerationController.abort(),this._activeGenerationController=null),this._activeImportController&&(this._activeImportController.abort(),this._activeImportController=null),this._setGeneratingUI(!1,null),this._clearError(),this._clearImage(),this.state.metadata={title:"",date:"",medium:"",provenance:"",dimensions:"",accessionNumber:"",curatorialNotes:"",imageUrl:""},this.state.outputs={altText:"",extendedDescription:"",galleryLabel:"",familyAudio:""};const e=this._q('[data-role="iiif-url-input"]');e&&(e.value=""),this._syncMetadataUI(),this._syncOutputsUI(),this._setStatusLabel("All fields cleared."),this._announce("All object fields, image, and drafts cleared."),this._emitChange()}cancelGeneration(){this._activeGenerationController&&(this._activeGenerationController.abort(),this._activeGenerationController=null),this._setGeneratingUI(!1,null),this._setStatusLabel("Generation cancelled."),this._announce("Generation cancelled.")}_hasAnyInput(){var e;return(e=this.state.image)!=null&&e.base64?!0:Object.values(this.state.metadata).some(t=>String(t||"").trim().length>0)}async generateAll(){var t,a,s;if(this._destroyed)return null;if(this._clearError(),!this._hasAnyInput())return this._showError("Add an object image or enter curatorial metadata first.",'You can also click "Load sample object" to try the workbench immediately.'),null;this._activeGenerationController&&this._activeGenerationController.abort();const e=new AbortController;this._activeGenerationController=e,this._setGeneratingUI(!0,null),this._setStatusLabel("Generating all 4 drafts..."),this._announce("Generating alt-text, extended description, gallery label, and family audio script.");try{const o=this.getProviderInstance(),l=async()=>{var n,c,i;const d=Object.fromEntries(I.map(u=>[u,"pending"]));for(let u=0;u<I.length;u+=1){const p=I[u];if(e.signal.aborted||this._destroyed)return!1;const m=C.find(y=>y.id===p),b=`Drafting ${(m==null?void 0:m.title)||p} (${u+1}/${I.length})...`;d[p]="working",this._setStatusLabel(b),this._updateGenerationProgress({visible:!0,label:b,percent:Math.round(u/I.length*100),indeterminate:!1,steps:d});const f=F({artifactId:p,metadata:this.state.metadata,readingLevel:this.state.readingLevel,promptOverrides:this.state.prompts,hasImage:!!((n=this.state.image)!=null&&n.base64)}),v=await o.generate({...f,imageBase64:((c=this.state.image)==null?void 0:c.base64)||null,mimeType:((i=this.state.image)==null?void 0:i.mimeType)||null,model:this.getActiveModel(),jsonMode:!1,signal:e.signal});if(e.signal.aborted||this._destroyed)return!1;this.state.outputs[p]=v.text;const x=this._q(`[data-output="${p}"]`);x&&(x.value=v.text),this._updateCardMetrics(p),d[p]="done",this._updateGenerationProgress({visible:!0,label:`${(m==null?void 0:m.title)||p} complete (${u+1}/${I.length})`,percent:Math.round((u+1)/I.length*100),indeterminate:!1,steps:d})}return!0};if(this.state.provider==="ollama"){if(!await l())return null}else{this._updateGenerationProgress({visible:!0,label:`Drafting all 4 sections with ${w[this.state.provider].shortLabel}...`,percent:null,indeterminate:!0,steps:Object.fromEntries(I.map(i=>[i,"working"]))});const{systemPrompt:d,userPrompt:n}=ae({metadata:this.state.metadata,readingLevel:this.state.readingLevel,promptOverrides:this.state.prompts,hasImage:!!((t=this.state.image)!=null&&t.base64)});let c=null;try{const i=await o.generate({systemPrompt:d,userPrompt:n,imageBase64:((a=this.state.image)==null?void 0:a.base64)||null,mimeType:((s=this.state.image)==null?void 0:s.mimeType)||null,model:this.getActiveModel(),jsonMode:!0,signal:e.signal});if(this._destroyed||e.signal.aborted)return null;c=oe(i.text)}catch(i){if((i==null?void 0:i.code)!=="REPEAT_LIMIT")throw i}if(c){for(const i of I)c[i]&&(this.state.outputs[i]=c[i]);this._syncOutputsUI()}else if(!await l())return null}return this._setStatusLabel(`Drafts generated via ${w[this.state.provider].shortLabel}.`),this._announce("All four museum interpretation drafts are ready for curatorial review."),this._emitChange(),{...this.state.outputs}}catch(o){if(M(o)||(o==null?void 0:o.code)==="ABORTED")return null;const l=o instanceof g?o:new g((o==null?void 0:o.message)||"Generation failed.");return this._showError(l.message,l.hint,{showQuickPullVision:l.code==="MODEL_NO_VISION"}),this._setStatusLabel(""),null}finally{this._activeGenerationController===e&&(this._activeGenerationController=null,this._setGeneratingUI(!1,null))}}async generateCard(e){var s,o,l;if(this._destroyed||!I.includes(e))return null;if(this._clearError(),!this._hasAnyInput())return this._showError("Add an object image or enter curatorial metadata first."),null;this._activeGenerationController&&this._activeGenerationController.abort();const t=new AbortController;this._activeGenerationController=t;const a=C.find(d=>d.id===e);this._setGeneratingUI(!0,e),this._setStatusLabel(`Regenerating ${(a==null?void 0:a.title)||e}...`),this._updateGenerationProgress({visible:!0,label:`Regenerating ${(a==null?void 0:a.title)||e}...`,percent:null,indeterminate:!0,steps:Object.fromEntries(I.map(d=>{var n;return[d,d===e?"working":(n=this.state.outputs[d])!=null&&n.trim()?"done":"pending"]}))}),this._announce(`Regenerating ${(a==null?void 0:a.title)||e}.`);try{const d=this.getProviderInstance(),{systemPrompt:n,userPrompt:c}=F({artifactId:e,metadata:this.state.metadata,readingLevel:this.state.readingLevel,promptOverrides:this.state.prompts,hasImage:!!((s=this.state.image)!=null&&s.base64)}),i=await d.generate({systemPrompt:n,userPrompt:c,imageBase64:((o=this.state.image)==null?void 0:o.base64)||null,mimeType:((l=this.state.image)==null?void 0:l.mimeType)||null,model:this.getActiveModel(),signal:t.signal});if(this._destroyed||t.signal.aborted)return null;this.state.outputs[e]=i.text;const u=this._q(`[data-output="${e}"]`);return u&&(u.value=i.text),this._updateCardMetrics(e),this._setStatusLabel(`${(a==null?void 0:a.title)||e} updated.`),this._announce(`${(a==null?void 0:a.title)||e} regenerated.`),this._emitChange(),i.text}catch(d){if(M(d)||(d==null?void 0:d.code)==="ABORTED")return null;const n=d instanceof g?d:new g((d==null?void 0:d.message)||"Regeneration failed.");return this._showError(n.message,n.hint,{showQuickPullVision:n.code==="MODEL_NO_VISION"}),this._setStatusLabel(""),null}finally{this._activeGenerationController===t&&(this._activeGenerationController=null,this._setGeneratingUI(!1,null))}}async _copyArtifact(e,t){const a=this.state.outputs[e]||"";if(!a.trim()){this._setStatusLabel("Nothing to copy yet.");return}if(await W(a)&&t){const o=t.textContent;t.textContent="Copied!",setTimeout(()=>{!this._destroyed&&t&&(t.textContent=o)},1400),this._announce("Copied to clipboard.")}}async _handleExport(e,t){const a={metadata:this.state.metadata,outputs:this.state.outputs,provider:this.state.provider,model:this.getActiveModel(),readingLevel:this.state.readingLevel},s=Z(this.state.metadata.accessionNumber||this.state.metadata.title,"museum-object");try{if(e==="markdown-copy"){const o=H(a);if(await W(o)&&t){const d=t.textContent;t.textContent="Copied!",setTimeout(()=>{!this._destroyed&&t&&(t.textContent=d)},1400)}this._announce("Markdown copied to clipboard.")}else e==="markdown"?(U(H(a),`${s}-labels.md`,"text/markdown;charset=utf-8"),this._announce("Markdown file downloaded.")):e==="csv"?(U(Se(a),`${s}-labels.csv`,"text/csv;charset=utf-8"),this._announce("CSV file downloaded.")):e==="json"?(U(Le(a),`${s}-labels.json`,"application/json;charset=utf-8"),this._announce("JSON file downloaded.")):e==="iiif"&&(U(Ce(a),`${s}-iiif-v3.json`,"application/ld+json;charset=utf-8"),this._announce("IIIF Presentation 3.0 snippet downloaded."))}catch(o){this._showError((o==null?void 0:o.message)||"Export failed.")}}destroy(){var e,t,a,s;if(!this._destroyed){this._destroyed=!0,(e=this._activeGenerationController)==null||e.abort(),(t=this._activeDetectController)==null||t.abort(),(a=this._activeImportController)==null||a.abort(),(s=this._activePullController)==null||s.abort(),this._activeGenerationController=null,this._activeDetectController=null,this._activeImportController=null,this._activePullController=null,this._revokeImagePreview();for(const o of this._cleanups)o();this._cleanups=[],this.container&&(this.container.innerHTML="")}}}typeof document<"u"&&document.documentElement.classList.remove("dark");const qe=new De("#workbench-app",{defaultProvider:"ollama",readingLevel:"general",autoDetectOllama:!0,showThemeToggle:!0});window.__didacticWorkbench=qe;
