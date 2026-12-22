// First Morning equipment portraits and discovery sources. One picture per
// tool in the pack, practice tray and album. IDs never encode unlock order.
function morningGlyph(body){
  return '<svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="#63422e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}
function morningTierArt(kind,level){
  const main=['#c48349','#219b99','#ffc732'][level],trim=['#da5838','#df5945','#bd3751'][level],
    metal=['#e5af6c','#9fc5cc','#ffcc49'][level];
  const grip='<path d="M8 48L32 24" stroke-width="8"/><path d="M8 48L32 24" stroke="'+main+'" stroke-width="4"/>';
  const jewel=level===2?'<path fill="#fff393" d="M11 4L13 10L19 12L13 14L11 20L9 14L3 12L9 10Z" stroke-width="1.6"/>':'';
  if(kind==='net')return morningGlyph(grip+
    '<path fill="#dcf3e7" d="M21 17L52 17Q50 44 41 47Q28 48 21 17Z"/><path stroke="#4a8d89" stroke-width="1.4" d="M24 24L45 44M31 22L49 37M40 23L50 31M51 24L33 42M43 23L28 36M34 22L25 30"/><ellipse cx="36" cy="16" rx="16" ry="9" fill="#795141" stroke-width="6"/><ellipse cx="36" cy="16" rx="16" ry="9" fill="#81b5be" stroke="'+(level?main:trim)+'" stroke-width="3.6"/>'+jewel);
  if(kind==='can')return morningGlyph('<path stroke-width="5" d="M16 24Q1 14 6 32Q8 38 16 37M18 22Q20 0 34 12L38 23"/><path d="M34 35L47 20L51 25L37 45Z" fill="'+main+'"/><path d="M14 21Q26 17 38 21V45Q26 51 14 45Z" fill="'+main+'"/><ellipse cx="26" cy="21" rx="12" ry="3" fill="#925e36"/><path d="M19 28V40" stroke="#fff1bc" stroke-width="3"/><path d="M44 21L48 15L55 24L50 28Z" fill="'+metal+'"/>'+jewel);
  if(kind==='shovel')return morningGlyph('<path d="M26 31L43 14" stroke-width="8"/><path d="M26 31L43 14" stroke="'+main+'" stroke-width="4"/><path d="M6 50Q1 32 15 26L30 41Q25 54 6 50Z" fill="'+metal+'"/><path d="M12 43L20 35" stroke="#fff3cd"/><path d="M32 17Q29 8 40 4L52 16Q46 27 38 23Z" fill="'+trim+'"/><path fill="#fff2d6" d="M37 14L40 10L46 16L42 19Z"/>'+jewel);
  return morningGlyph('<path d="M7 48Q18 10 42 5L47 36" stroke-width="2"/><path d="M7 48Q18 10 42 5" stroke-width="7"/><path d="M7 48Q18 10 42 5" stroke="'+main+'" stroke-width="4"/><ellipse cx="47" cy="36" rx="5" ry="8" fill="#fff5c9"/><path d="M42 36H52" stroke="'+trim+'" stroke-width="5"/>'+(level?'<circle cx="20" cy="38" r="7" fill="'+metal+'"/><circle cx="20" cy="38" r="2" fill="#fff6c1"/>':'')+jewel);
}
function morningSkyArt(id){
  const gold=id==='gold';
  if(id==='star'||id==='bamboo'){
    return morningGlyph('<path d="M10 48L33 19" stroke-width="9"/><path d="M10 48L33 19" stroke="'+(id==='star'?'#9566cc':'#86bc36')+'" stroke-width="5"/>'+
      (id==='star'?'<path fill="#ffce3c" d="M33 3L39 15L52 17L42 26L45 40L33 33L20 40L23 26L13 17L27 15Z"/><circle cx="33" cy="22" r="4" fill="#fff6a0"/>':
        '<path fill="#79c73e" d="M26 29Q7 24 16 6Q30 11 26 29Q44 16 53 27Q40 41 26 29Z"/><path fill="#ffda54" d="M29 24Q27 10 42 5Q47 21 29 24Z"/><path stroke="#fff394" d="M13 38L19 43M19 31L24 35"/>'));
  }
  const fork='M28 48V29L13 16V7M28 29L43 16V7';
  return morningGlyph('<path d="'+fork+'" stroke-width="12"/><path d="'+fork+'" stroke-width="7" stroke="'+(gold?'#ffbf2c':'#cb7d3e')+'"/><path d="M13 9L28 15L43 9M9 10H17M39 10H47" stroke-width="4" stroke="'+(gold?'#138b92':'#d84438')+'"/><circle cx="28" cy="15" r="4" fill="#ffe57c"/>'+(gold?'<path fill="#fff08c" d="M28 21L35 28L28 35L21 28Z"/>':''));
}
function morningSupplyArt(id){
  if(id==='star')return morningGlyph('<path fill="#ffcc32" d="M28 4L35 20L52 22L39 34L42 51L28 43L12 51L16 34L4 22L21 20Z"/>');
  if(id==='vine')return morningGlyph('<path stroke="#4c9340" stroke-width="6" d="M38 40C2 57 4 14 29 18S43 42 25 36S24 25 28 27"/><path fill="#9dd434" d="M28 18Q27 4 49 6Q46 23 28 18Z"/>');
  if(id==='gold'||id==='iron'||id==='stone')return morningGlyph('<path fill="'+({gold:'#ffbc29',iron:'#7095ac',stone:'#b0adb0'})[id]+'" d="M6 36L12 19L29 10L43 17L51 37L35 46L15 43Z"/><path d="M12 19L27 27L43 17M27 27L35 46"/><path d="M19 19L29 14" stroke="#fff5c9"/>');
  if(id==='branch')return morningGlyph('<path d="M8 45L42 14M27 28L22 11" stroke-width="9"/><path d="M8 45L42 14M27 28L22 11" stroke="#d5974e" stroke-width="4"/><path fill="#91d33a" d="M33 22Q29 5 51 6Q49 22 33 22Z"/>');
  return morningGlyph('<g transform="rotate(-32 28 28)"><path d="M12 15H43Q56 28 43 41H12Z" fill="'+({softwood:'#f6c27a',hardwood:'#985333',wood:'#ce8038'})[id]+'"/><ellipse cx="13" cy="28" rx="9" ry="13" fill="#ffe09b"/><ellipse cx="13" cy="28" rx="4" ry="7"/><path d="M26 21H40M30 33H44"/></g>');
}
// Tier-specific benefits are illustrated in the specimen pane. The equipment
// list is separate from recipes so undecided costs never become free crafts.
function morningEquipment(icons){
  const list=[];
  const crossing=morningGlyph('<path d="M4 35Q10 30 16 35T28 35T40 35T52 35M4 45Q10 40 16 45T28 45T40 45T52 45" stroke="#268fa4" stroke-width="5"/><path d="M6 24Q26 -6 49 24L39 23M49 24L48 14" stroke="#287964" stroke-width="5"/>');
  const ascent=morningGlyph('<path d="M4 48V36H20V22H36V9H52V48Z" fill="#d29552"/><path d="M7 25L24 8H13M24 8V19" stroke="#237c64" stroke-width="5"/>');
  const balloon=morningGlyph('<ellipse cx="28" cy="18" rx="15" ry="16" fill="#f35a41"/><path d="M21 13L24 9" stroke="#fff9d8"/><path d="M28 34V40"/><path d="M18 40H38V53H18Z" fill="#ffd659"/>');
  function add(id,name,art,action,amount,previous){
    list.push({id,name,art,action,amount,previous});
  }
  for(const [kind,name,action] of [['rod','Fiskespö','fish'],['net','Håv','bug'],['shovel','Spade','rock'],['can','Vattenkanna','flower']]){
    let previous;
    for(let i=0;i<3;i++){
      const id=!i?kind:kind+(i===2?'.gold':kind==='rod'?'.reel':'.iron');
      add(id,name+' '+(i+1),morningTierArt(kind,i),icons[action],kind==='can'?morningTools.can[i].beds:i+1,previous);previous=id;
    }
  }
  for(const [id,spec] of Object.entries(morningTools.axe))
    add('axe.'+id,spec.label,morningAxeIcon(id),spec.fell?icons.tree:morningSupplyArt(spec.yield[0]),spec.fell||1,id==='gold'?'axe.iron':id==='twig'?null:'axe.twig');
  for(const id of ['wood','gold'])add('sling.'+id,id==='gold'?'Guldslunga':'Träslunga',morningSkyArt(id),balloon,id==='gold'?2:1,id==='gold'?'sling.wood':null);
  add('pole','Stav',icons.pole,crossing);
  add('ladder','Stege',icons.ladder||morningRouteIcon('wood'),ascent);
  for(const [id,[name]] of Object.entries(morningRails))add('ladder.'+id,name,morningRouteIcon(id),ascent,null,'ladder');
  for(const id of ['star','bamboo'])add('wand.'+id,id==='star'?'Stjärnstav':'Bambustav',morningSkyArt(id),closetIcon('top'),8);
  return list;
}
