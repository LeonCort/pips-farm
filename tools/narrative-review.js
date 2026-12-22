// Phase 9. Compare shipped dialogue with the same rehearsal on both revisions.
// Only run trusted local game sources. A VM supplies browser globals, not a sandbox.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const git=(...args)=>require('node:child_process').execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
function sources(ref){
  return ['story','voices','quests','days'].map(name=>{
    const file='src/isle/terrain-'+name+'.js';
    return ref?git('show',ref+':'+file):fs.readFileSync(path.join(root,file),'utf8');
  });
}
function transcript(files){
  const game=vm.createContext({URLSearchParams});
  for(const src of files)vm.runInContext(src,game);
  const {islandTale,islandConversation,dayCard}=game;
  const {favours,fairs,sides,voices}=vm.runInContext('({favours:islandFavours,fairs:islandGatherings,sides:islandSideQuests,voices:islandVoices})',game);
  const rows=new Map(),actors=Object.keys(voices);
  function card(key,job){
    const c=dayCard(job),d=c.direction;
    const lines=c.lines.map((line,i)=>{
      const actor=d?.speakers?.[i]||job.actor;
      const cue=[d?.mode,d?.moods?.[i]].filter(Boolean).join('/');
      return (voices[actor]?.name||c.speaker)+(cue?' ['+cue+']':'')+' '+line;
    });
    if(rows.has(key))throw Error('Duplicate scene '+key);
    rows.set(key,lines.join('\n'));
  }
  function setup(lesson=4){
    const wallet={day:5,lesson,coins:0},bag={},owned=new Set(),t=islandTale(wallet,bag,owned);
    const visit=(key,who,offer)=>card(key,islandConversation(t,who,{wallet,offer,leadScene:()=>[],favourScene:()=>[],
      guidance:()=>t.stage().tip||'',toolHint:()=>''}));
    return {t,bag,owned,visit};
  }
  for(const lesson of [1,2,3]){
    const book=game.islandChapters({})[lesson];
    for(const [step,row] of book.entries()){
      const variants=row.id==='route'?['west','east']:['base'];
      if(['rod','net','shopIntro','shop'].includes(row.key))variants.push('owned');
      if(row.kind==='fire')variants.push('partial','carry');
      if(['fish','bug'].includes(row.kind))variants.push('partial','bench','owned');
      if(['grow','sow'].includes(row.kind))variants.push('dig','sow');
      if(row.kind==='apple')for(let n=1;n<row.count;n++)variants.push(n);
      for(const variant of variants){
        const {t,bag,owned,visit}=setup(lesson),key=lesson+'/'+row.key+'/'+variant;
        Object.assign(t.state,{step,first:variant==='east'?'east':'west'});
        if(variant==='owned'){owned.add('rod');owned.add('net');t.hints.shopped=()=>true;}
        if(variant==='partial')bag.wood=1;
        if(variant==='bench'||variant==='carry')Object.assign(bag,{wood:5,stone:2});
        if(variant==='carry')Object.assign(t.state.hearth,{wood:2,stone:1});
        if(variant==='dig'||variant==='sow')t.hints.site=()=>variant;
        if(typeof variant==='number')bag.apple=variant;
        const job=t.stage();
        if(job.lines)card(key,job);
        if(job.after)card(key+'/after',{actor:job.after.actor,lines:[job.after.line]});
        if(job.id==='work')for(const who of actors)visit(key+'/'+who,who);
      }
    }
  }
  for(const [slot,list] of favours.entries())for(const f of list)for(const actor of f.actors){
    const states=Array.from({length:f.count+1},(_,n)=>n);
    if(f.kind==='shell')states.push('empty');
    if(f.kind==='grow')states.push('dig','sow');
    if(f.kind==='seed')states.push('tree');
    for(const state of states)for(const who of actors){
      const {t,bag,visit}=setup(),n=typeof state==='number'?state:0;
      const offer={slot,actor,kind:f.kind,count:f.count,pay:slot?8:4,progress:slot?n:0,done:false};
      if(!slot)bag[f.kind]=n;
      t.state.offers[slot]=offer;t.state.pin=slot;
      t.hints.beachEmpty=()=>state==='empty';
      if(typeof state==='string')t.hints.site=()=>state;
      const key=['wish',f.kind,actor,state,who].join('/');
      visit(key,who,t.offerFor(who));
      if(who===actor)visit(key+'/inside',who);
    }
  }
  for(const q of sides)for(const job of q.steps){
    if(job.lines)card(job.key,job);
    if(job.id==='work')for(let n=0;n<job.count;n++){
      const {t,bag,visit}=setup();
      t.state.side={id:q.id,key:job.key};bag[job.kind]=n;
      for(const who of actors)visit(job.key+'/'+n+'/'+who,who);
    }
  }
  for(const g of fairs)for(const state of ['invite','found','hint','finish']){
    const {t,bag}=setup(),key=g.id+'/'+state;
    if(state==='found'||state==='finish')bag[g.item]=1;
    if(state==='hint'||state==='finish')t.state.gathering=g.id;
    card(key,t.gathering('host',g.season));
    if(state==='hint')for(const who of ['west','east'])rows.set(key+'/'+who,t.chat(who));
  }
  for(const who of actors){
    for(const lesson of [0,1,2,3,4]){
      const {t}=setup(lesson||1);
      const count=vm.runInContext('islandSmallTalk',game)[who][lesson]?.length||0;
      for(let i=0;i<count;i++)rows.set('visit/'+who+'/'+lesson+'/'+i,t.chat(who,!lesson));
    }
    for(const event of ['rain','evening',...Object.keys(voices[who].memories)]){
      const {t}=setup();
      if(voices[who].memories[event]){t.state.receipts.push(event);t.state.earnedDay={[event]:4};}
      rows.set('visit/'+who+'/'+event,t.visit(who,false,{[event]:true}).text);
    }
  }
  return rows;
}
function changes(before,after){
  return [...new Set([...before.keys(),...after.keys()])].filter(k=>before.get(k)!==after.get(k));
}
module.exports={sources,transcript,changes};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&(args.length!==2||args[0]!=='--base'))throw Error('Usage: node tools/narrative-review.js [--base ref]');
  const base=git('merge-base',args[1]||'origin/main','HEAD');
  const before=transcript(sources(base)),after=transcript(sources()),keys=changes(before,after);
  console.log(keys.length?keys.length+' changed scenes':'No narrative change in sampled scenes');
  for(const key of keys){
    console.log('\n'+key);
    for(const [rows,prefix] of [[before,'- '],[after,'+ ']])if(rows.has(key)){
      for(const line of rows.get(key).split('\n'))console.log(prefix+line);
    }
  }
  console.log('Check runtime letters, HUD, tool prompts and staging separately if edited. See docs/NARRATIVE.md.');
  for(const [key,text] of after)if(!text?.trim()||/[{}]|\b(undefined|NaN)\b/.test(text))throw Error('Broken dialogue: '+key+' '+text);
}
