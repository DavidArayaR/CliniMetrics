const fs=require("node:fs");
const {chromium}=require("playwright");
const folder="test-results/";
async function main(){
  const browser=await chromium.launch({channel:"msedge"});
  const data=[];
  try{
    const page=await browser.newPage();
    for(let index=0;index<15;index++){
      if(index===6)continue;
      for(const width of [1366,390]){
        const tail=width+"-"+index;
        const bounds=JSON.parse(fs.readFileSync(folder+"reference-"+tail+".json","utf8"));
        const title=bounds.find(row=>row[0]==="H1")[1];
        const images=["reference","screen"].map(prefix=>"data:image/png;base64,"+fs.readFileSync(folder+prefix+"-"+tail+".png").toString("base64"));
        const differences=await page.evaluate(async images=>{
          const buffers=await Promise.all(images.map(async src=>{
            const img=new Image();img.src=src;await img.decode();
            const canvas=document.createElement("canvas");
            canvas.width=img.width;canvas.height=img.height;
            const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0);
            return ctx.getImageData(0,0,img.width,img.height).data;
          }));
          const [a,b]=buffers;
          if(a.length!==b.length)throw Error("Dimensiones distintas");
          let count=0;
          for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;
          return count;
        },images);
        data.push({title,width,differences,images});
      }
    }
  }finally{await browser.close()}
  fs.writeFileSync(folder+"comparacion.json",JSON.stringify(data.map(({images,...row})=>row),null,2));
  const html=`<!doctype html><html lang="es"><meta charset="utf-8"><title>Comparación de vistas</title>
  <style>body{font:15px system-ui;background:#f6f8fb;margin:20px;color:#102a38}header{display:flex;gap:18px;align-items:center;flex-wrap:wrap}select{font:inherit;padding:7px}main{position:relative;max-width:100%;border:1px solid #cbd5e1;margin:auto}img{width:100%;display:block}#app{position:absolute;inset:0}input{width:min(40vw,450px)}p{color:#475569}</style>
  <header><select aria-label="Vista"></select><label>Stitch <input type="range" min="0" max="100" value="50" aria-label="Comparar capas"> Aplicación</label><output></output></header>
  <p>Mueve el control hacia la izquierda para ver Stitch y hacia la derecha para ver la aplicación. El recuento incluye textos, iconos, permisos y datos ficticios. Las fuentes remotas están desactivadas.</p>
  <main><img alt="Maqueta original"><img id="app" alt="Aplicación"></main>
  <script>const data=${JSON.stringify(data).replaceAll("<","\\u003c")};
  const select=document.querySelector("select"),range=document.querySelector("input");
  data.forEach((r,i)=>select.add(new Option(r.title+" · "+r.width+" px",i)));
  function display(){
    const row=data[select.value];
    document.querySelector("main").style.width=row.width+"px";
    document.querySelectorAll("img").forEach((img,i)=>img.src=row.images[i]);
    document.querySelector("output").value=row.differences.toLocaleString("es-CL")+" píxeles distintos";
    range.oninput();
  }
  range.oninput=()=>document.getElementById("app").style.clipPath="inset(0 "+(100-range.value)+"% 0 0)";
  select.onchange=display;display();</script></html>`;
  fs.writeFileSync(folder+"comparacion.html",html);
  console.log(data.length,"pares revisados,",data.filter(r=>!r.differences).length,"idénticos");
}
main().catch(err=>{console.error(err);process.exitCode=1});