// First Morning local captures for Leon's Double Pass. No server or deployment.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const [label,...views]=process.argv.slice(2);
const all=['pip','host','west','east','portrait','outside'];
const allowed=all.concat(['pip-portrait','west-portrait','east-portrait']);
if(!label||!/^[a-z0-9_-]+$/i.test(label)||views.some(v=>!allowed.includes(v)))
  throw Error('Usage: node tests/double-pass.js LABEL ['+allowed.join(' ')+']');
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const id of views.length?views:all){
      const portrait=id.endsWith('portrait'),room=id==='portrait'?'host':id.split('-')[0];
      const page=await browser.newPage({viewport:portrait?{width:480,height:850}:{width:1024,height:768}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      page.on('requestfailed',r=>errors.push(r.url()));
      // Serve the test bundle at the game root so relative assets resolve normally.
      await page.route('**/*',route=>{
        const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1));
        if(url.origin!=='http://localhost'||file.includes('..')||
          !/^(test-isle\.html|version\.json|bondgard\.html|three\.min\.js|(assets|audio)\/.*)$/.test(file))return route.abort();
        return route.fulfill({path:path.join(root,file==='test-isle.html'?'build':'',file)});
      });
      await page.goto('http://localhost/test-isle.html?'+query+(id==='outside'?'':'&interior='+room));
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      if(id!=='outside')await page.locator('.tentRoom').waitFor({state:'visible'});
      await page.waitForTimeout(1500);
      const file=path.join(out,label+'-'+id+'.png');
      await page.screenshot({path:file});
      if(portrait){
        await page.keyboard.press('Escape');
        await page.locator('.tentRoom').waitFor({state:'hidden'});
      }
      if(errors.length)throw Error(id+' '+errors.join('\n'));
      console.log(file);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
