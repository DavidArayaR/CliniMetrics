const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const [url,tmp]=process.argv.slice(2);
assert.match(url,/^https:\/\/127\.0\.0\.1:\d+(?:\/clinimetrics)?$/);
(async()=>{
  const browser=await chromium.launch({channel:"msedge"});
  try{
    const page=await browser.newPage({ignoreHTTPSErrors:true});
    page.setDefaultTimeout(15000);
    const sockets=[],escaped=[];
    const prefix=new URL(url).pathname;
    page.on("request",req=>{
      const target=new URL(req.url());
      if(target.origin===new URL(url).origin&&!target.pathname.startsWith(prefix)&&target.pathname!=="/favicon.ico")escaped.push(target.pathname);
    });
    page.on("websocket",ws=>sockets.push(ws.url()));
    await page.goto(url+"/access");
    await page.fill("[name=email]","test@example.invalid");
    await page.fill("[name=password]","SoloPrueba_1024");
    await page.click("button[type=submit]");
    await page.waitForURL(url+"/");
    await page.getByText("En línea",{exact:true}).waitFor();
    const cookie=(await page.context().cookies()).find(c=>c.name==="cf_session");
    assert.ok(cookie.secure&&cookie.httpOnly&&cookie.sameSite==="Strict");
    assert.equal(cookie.path,prefix==="/"?"/":prefix+"/");
    assert.equal(await page.locator(".snwReturn").count(),prefix==="/"?0:1);
    const day=prefix==="/"?"2020-04-30":"2020-04-29";
    const payload={operation_id:crypto.randomUUID(),center_id:1,effective_date:day,
      category_id:1,channel_id:1,cut_amount:"0",payable:"1221",description:"Reinicio HTTPS"};
    const save=async()=>await page.request.post(url+"/api/movements",{data:payload});
    const response=await save();
    assert.ok(response.ok(),await response.text());
    const id=(await response.json()).data.id;
    await page.waitForSelector("#daily");
    await page.fill("[name=day]",day);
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
    const data=await page.request.get(url+"/api/centers/1/movements?day="+day);
    const rows=(await data.json()).data;
    assert.equal(rows.length,1);
    assert.equal(rows[0].payable,"1221");
    const update=await page.request.patch(url+"/api/movements/"+id,{data:{
      operation_id:crypto.randomUUID(),center_id:1,version:1,field:"payable",value:"1333"}});
    assert.ok(update.ok());
    await page.locator("#daily [data-field=payable]").filter({hasText:"1.333"}).waitFor();
    assert.equal(await page.inputValue("[name=description]"),"Texto local");
    assert.ok(sockets.every(v=>v.startsWith(url.replace("https:","wss:")+"/api/centers/")));
    await page.keyboard.press("Escape");
    await page.locator("#pages").getByText("Reportes",{exact:true}).click();
    await page.locator(".download").first().waitFor();
    const links=await page.locator(".download").evaluateAll(list=>list.map(a=>a.href));
    assert.equal(links.length,3);
    for(const link of links){
      assert.ok(link.startsWith(url+"/api/centers/"));
      assert.ok((await page.request.get(link)).ok());
    }
    if(prefix!=="/")assert.equal(await page.locator(".snwReturn").getAttribute("href"),"/");
    await page.goto(url+"/api/gmail/callback?error=access_denied");
    await page.getByText("Volver al historial de pagos").click();
    await page.waitForURL(url+"/#Historial%20de%20pagos");
    await page.locator("#module [name=received_waba]").waitFor();
    await page.click("#logout");await page.click("#confirm");
    await page.waitForURL(url+"/access");
    assert.ok(!(await page.context().cookies()).some(c=>c.name==="cf_session"));
    assert.deepEqual(escaped,[]);
    console.log("OK: Apache temporal, HTTPS, WSS, cookie, caída y reinicio, borrador y gasto único");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
