const fs=require("node:fs"),path=require("node:path"),postcss=require("postcss"),tailwind=require("tailwindcss");
const {chromium}=require("playwright");
const dir="stitch_cl_nicas_finanzas_saas_platform";
const output="test-results";
const names=["inicio","planilla_de_gastos","historial_de_gastos","estad_sticas","reportes","presupuestos",null,"gastos_recurrentes","integraciones","historial_de_cambios","usuarios_e_invitaciones","cl_nicas_y_centros","categor_as","correos_autom_ticos","configuraci_n"];
async function run(){
  fs.mkdirSync(output,{recursive:true});
  const refs=[];
  for(const [index,name] of names.entries())if(name)for(const width of [1366,390]){
    const file=path.join(dir,name+(width===390?"_m_vil":"")+"_cl_nicas_finanzas","code.html");
    const html=fs.readFileSync(file,"utf8");
    const theme=html.match(/globalThis\.tailwind\.config = (\{[\s\S]*?\n\});/)[1];
    refs.push({index,width,html,theme});
  }
  const cssMap=new Map();
  const browser=await chromium.launch({channel:"msedge"});
  try{
    const page=await browser.newPage({javaScriptEnabled:false});
    await page.route("**/*",r=>r.abort());
    for(const {index,width,html,theme} of refs){
      if(!cssMap.has(theme)){
        const config=JSON.parse(theme.replace(/'([^']*)'/g,(_,v)=>JSON.stringify(v)).replace(/(\s)(\w+):/g,'$1"$2":').replace(/,(\s*[}\]])/g,"$1"));
        config.content=refs.filter(v=>v.theme===theme).map(v=>({raw:v.html,extension:"html"}));
        config.plugins=[require("@tailwindcss/forms"),require("@tailwindcss/container-queries")];
        const r=await postcss([tailwind(config)]).process("@tailwind base; @tailwind components; @tailwind utilities;",{from:undefined});
        cssMap.set(theme,r.css);
      }
      await page.setViewportSize({width,height:width===390?844:900});
      const clean=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/gi,"");
      await page.setContent(clean.replace("<head>","<head><style>"+cssMap.get(theme)+"</style>"));
      const file=output+"/reference-"+width+"-"+index;
      await page.screenshot({path:file+".png"});
      const bounds=await page.evaluate(()=>Array.from(document.querySelectorAll("h1,h2,h3,header,main,section,article,nav,table")).map(el=>{
        const {x,y,width,height}=el.getBoundingClientRect();
        return [el.tagName,el.textContent.trim().slice(0,25),x,y,width,height];
      }).filter(row=>row[4]));
      fs.writeFileSync(file+".json",JSON.stringify(bounds));
    }
    console.log(refs.length,"referencias locales");
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});