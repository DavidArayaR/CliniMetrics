const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const [url,tmp]=process.argv.slice(2);
assert.match(url,/^https:\/\/127\.0\.0\.1:\d+$/);
(async()=>{
  const browser=await chromium.launch({channel:"msedge"});
  try{
    const page=await browser.newPage({ignoreHTTPSErrors:true});
    page.setDefaultTimeout(15000);
    const sockets=[];
    page.on("websocket",ws=>sockets.push(ws.url()));
    await page.goto(url+"/access");
    await page.fill("[name=email]","test@example.invalid");
    await page.fill("[name=password]","SoloPrueba_1024");
    await page.click("button[type=submit]");
    await page.waitForURL(url+"/");
    await page.getByText("En línea",{exact:true}).waitFor();
    const cookie=(await page.context().cookies()).find(c=>c.name==="cf_session");
    assert.ok(cookie.secure&&cookie.httpOnly&&cookie.sameSite==="Strict");
    const payload={operation_id:crypto.randomUUID(),center_id:1,effective_date:"2020-04-30",
      category_id:1,channel_id:1,cut_amount:"0",payable:"1221",description:"Reinicio HTTPS"};
    const save=async()=>await page.request.post(url+"/api/movements",{data:payload});
    const response=await save();
    assert.ok(response.ok(),await response.text());
    const id=(await response.json()).data.id;
    await page.click("nav a[href*=Planilla]");
    await page.fill("[name=day]","2020-04-30");
    await page.dispatchEvent("[name=day]","change");
    await page.locator("#daily tbody tr").first().waitFor();
    await page.click("#actions .primary");
    await page.selectOption(".expenseModal [name=center_id]","1");
    await page.fill("[name=description]","Texto local");
    fs.writeFileSync(path.join(tmp,"restart"),"1");
    await page.locator("#connection").filter({hasText:"Sin conexión"}).waitFor();
    await page.getByText("En línea",{exact:true}).waitFor({timeout:30000});
    assert.ok(sockets.length>=2&&sockets.every(v=>v.startsWith("wss://")));
    assert.equal(await page.inputValue("[name=description]"),"Texto local");
    assert.equal((await (await save()).json()).data.id,id);
    const data=await page.request.get(url+"/api/centers/1/movements?day=2020-04-30");
    const rows=(await data.json()).data;
    assert.equal(rows.length,1);
    assert.equal(rows[0].payable,"1221");
    const update=await page.request.patch(url+"/api/movements/"+id,{data:{
      operation_id:crypto.randomUUID(),center_id:1,version:1,field:"payable",value:"1333"}});
    assert.ok(update.ok());
    await page.locator("#daily [data-field=payable]").filter({hasText:"1.333"}).waitFor();
    assert.equal(await page.inputValue("[name=description]"),"Texto local");
    console.log("OK: Apache temporal, HTTPS, WSS, cookie, caída y reinicio, borrador y gasto único");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
