import {describe,it,expect} from 'vitest';
import request from 'supertest';
import {createApp} from '../server/index.js';
describe('API Express',()=>{
 it('expõe saúde e indica IA opcional desligada',async()=>{const res=await request(createApp({apiKey:''})).get('/api/health');expect(res.status).toBe(200);expect(res.body).toEqual({ok:true,geminiAvailable:false});expect(res.headers['x-content-type-options']).toBe('nosniff');});
 it('valida seed, bioma e dia',async()=>{const app=createApp({apiKey:''});expect((await request(app).post('/api/story').send({seed:'x',biome:'vulcão',day:1})).status).toBe(400);expect((await request(app).post('/api/story').send({seed:'x',biome:'bosque',day:0})).status).toBe(400);});
 it('funciona sem chave Gemini e chama um gerador opcional injetado',async()=>{expect((await request(createApp({apiKey:''})).post('/api/story').send({seed:'x',biome:'bosque',day:1})).status).toBe(503);const app=createApp({apiKey:'test',generateStory:async()=> 'Uma luz surge no bosque.'});const res=await request(app).post('/api/story').send({seed:'x',biome:'bosque',day:1});expect(res.status).toBe(200);expect(res.body.story).toContain('luz');});
 it('responde JSON inválido sem expor stack trace',async()=>{const res=await request(createApp({apiKey:''})).post('/api/story').set('Content-Type','application/json').send('{');expect(res.status).toBe(400);expect(res.body.error).toBe('JSON inválido.');});
});
