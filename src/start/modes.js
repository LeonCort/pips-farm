// Leon's prototype picker. Inline the same little landscapes before Three.js
// on direct visits, so the picture survives a slow or offline game startup.
const modes={
  morning:['Första morgonen','Res tält · Ny start','f9b37a','ffedb0','526645'],
  bay:['West Bay','Bygg en gård vid havet','6abdd7','fff3bf','156583'],
  island:['Pips ö','Lås upp öar','95c6ec','ffedbc','276f5a'],
  farm:['Bondgården','Ta hand om djuren','8dcee9','ffebbc','a14933'],
  sandbox:['Sandlåda','Lek på en färdig gård','b6a2de','ffe0c0','864e86'],
  open:['Hela ön','Alla öar öppna','b6a2df','ffefb0','674993'],
  wake:['Väck ön','Bygg den första bron','f6b38c','ffe6b0','2f6f8a'],
  zoo:['Pips zoo','Hälsa på djuren','8bc0df','fff2cb','31537d']
};
function modeArt(id){
  const [, ,sky,horizon]=modes[id];
  const path=(d,c)=>'<path d="'+d+'" fill="#'+c+'"/>';
  const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+c+'"/>';
  const group=(x,y,s,body)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+body+'</g>';
  const pine=path('M-3 0v-22h6V0','714533')+path('M0-65l-19 34h7l-14 23q26 8 52 0L12-31h7Z','236255')+path('M0-65l-19 34 8-2-9 16L0-25Z','50945d');
  const flag=path('M0 0v-38h3V0','744832')+path('M3-38l23 7-23 8Z','e54d35');
  const hill=path('M0 75Q42 29 120 67T240 47V120H0Z','70a454')+path('M0 87Q126 48 240 86V120H0Z','bed55d')+path('M0 100Q129 69 240 93V120H0Z','92b84c');
  const sea=path('M0 63H240V120H0Z','398faf')+path('M0 82Q40 67 114 82T240 79V120H0Z','53bcca')+path('M0 95q34-7 80 0M150 80q40-7 90 0M171 104q27-6 55 0M24 73h45l-25 3Z','d2f3df');
  const isle=path('M-45 0q1 23 45 21T45 0Z','a96535')+path('M-47 1Q-47-17 0-17T47 1Q40 12 0 12T-47 1','f7cd73')+path('M-43-4Q-38-22 0-20T43-4Q40 5 0 5T-43-4','88be48')+group(-9,-7,.83,pine)+group(10,-6,.62,pine);
  const animal=(cow)=>'<g stroke="#a95c46" stroke-width="1.25" stroke-linejoin="round">'+path('M-21-19L-39-29Q-42-9-24-7M21-19L39-29Q42-9 24-7',cow?'795443':'f49792')+circle(0,0,31,cow?'fff9df':'ffae9f')+(cow?path('M-25-18Q-13-37 0-29Q8-9-13-3Q-29-2-25-18','684637'):'')+'<ellipse cy="12" rx="19" ry="12" fill="#fa9089"/></g>'+[-1,1].map(s=>circle(13*s,-4,4,'322634')+circle(13*s-1,-5,1.3,'ffffff')+circle(7*s,12,2.4,'973f46')).join('');
  const cottage=path('M-25 0v-32h50V0','ffcf77')+path('M-34-29L0-56L34-29Z','ae422c')+path('M-6 0v-21H7V0','754731')+path('M12-45V-57h7v19Z','88452c');
  const pip=path('M-20 1Q-22-35 0-35T20 1Z','eb642b')+circle(0,-46,24,'773e26')+circle(0,-43,21,'ffc193')+
    path('M-25-49Q-25-76 0-76T25-49Q0-60-25-49','f0a325')+circle(0,-77,8,'ffca40')+
    path('M-27-48v-9q25-9 54 0v9q-26-8-54 0','ffce48')+circle(-8,-44,3,'57342c')+circle(8,-44,3,'57342c')+
    path('M-6-36Q0-23 6-36Z','a64d3e')+path('M-18-26Q0-18 18-26V-16Q0-9-18-16Z','168381');
  let scene='';
  if(id==='morning')scene=hill+group(33,89,1.12,pine)+group(201,86,.88,pine)+path('M50 99L99 30L155 43L190 98Z','e77236')+path('M50 99L99 30L145 100Z','ffcf60')+path('M77 99L99 47L124 99Z','803b2d')+path('M99 48L90 99H76Z','fff3c9')+path('M99 30L155 43L158 49L96 36Z','fff0b0')+group(159,105,1.05,pip);
  if(id==='bay')scene=sea+path('M0 65Q22 26 72 65M165 65Q214 5 240 44V65','427c70')+group(30,60,.55,cottage)+path('M54 80H185L167 100H79Z','a1432e')+group(30,60,.55,cottage)+path('M54 80H185L178 88H61Z','ffe7ae')+group(119,80,1.76,flag)+path('M114 16L63 74H114Z','fff8dc')+path('M129 29L170 74H129Z','ffb739')+path('M35 100Q85 92 126 100T214 97Q158 116 35 100','c3f4e9');
  if(id==='island')scene=sea+group(120,84,1.23,isle)+group(144,83,1,cottage);
  if(id==='open')scene=sea+group(112,97,.89,isle)+
    path('M1 78L40 18L83 79Z','8394bd')+path('M17 53L40 18L63 52L46 45L37 56L30 47Z','fffcef')+
    path('M156 78L187 31H204L238 78Z','714558')+path('M173 52L187 31H204L223 58L203 45L199 61L189 43Z','fd6940')+
    circle(191,19,5,'ed6141')+circle(205,13,3,'ed6141')+path('M116 9l8 14 17 2-12 12 3 16-16-8-15 8 3-16-12-12 17-2Z','ffcb3e');
  if(id==='farm')scene=hill+path('M39 99V49L76 23L112 47V99Z','cc4934')+path('M27 55L47 24L76 12L103 24L124 55L111 56L94 33L76 25L56 34L41 56Z','603c39')+path('M56 99V58H94V99Z','fff1ca')+path('M60 99V62H90V99Z','8f3828')+path('M60 63L90 91V97L60 69ZM60 91L90 63V69L60 97Z','ffeac3')+group(170,69,1.16,animal(true));
  if(id==='sandbox')scene=['ed6150','ffb640','ffdf65','56b687','638aca'].map((c,i)=>'<circle cx="120" cy="99" r="'+(86-i*10)+'" stroke="#'+c+'" stroke-width="11" fill="none"/>').join('')+hill+group(82,73,.88,animal(true))+group(147,70,1.17,animal(false));
  if(id==='wake')scene=circle(120,72,30,'f6b94a')+sea+group(78,86,.95,isle)+group(168,84,.8,isle)+path('M118 79Q123 70 128 79','8a5a34')+path('M116 80H130V83H116Z','c98d52')+group(70,80,.55,pip);
  if(id==='zoo')scene=sea+circle(120,60,44,'26394a')+circle(120,74,32,'fffcef')+path('M100 54H140L120 70Z','ffb33a')+circle(106,40,4,'ffffff')+circle(134,40,4,'ffffff');
  return '<svg aria-hidden="true" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky'+id+'" x2="0" y2="1"><stop stop-color="#'+sky+'"/><stop offset=".74" stop-color="#'+horizon+'"/></linearGradient></defs><rect width="240" height="120" fill="url(#sky'+id+')"/>'+(id==='open'||id==='farm'||id==='wake'?'':circle(184,33,19,'fff6ce'))+path('M6 38Q7 30 20 31Q31 10 46 28Q61 25 65 38Z','fff9e6')+scene+'</svg>';
}
