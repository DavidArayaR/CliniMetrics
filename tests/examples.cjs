const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const url=process.env.CF_UI_TEST_URL||"http://127.0.0.1:8010";
assert.match(url,/^http:\/\/127\.0\.0\.1:\d+$/);
(async()=>{
  const browser=await chromium.launch({channel:"msedge"});
  try{
    const page=await browser.newPage();
    const errors=[],requests=[];
    page.setDefaultTimeout(6500);
    page.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
    page.on("websocket",ws=>requests.push(ws.url()));
    await page.route("**/*",route=>{
      const target=route.request().url();
      if(target.includes("/api/"))requests.push(target);
      return target.startsWith(url+"/")&&!target.includes("/api/")?route.continue():route.abort();
    });
    await page.goto(url+"/?demo=1");
    await page.locator("#examplesBar").waitFor();
    const links=await page.locator("nav a").allTextContents();
    const checks=[["tbody tr",25],["#daily tbody tr",120],["tbody tr",30],[".heat span",28],[".exportLog tbody tr",32],
      [".cards article",16],["section .row",25],["tbody tr",36],["tbody tr",12],["tbody tr",100],["tbody tr",66],
      [".catalogCard",20],["tbody tr",24],[".cards article",24],["tbody tr",30]];
    assert.equal(links.length,checks.length);
    for(const width of [1366,390]){
      await page.setViewportSize({width,height:width===390?844:900});
      await page.emulateMedia({colorScheme:width===390?"dark":"light"});
      for(const [i,name] of links.entries()){
        if(width===390)await page.click("#menu");
        await page.locator("nav a").nth(i).click();
        await page.waitForFunction(n=>document.querySelector("h1").textContent===n,name);
        const [selector,min]=checks[i],rows=page.locator("#module "+selector);
        await page.waitForTimeout(110);
        const n=await rows.count();
        const diff=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        console.log(width,name,n,diff);
        assert.ok(n>=min,name+" "+await page.locator("#message").textContent());
        assert.ok(diff<=1,name+" desborde "+diff);
        assert.equal(await page.locator('a[href^="/api/"]').count(),0);
        if(i===5){
          const filter=page.locator("[name=budgetClinic]");
          assert.equal(n,64);
          await filter.selectOption("2");
          await page.waitForFunction(()=>document.querySelectorAll(".masterDetail article").length===16);
          assert.equal(await page.locator(".masterDetail article[data-clinic='2']").count(),16);
          assert.equal(await page.locator(".budgetClinics article").count(),4);
          await filter.selectOption("all");
          await rows.nth(63).waitFor({state:"attached"});
          if(width===1366){
            await page.selectOption("#center","1");
            await page.waitForFunction(()=>document.querySelector(".budgetFilter select")?.value==="1"&&document.querySelectorAll(".budgetClinics article").length===1);
            await filter.selectOption("all");
            await rows.nth(63).waitFor({state:"attached"});
            assert.equal(await page.locator(".budgetClinics article").count(),1);
            await filter.selectOption("1");
            await page.waitForFunction(()=>document.querySelectorAll(".masterDetail article").length===16);
            await page.selectOption("#center","all");
            await rows.nth(63).waitFor({state:"attached"});
            assert.equal(await filter.inputValue(),"all");
          }
        }
        if(i===9){
          await page.getByRole("button",{name:"Ver anteriores"}).click();
          await rows.nth(199).waitFor({state:"attached"});
          const keys=await rows.locator("td:nth-child(3)").allTextContents();
          assert.equal(new Set(keys).size,200);
        }
        if(i===1){
          if(process.env.CF_CAPTURE)await page.screenshot({path:process.env.CF_CAPTURE+"/examples-"+width+".png"});
          await rows.last().scrollIntoViewIfNeeded();
          assert.ok(await rows.last().isVisible());
          await rows.last().getByRole("button",{name:"Detalle",exact:true}).click();
          await page.locator("dialog[open]").waitFor();
          await page.keyboard.press("Escape");
        }
      }
    }
    await page.goto(url+"/?demo=1#Planilla%20de%20gastos");
    for(const n of [400,40]){
      await page.selectOption("#examplesCount",String(n));
      await page.waitForFunction(n=>document.querySelectorAll("#daily tbody tr").length===n,n);
    }
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(async()=> (await indexedDB.databases()).map(db=>db.name)),[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});