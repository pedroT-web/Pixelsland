import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
const BIOMES=new Set(['bosque','pradaria','pedregal','charco']);
export function createApp({apiKey=process.env.GEMINI_API_KEY,generateStory,clientOrigin=process.env.CLIENT_ORIGIN||'http://localhost:5173'}={}){
 const app=express();app.disable('x-powered-by');app.use(helmet());app.use(cors({origin:clientOrigin}));app.use(express.json({limit:'8kb',strict:true}));
 app.get('/api/health',(_req,res)=>res.json({ok:true,geminiAvailable:Boolean(apiKey||generateStory)}));
 app.post('/api/story',async(req,res)=>{
  const body=req.body;if(!body||typeof body!=='object'||Array.isArray(body))return res.status(400).json({error:'Corpo inválido.'});
  const {seed,biome,day}=body;if(typeof seed!=='string'||seed.trim().length<1||seed.length>32||typeof biome!=='string'||!BIOMES.has(biome)||!Number.isInteger(day)||day<1||day>9999)return res.status(400).json({error:'Entrada inválida.'});
  if(!apiKey&&!generateStory)return res.status(503).json({error:'Narrativas opcionais estão desativadas.'});
  try{let story;if(generateStory)story=await generateStory({seed:seed.trim(),biome,day});else{const{GoogleGenAI}=await import('@google/genai');const ai=new GoogleGenAI({apiKey});const result=await ai.interactions.create({model:process.env.GEMINI_MODEL||'gemini-3.8-flash',input:`Crie em português uma missão curta e original para um jogo de sobrevivência. Seed ${seed.trim()}, bioma ${biome}, dia ${day}. Retorne título e descrição em até 60 palavras.`});story=result.output_text;}if(typeof story!=='string'||!story.trim())return res.status(502).json({error:'A IA não retornou uma narrativa válida.'});return res.json({story:story.trim().slice(0,1200)});}
  catch{return res.status(502).json({error:'Não foi possível gerar uma narrativa agora.'});}
 });
 app.use((err,_req,res,_next)=>{if(err instanceof SyntaxError&&'body'in err)return res.status(400).json({error:'JSON inválido.'});if(err?.type==='entity.too.large')return res.status(413).json({error:'Corpo muito grande.'});return res.status(500).json({error:'Erro interno.'});});
 return app;
}
if(process.env.NODE_ENV!=='test'){const port=Number(process.env.PORT)||3001;createApp().listen(port,()=>console.log(`Pixel Island API em http://localhost:${port}`));}
