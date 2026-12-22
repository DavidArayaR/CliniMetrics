const {chromium, firefox} = require("playwright");
const assert = require("node:assert/strict");
const url = process.env.CF_TEST_URL || "http://127.0.0.1:8010/demo/";
const native = url.includes("?native");
const edge = process.env.CF_EDGE === "1";
const cell = (p,k,i=0) => p.locator(native ? '[data-field="'+k+'"]' :
  '.tabulator-row [tabulator-field="'+k+'"]').nth(i);
async function visit(p) {
  p.setDefaultTimeout(5000);
  p.on("pageerror",err=>console.error(err));
  await p.goto(url);
  await p.waitForFunction(()=>document.querySelector("#link").textContent==="Conectado");
  assert.equal(await p.locator("#engine").textContent(), native ? "Tabla nativa":"Tabulator");
}
async function run() {
  const browsers=[];
  try {
    browsers.push(await chromium.launch(edge ? {channel:"msedge"}:{}));
    browsers.push(await (edge ? chromium.launch({channel:"msedge"}):firefox.launch()));
    const [a,b]=await Promise.all(browsers.map(x=>x.newPage()));
    await Promise.all([visit(a),visit(b)]);
    const input=a.locator("input");
    await cell(a,"detail",20).click();
    await input.fill("Detalle en edición");
    await input.evaluate(el=>{window.original=el;el.setSelectionRange(2,9);});
    const snapshot=()=>input.evaluate(el=>{
      const box=el.closest(".native,.tabulator-tableholder");
      return [el===window.original,document.activeElement===el,el.value,el.selectionStart,
        el.selectionEnd,box.scrollTop,box.scrollLeft,window.scrollX,window.scrollY,el.getBoundingClientRect().top];
    });
    const before=await snapshot();
    assert.deepEqual(before.slice(0,5),[true,true,"Detalle en edición",2,9]);
    assert.ok(before[5]>0);
    await cell(b,"amount",20).click();
    await b.locator("input").fill("24999");
    await b.keyboard.press("Enter");
    await cell(a,"amount",20).filter({hasText:"24.999"}).waitFor();
    assert.deepEqual(await snapshot(),before);
    console.log("Edición simultánea",before);
    await a.keyboard.press("Tab");
    assert.equal(await input.getAttribute("aria-label"),"Monto");
    await a.keyboard.press("Shift+Tab");
    assert.equal(await input.getAttribute("aria-label"),"Detalle");
    await a.keyboard.press("Escape");
    assert.equal(await input.count(),0);
    await cell(a,"detail").click();
    const paste = text => input.evaluate((el,value)=>{
      const data=new DataTransfer();
      data.setData("text/plain",value);
      el.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,cancelable:true}));
    },text);
    await paste("CRM\t12345\nSNW\t54321");
    await cell(b,"amount",1).filter({hasText:"54.321"}).waitFor();
    assert.equal(await cell(b,"detail").textContent(),"CRM");
    console.log("Teclado y pegado 2x2 correctos");
    await cell(a,"detail").click();
    await paste("Inválido\t1\nSNW\t-1");
    assert.equal(await input.inputValue(),"CRM");
    assert.equal(await cell(a,"amount").textContent(),"$12.345");
    assert.equal(await cell(b,"detail").textContent(),"CRM");
    const rows=Array.from({length:50},(_,i)=>["Item "+i,String(10000+i)]);
    await paste(rows.map(r=>r.join("\t")).join("\r\n"));
    await cell(b,"amount",49).filter({hasText:"10.049"}).waitFor();
    for (const page of [a,b]) {
      const values = await page.locator(native ? "[data-field]" : ".tabulator-row [tabulator-field=detail], .tabulator-row [tabulator-field=amount]").allTextContents();
      assert.deepEqual(values.slice(0,100),rows.flatMap(([title,n])=>[title,"$10."+n.slice(-3)]));
    }
    console.log("Rango inválido rechazado y 100 celdas verificadas en ambos clientes");
    const phone=await browsers[0].newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    await visit(phone);
    await cell(phone,"detail").tap();
    await phone.locator("input").fill("Edición táctil");
    await phone.locator("h1").tap();
    assert.equal(await cell(phone,"detail").textContent(),"Edición táctil");
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log("Edición táctil emulada correcta");
  } finally {await Promise.all(browsers.map(x=>x.close()));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
