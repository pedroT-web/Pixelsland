import Phaser from 'phaser';
import items from '../data/items.json';
import biomes from '../data/biomes.json';
import enemies from '../data/enemies.json';
import config from '../data/config.json';
import {applyDamage,biomeAt,canMine,hitEnemy,makeTile,randomAt,terrainHeight,tickSurvival} from './mechanics.js';
import {createPixelTextures} from './sprites.js';

const SIZE=config.tileSize,RANGE_X=config.viewDistance.x,RANGE_Y=config.viewDistance.y;
const PROP_TEXTURES={wood:'prop-tree',berry:'prop-berries',fiber:'prop-fiber',campfire:'prop-campfire-a'};
const PROP_SIZES={wood:[30,42],berry:[24,24],fiber:[24,24],campfire:[24,24]};

export default class GameScene extends Phaser.Scene{
 constructor({getState,setState,getTool}){
  super('island');this.getState=getState;this.setState=setState;this.getTool=getTool;
  this.blocks=new Map();this.enemies=[];this.region='';this.mood='';this.stateClock=0;this.dayClock=0;this.lastAttack=0;
 }
 create(){
  createPixelTextures(this);
  this.cameras.main.setZoom(1.7);
  const saved=this.getState();
  this.player=this.add.sprite(saved.x,saved.y,'hero-idle').setOrigin(.5,.82).setDisplaySize(22,28).setDepth(4);
  this.physics.add.existing(this.player);this.player.body.setSize(10,12);this.player.body.setOffset(3,4);
  this.player.body.setCollideWorldBounds(false);this.player.body.setGravityY(560);
  this.terrain=this.physics.add.staticGroup();this.physics.add.collider(this.player,this.terrain);
  this.keys=this.input.keyboard.addKeys('A,D,W,SPACE,LEFT,RIGHT,UP');
  this.cameras.main.startFollow(this.player,true,.12,.12);
  this.input.on('pointerdown',pointer=>this.act(pointer));
  this.physics.world.setBounds(-100000,-100000,200000,200000);this.refresh();
 }
 key(x,y){return`${x},${y}`;}
 ensureTile(x,y,forcedId=null){
  const key=this.key(x,y);if(this.blocks.has(key))return this.blocks.get(key);
  const state=this.getState(),surface=terrainHeight(state.seed,x);
  let id=forcedId||state.placed?.[key]||makeTile(state.seed,x,y),prop=id==='campfire';
  if(!id&&y===surface-1){
   const chance=randomAt(state.seed,x,902),biome=biomeAt(state.seed,x);
   if((biome==='bosque'||biome==='pradaria')&&chance<.10){id='wood';prop=true;}
   else if(chance>=.10&&chance<.14){id='berry';prop=true;}
   else if(chance>=.14&&chance<.19){id='fiber';prop=true;}
  }
  if(!id){this.blocks.set(key,null);return null;}
  const item=items.find(entry=>entry.id===id);if(!item)return null;
  let sprite;
  if(prop){
   const texture=PROP_TEXTURES[id],size=PROP_SIZES[id]||[SIZE,SIZE];
   sprite=this.add.sprite(x*SIZE+SIZE/2,(y+1)*SIZE,texture).setOrigin(.5,1).setDisplaySize(...size).setDepth(2);
   if(id==='campfire')sprite.play('fire-flicker');
  }else{
   sprite=this.add.image(x*SIZE+SIZE/2,y*SIZE+SIZE/2,`tile-${id}`).setDisplaySize(SIZE,SIZE).setDepth(1);
  }
  sprite.tile={id,x,y,prop};
  // StaticPhysicsGroup.add creates and registers a StaticBody sized to this sprite.
  if(!prop&&item.solid)this.terrain.add(sprite);
  this.blocks.set(key,sprite);return sprite;
 }
 refresh(){
  const tileX=Math.floor(this.player.x/SIZE),tileY=Math.floor(this.player.y/SIZE);
  const region=`${Math.floor(tileX/8)},${Math.floor(tileY/8)}`;if(region===this.region)return;
  this.region=region;const keep=new Set();
  for(let x=tileX-RANGE_X;x<=tileX+RANGE_X;x++)for(let y=tileY-RANGE_Y;y<=tileY+RANGE_Y;y++){
   const key=this.key(x,y);keep.add(key);this.ensureTile(x,y);
  }
  for(const[key,sprite]of this.blocks)if(!keep.has(key)){
   if(sprite){if(sprite.tile.prop||!items.find(item=>item.id===sprite.tile.id)?.solid)sprite.destroy();else this.terrain.remove(sprite,true,true);}
   this.blocks.delete(key);
  }
 }
 showBreak(sprite,id){
  const bounds=sprite.getBounds(),crack=this.add.image(bounds.centerX,bounds.centerY,'break-cracks').setDisplaySize(bounds.width,bounds.height).setDepth(sprite.depth+1);
  const color=items.find(item=>item.id===id)?.color||'#b5bdc4';
  for(let i=0;i<6;i++){
   const chip=this.add.image(bounds.centerX,bounds.centerY,'pixel-chip').setTint(Number.parseInt(color.slice(1),16)).setScale(.8+(i%3)*.35).setDepth(sprite.depth+2);
   this.tweens.add({targets:chip,x:chip.x+(i-2.5)*5,y:chip.y-8-(i%3)*4,angle:(i-2)*38,alpha:0,duration:260,ease:'Quad.easeOut',onComplete:()=>chip.destroy()});
  }
  this.tweens.add({targets:sprite,alpha:0,scaleX:sprite.scaleX*.72,scaleY:sprite.scaleY*.72,angle:8,duration:180,ease:'Back.In',onComplete:()=>sprite.destroy()});
  this.tweens.add({targets:crack,alpha:0,duration:180,onComplete:()=>crack.destroy()});
 }
 act(pointer){
  if(this.getState().hp<=0)return;
  const point=this.cameras.main.getWorldPoint(pointer.x,pointer.y),x=Math.floor(point.x/SIZE),y=Math.floor(point.y/SIZE);
  if(Math.hypot(x*SIZE-this.player.x,y*SIZE-this.player.y)>SIZE*5)return;
  const state=this.getState(),tool=this.getTool();let key=this.key(x,y),target=this.blocks.get(key);
  if(!target)for(const[candidateKey,candidate]of this.blocks){
   if(candidate?.tile.prop&&candidate.getBounds().contains(point.x,point.y)){key=candidateKey;target=candidate;break;}
  }
  if(tool==='build'||tool==='build-campfire'){
   const id=tool==='build-campfire'?'campfire':'shelter';if(!state.inventory[id]||target)return;
   this.setState(current=>({...current,inventory:{...current.inventory,[id]:current.inventory[id]-1},placed:{...current.placed,[key]:id}}));
   this.blocks.delete(key);this.ensureTile(x,y,id);return;
  }
  if(tool==='attack'){
   if(this.time.now-this.lastAttack<350)return;this.lastAttack=this.time.now;
   const enemy=this.enemies.find(entry=>entry.active&&Phaser.Math.Distance.Between(entry.x,entry.y,this.player.x,this.player.y)<72);
   if(enemy){const hit=hitEnemy(enemy.hp,state.inventory.spear?2:1);enemy.hp=hit.hp;if(hit.defeated){enemy.active=false;enemy.body.enable=false;this.showBreak(enemy,'enemy');this.setState(current=>({...current,defeated:current.defeated+1,inventory:{...current.inventory,berry:(current.inventory.berry||0)+1}}));}}
   return;
  }
  if(!target?.tile)return;
  const id=target.tile.id;if(!canMine(id,state.inventory))return;
  this.setState(current=>({...current,inventory:{...current.inventory,[id]:(current.inventory[id]||0)+1},placed:Object.prototype.hasOwnProperty.call(current.placed,key)?Object.fromEntries(Object.entries(current.placed).filter(([placedKey])=>placedKey!==key)):current.placed}));
  if(!target.tile.prop&&items.find(item=>item.id===id)?.solid)this.terrain.remove(target,false,false);
  this.blocks.set(key,null);this.showBreak(target,id);
 }
 spawnEnemy(dayNumber=this.getState().day){
  const state=this.getState(),kind=enemies[0];
  if(dayNumber<2||this.enemies.filter(enemy=>enemy.active).length>=config.maxEnemies||randomAt(state.seed,dayNumber,this.enemies.length)>.45)return;
  const direction=randomAt(state.seed,this.enemies.length,dayNumber)>.5?1:-1;
  const x=this.player.x+direction*(260+randomAt(state.seed,dayNumber+7)*180),y=(terrainHeight(state.seed,Math.floor(x/SIZE))-1)*SIZE;
  const enemy=this.add.sprite(x,y,'enemy-a').setDepth(3);this.physics.add.existing(enemy);enemy.body.setAllowGravity(false);
  enemy.hp=kind.hp;enemy.damage=kind.damage;enemy.speed=kind.speed;enemy.attackClock=0;enemy.play('enemy-float');this.enemies.push(enemy);
 }
 update(_,delta){
  const state=this.getState();if(state.hp<=0){this.player.body.setVelocity(0,0);return;}
  const keys=this.keys,body=this.player.body,left=keys.A.isDown||keys.LEFT.isDown,right=keys.D.isDown||keys.RIGHT.isDown,jump=keys.W.isDown||keys.UP.isDown||keys.SPACE.isDown;
  body.setVelocityX(left?-165:right?165:0);if(jump&&body.blocked.down)body.setVelocityY(-320);
  this.player.setFlipX(left);if(left||right)this.player.anims.play('hero-walk',true);else{this.player.anims.stop();this.player.setTexture('hero-idle');}
  this.stateClock+=delta;this.dayClock+=delta;
  if(this.dayClock>=config.dayLengthMs){this.dayClock-=config.dayLengthMs;const nextDay=state.day+1;this.setState(current=>({...current,day:nextDay}));this.spawnEnemy(nextDay);}
  if(this.stateClock>=1000){const seconds=this.stateClock/1000;this.stateClock=0;this.setState(current=>tickSurvival({...current,x:this.player.x,y:this.player.y},seconds));}
  this.refresh();
  const biome=biomes.find(entry=>entry.id===biomeAt(state.seed,Math.floor(this.player.x/SIZE))),night=this.dayClock>config.dayLengthMs*2/3,mood=`${biome?.id}-${night}`;
  if(mood!==this.mood){this.mood=mood;this.cameras.main.setBackgroundColor(night?'#25314f':biome?.color||'#90c9d0');}
  for(const enemy of this.enemies)if(enemy.active){enemy.x+=Math.sign(this.player.x-enemy.x)*enemy.speed*delta/1000;enemy.attackClock+=delta;if(Math.abs(this.player.x-enemy.x)<19&&Math.abs(this.player.y-enemy.y)<30&&enemy.attackClock>=550){enemy.attackClock=0;this.setState(current=>applyDamage(current,enemy.damage));}}
 }
}
