function islandShorePlan(deck) {
  const debris = [
    [['brush',49,-23],['branch',50.2,-24],['rock',51,-22.2],['brush',51.6,-24.9],['log',52.8,-23.6],['brush',52.4,-21.5],['stone',53.6,-22.5]],
    [['branch',50,-26.4],['rock',52,-26.8],['brush',51.2,-25.9]],
    [['log',55.2,-20.3],['stone',56.6,-21.5],['brush',54.1,-19.8]]
  ];
  const steps = [
    [['Sätt pålar',51.8,-24],['Fäst bärlinor',52,-22.8],['Lägg golv',52.8,-22.1],['Res stommen',52,-23],['Lägg tak',51.5,-23]],
    [['Förläng däcket',2.8,2.7],['Sätt räcken',3.65,2.4],['Spänn segelduk',1.8,3.2]],
    [['Slå ned pålar',4.35,-.65],['Lägg bryggan',4.65,0],['Montera räcken',4.55,.72],['Inred',4,0]]
  ];
  const stakes = [[[-2,1.5],[-2,4.35],[4,4.35],[4,1.5]],[[5,4.35],[5,-3.8],[2.5,-3.8]],[[8,-1],[8,1]]];
  function jobs(s,day) {
    if(s.level===3) {
      const [x,z]=deck.point(7.5,-.56);
      return s.caught===day?[]:[{job:'fish',x,z,bobber:deck.point(7.5,-2.05)}];
    }
    const blocked=debris[s.level].map(([kind,x,z],i)=>{
      const key=s.level+'-'+i, hits=s.hits[key]||0;
      const [tool,total]=({branch:['axe',2],rock:['pick',3],log:['axe',4]})[kind]||['hand',1];
      return {job:'salvage',key,kind,x,z,tool,total,hits};
    }).filter(n=>n.hits<n.total);
    if(blocked.length)return blocked;
    const [label,u,v]=steps[s.level][s.work];
    const [x,z]=s.level?deck.point(u,v):[u,v];
    return [{job:'construct',label,x,z,edge:!s.level&&s.work===steps[0].length-1,kit:s.work===0}];
  }
  function finish(s,n,day) {
    if(n.job==='fish')s.caught=day;
    else if(n.job==='salvage')s.hits[n.key]=n.hits+1;
    else if(++s.work===steps[s.level].length){s.work=0;s.level++;}
  }
  return {jobs,finish,stakes,steps,debris};
}

function brookStrokes(i){
  if(i>=24)return campLinks[i-24].steps;
  if(i>=10)return farmSites[i-10].steps;
  if(i===3)return ['Gräv','Kanta','Så','Vattna'].flatMap((label,k)=>Array([9,4,3,3][k]).fill(label));
  return [
    ['Lägg sten','Stapla ved','Tänd'],
    ['Såga','Res ben','Fäst skivan','Spika'],
    ['Forma skaft','Fäst blad'],
    [],
    ['Mät','Slå stolpar','Sätt plank','Sätt plank','Bygg grind','Öppna'],
    ['Förankra','Bär in virke','Bygg golv','Res stolpar','Spänn duk','Inred'],
    ['Slipa','Förstärk','Fäst blad'],
    Array(3).fill(['Slå pålar','Lägg balk','Spika brädor']).flat(),
    ['Rulla ut','Res tältet','Spänn linor'],
    ['Lägg botten','Fäst sidor','Sätt lock']
  ][i];
}
