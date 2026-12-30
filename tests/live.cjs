const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const url=process.env.CF_UI_TEST_URL;
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(url||""))throw Error("Servidor temporal obligatorio");
const errors=[];
async function open(browser,email,password){
  const page=await browser.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror",err=>errors.push(err.message));
  await page.goto(url+"/access");
  await page.fill("[name=email]",email);
  await page.fill("[name=password]",password);
  await page.click("button[type=submit]");
  await page.waitForURL(url+"/");
  await page.getByText("En línea").waitFor();
  await page.waitForSelector("#daily");
  await selectDay(page);
  return page;
}
async function selectDay(page){
  await page.locator("[name=day]").evaluate(input=>{
    input.value="2025-01-15";
    input.dispatchEvent(new Event("change",{bubbles:true}));
  });
  await page.waitForFunction(()=>document.querySelector("form[data-day='2025-01-15']")&&
    document.querySelectorAll("#daily tbody tr").length>=50);
}
async function run(){
  const browsers=[];
  try{
    for(let i=0;i<2;i++)browsers.push(await chromium.launch({channel:"msedge"}));
    const [a,b]=await Promise.all([open(browsers[0],"test@example.invalid","SoloPrueba_1024"),
      open(browsers[1],"editor@example.invalid","Edicion_Prueba_123")]);
    const cell=(p,n,f)=>p.locator("#daily tbody tr").nth(n).locator("[data-field="+f+"]");
    const x=cell(a,24,"cut_amount"),y=cell(b,24,"payable");
    await x.dblclick();
    const input=x.locator("input");
    await input.fill("87234");
    await input.evaluate(el=>{window.saved=el;el.setSelectionRange(1,4)});
    const snapshot=()=>input.evaluate(el=>[el===window.saved,document.activeElement===el,el.value,el.selectionStart,el.selectionEnd,window.scrollY]);
    const before=await snapshot();
    const distant=cell(b,2,"cut_amount");
    await distant.dblclick();
    await distant.locator("input").fill("321");
    await b.keyboard.press("Enter");
    await cell(a,2,"cut_amount").filter({hasText:"321"}).waitFor({state:"attached"});
    assert.deepEqual(await snapshot(),before);
    const ordering=await a.evaluate(()=>{
      const first={id:51,period:"2020-01",seq:1},last={...first,id:53,seq:3};
      const {gap,result}=orderedEvents("test",[last,first,first]);
      return [gap,result.map(e=>e.id)];
    });
    assert.deepEqual(ordering,[true,[51,53]]);
    await cell(b,24,"cut_amount").dblclick();
    await b.locator("#sync").filter({hasText:"Editando · Test"}).waitFor();
    await y.dblclick();await y.locator("input").fill("45500");await b.keyboard.press("Enter");
    await cell(a,24,"payable").filter({hasText:"45.500"}).waitFor();
    assert.deepEqual(await snapshot(),before);
    const extra=await b.request.post(url+"/api/movements",{data:{
      operation_id:require("node:crypto").randomUUID(),center_id:1,effective_date:"2025-01-15",
      category_id:3,channel_id:3,cut_amount:"0",payable:"25",description:"Prueba en vivo"}});
    assert.ok(extra.ok());
    await a.waitForFunction(()=>document.querySelectorAll("#daily tbody tr").length===51);
    assert.deepEqual(await snapshot(),before);
    await a.keyboard.press("Enter");
    await cell(b,24,"cut_amount").filter({hasText:"87.234"}).waitFor();
    console.log("OK: dos cuentas, misma fila, bloqueo y selección intacta");
    await x.focus();await a.keyboard.press("Control+z");
    await x.filter({hasText:"$20"}).waitFor();
    await x.focus();await a.keyboard.press("Control+y");
    await x.filter({hasText:"87.234"}).waitFor();
    await x.dblclick();await input.fill("78459");
    await a.evaluate(()=>window.addEventListener("offline",()=>window.offlineObserved=true,{once:true}));
    await a.context().setOffline(true);
    await a.waitForFunction(()=>window.offlineObserved);
    await a.keyboard.press("Enter");
    await a.locator("#sync").filter({hasText:"pendiente"}).waitFor();
    await a.context().setOffline(false);
    await a.reload();
    await selectDay(a);
    await x.filter({hasText:"78.459"}).waitFor();
    await cell(b,24,"cut_amount").filter({hasText:"78.459"}).waitFor();
    assert.deepEqual(await a.locator("#summary strong").allTextContents(),await b.locator("#summary strong").allTextContents());
    const hot=cell(a,14,"payable");
    await hot.dblclick();await hot.locator("input").fill("714");
    await a.keyboard.press("Enter");
    await cell(b,14,"payable").filter({hasText:"714"}).waitFor();
    await cell(b,14,"payable").dblclick();
    await cell(b,14,"payable").locator("input").fill("999");
    await b.keyboard.press("Enter");
    await hot.filter({hasText:"999"}).waitFor();
    await hot.focus();await a.keyboard.press("Control+z");
    await a.getByText("Conflicto de edición",{exact:true}).waitFor();
    await a.getByText("Conservar guardado",{exact:true}).click();
    await hot.filter({hasText:"999"}).waitFor();
    await a.click("#actions .primary");
    await a.selectOption(".expenseModal [name=center_id]","1");
    await a.fill("[name=description]","Borrador persistente");
    await a.waitForFunction(async()=> (await localStore.list("draft/"+domain(1))).some(x=>x.key===domain(1)+"2025-01-15"&&x.value.description==="Borrador persistente"));
    await a.reload();await selectDay(a);
    await a.click("#actions .primary");
    await a.selectOption(".expenseModal [name=center_id]","1");
    await a.locator(".expenseModal [name=description]:enabled").waitFor();
    await a.keyboard.press("Escape");
    assert.equal(await a.inputValue("[name=description]"),"Borrador persistente");
    await a.fill("textarea","Nota de integración");
    await a.getByText("Guardar nota",{exact:true}).click();
    await b.waitForFunction(()=>document.querySelector("textarea").value==="Nota de integración");
    await b.click("#distribution + details summary");
    await b.getByText("Año",{exact:true}).click();
    await b.getByText("01/2025",{exact:true}).nth(1).waitFor();
    assert.equal(await b.getByText("01/2025",{exact:true}).count(),2);
    await x.dblclick();await input.fill("78888");
    const period=url+"/api/centers/1/periods/2025-01-01";
    const close=await a.request.put(period,{data:{previous:"reopened",state:"closed",reason:"Cierre de prueba"}});
    assert.ok(close.ok());
    await a.locator("#notice").filter({hasText:"Periodo cerrado"}).waitFor();
    assert.equal(await input.count(),0);
    const openAgain=await a.request.put(period,{data:{previous:"closed",state:"reopened",reason:"Revisión de prueba"}});
    assert.ok(openAgain.ok());
    await a.waitForFunction(()=>document.querySelector("#module").dataset.closed==="false");
    await x.dblclick();await input.waitFor();
    assert.equal(await input.inputValue(),"78888");
    await a.keyboard.press("Escape");
    await a.click("#logout");await a.click("#confirm");await a.waitForURL(url+"/access");
    await a.fill("[name=email]","editor@example.invalid");
    await a.fill("[name=password]","Edicion_Prueba_123");
    await a.click("button[type=submit]");await a.waitForURL(url+"/");
    await a.waitForSelector("#daily");await selectDay(a);
    assert.ok(await a.locator("#pages button[aria-label=Integraciones]").isHidden());
    assert.ok(await a.locator("#pages a[aria-label='Historial de pagos']").isHidden());
    await a.click("#actions .primary");
    await a.selectOption(".expenseModal [name=center_id]","1");
    await a.locator(".expenseModal [name=description]:enabled").waitFor();
    await a.keyboard.press("Escape");
    assert.equal(await a.inputValue("[name=description]"),"");
    assert.deepEqual(errors,[]);
    console.log("OK: deshacer, rehacer, recuperación de cola, saldos y borrador tras recarga");
  }finally{await Promise.all(browsers.map(b=>b.close()))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
