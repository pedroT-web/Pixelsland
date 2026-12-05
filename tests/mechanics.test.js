import {describe,it,expect} from 'vitest';
import {addItem,applyDamage,biomeAt,canMine,canCraft,craft,eatBerry,exportSave,hitEnemy,makeTile,newGame,randomAt,readSave,terrainHeight,tickSurvival,validateSave,writeSave} from '../src/game/mechanics.js';
const recipe={cost:{wood:2,stone:1},gives:{pickaxe:1}};
function memoryStorage(){const data=new Map();return{getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};}
describe('mecânicas do mundo',()=>{
 it('gera terreno e coordenadas de forma determinística por seed',()=>{expect(Array.from({length:40},(_,x)=>terrainHeight('abc',x))).toEqual(Array.from({length:40},(_,x)=>terrainHeight('abc',x)));expect(randomAt('abc',4,8)).toBe(randomAt('abc',4,8));expect(randomAt('abc',4,8)).not.toBe(randomAt('xyz',4,8));});
 it('gateia minérios pela picareta',()=>{expect(canMine('stone',{})).toBe(true);expect(canMine('copper',{})).toBe(false);expect(canMine('crystal',{pickaxe:1})).toBe(true);});
it('gera blocos, os quatro biomas e ruínas por seed',()=>{expect(['grass','moss','dirt','stone','copper','crystal','ruin',null]).toContain(makeTile('abc',2,15));expect(['bosque','pradaria','pedregal','charco']).toContain(biomeAt('abc',20));expect(new Set(Array.from({length:2048},(_,x)=>biomeAt('abc',x))).size).toBe(4);expect(Array.from({length:1024},(_,x)=>makeTile('abc',x,terrainHeight('abc',x))).includes('ruin')).toBe(true);});
 it('adiciona itens e fabrica apenas se houver materiais',()=>{const bag=addItem({wood:2,stone:1},'berry',3);expect(bag.berry).toBe(3);expect(canCraft(bag,recipe)).toBe(true);expect(craft(bag,recipe)).toMatchObject({wood:0,stone:0,pickaxe:1});const poor={wood:1};expect(craft(poor,recipe)).toBe(poor);});
 it('valida, persiste, recupera cópia de segurança e exporta salvamentos',()=>{const storage=memoryStorage(),first=newGame('seed'),second={...first,day:2};expect(validateSave(first).ok).toBe(true);expect(writeSave(storage,first)).toBe(true);expect(writeSave(storage,second)).toBe(true);storage.setItem('pixel-island-save-v1','{broken');expect(readSave(storage).day).toBe(1);expect(JSON.parse(exportSave(second)).day).toBe(2);});
 it('rejeita valores inválidos e construção não permitida',()=>{const bad={...newGame('seed'),hp:140};expect(validateSave(bad).ok).toBe(false);const badBlock={...newGame('seed'),placed:{'1,2':'unknown'}};expect(validateSave(badBlock).ok).toBe(false);});
});

describe('sobrevivência e combate',()=>{
 it('reduz a fome e causa dano de inanição após zerar',()=>{const tired={...newGame('seed'),hunger:0.02};const next=tickSurvival(tired,2);expect(next.hunger).toBe(0);expect(next.hp).toBeCloseTo(99.14,2);expect(tickSurvival({...newGame('seed'),hunger:100},2).hp).toBe(100);});
 it('consome fruta, reduz estoque e recupera fome até o limite',()=>{const state={...newGame('seed'),hunger:80,inventory:{...newGame('seed').inventory,berry:2}};expect(eatBerry(state)).toMatchObject({hunger:100,inventory:{berry:1}});const empty={...state,inventory:{...state.inventory,berry:0}};expect(eatBerry(empty)).toBe(empty);});
it('aplica dano sem vida negativa e encerra inimigo quando o golpe o derrota',()=>{expect(applyDamage({...newGame('seed'),hp:3},8).hp).toBe(0);expect(hitEnemy(2,1)).toEqual({hp:1,defeated:false});expect(hitEnemy(2,2)).toEqual({hp:0,defeated:true});});
});

