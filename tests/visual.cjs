const {chromium}=require("playwright");
const crypto=require("node:crypto");
const assert=require("node:assert/strict");
const url=process.env.CF_UI_TEST_URL;
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(url||""))throw Error("Usar el servidor temporal de pruebas");
(async()=>{
  const browser=await chromium.launch({channel:"msedge"});
  const errors=[];
  try{
    const context=await browser.newContext({viewport:{width:1366,height:900}});
    const page=await context.newPage();
    await page.route("https://fonts.**/*",route=>route.abort());
    page.setDefaultTimeout(9000);
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(url+"/access");
    const capture=async name=>{
      const dir=process.env.CF_CAPTURE;
      if(dir)await page.screenshot({path:dir+"/"+name+".png"});
    };
    await page.emulateMedia({colorScheme:"light"});
    const theme=async expected=>{
      await page.waitForFunction(t=>document.documentElement.dataset.theme===t,expected);
      assert.equal(await page.locator("#themeToggle").getAttribute("aria-pressed"),String(expected==="dark"));
    };
    await theme("light");
    assert.equal(await page.title(),"Acceso · CliniMetrics");
    await page.locator(".brandMark").evaluate(img=>img.decode());
    assert.equal(await page.locator(".brand small").innerText(),"Cada gasto cuenta.");
    await page.getByText("Plataforma de gestión financiera y control presupuestario").waitFor();
    await capture("access");
    await page.emulateMedia({colorScheme:"dark"});
    await theme("dark");
    await page.click("#themeToggle");await theme("light");
    await page.click("#themeToggle");await theme("dark");
    await page.emulateMedia({colorScheme:"light"});
    await page.reload();await theme("dark");
    await capture("dark-access");
    const other=await page.context().newPage();
    await other.route("https://**/*",route=>route.abort());
    await other.goto(url+"/access");
    await other.click("#themeToggle");await theme("light");
    await other.click("#themeToggle");await theme("dark");
    await other.close();
    await page.fill('[name=email]',"test@example.invalid");
    await page.fill('[name=password]',"SoloPrueba_1024");
    await page.click("button[type=submit]");
    await page.waitForURL(url+"/");
    await page.getByText("En línea").waitFor();
    await page.locator("#daily").waitFor();
    assert.equal(await page.locator("aside,#sheetNav").count(),0);
    assert.equal(await page.locator("#actions button").count(),1);
    for(const width of [1366,390,340]){
      await page.setViewportSize({width,height:850});
      await page.click("#themeToggle");
      await capture("sheet-"+width);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for(const [name,target] of [["Reportes",".download"],["Historial de cambios","[name=entity]"],["Categorías",".cards article"],["Usuarios e invitaciones","#module table"],["Configuración","[name=smtp_host]"],["Planilla de gastos","#daily"]]){
        await page.click("#openNav");
        assert.equal(await page.locator("#pages :is(a,button):visible").count(),7);
        await page.locator("#pages").getByText(name,{exact:true}).click();
        await page.locator(target).first().waitFor({state:"attached"});
        if(name==="Configuración"){
          await page.locator("#module summary").filter({hasText:"Gmail"}).click();
          await page.getByText("Buscar por fecha de recepción",{exact:true}).waitFor();
          if(width===1366){
            const settings=async()=> (await (await page.request.get(url+"/api/settings")).json()).data;
            const before=await settings();
            await page.getByRole("button",{name:"Guardar configuración general"}).click();
            await page.getByText("Configuración general guardada en la base de datos.").waitFor();
            const after=await settings();
            assert.equal(after.snw_actor,before.snw_actor);
            assert.equal(after.has_token,before.has_token);
          }
        }
        if(name==="Reportes")assert.equal(await page.locator(".download").count(),3);
        await capture("view-"+await page.locator("body").getAttribute("data-view")+"-"+width);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+" "+width);
      }
      await page.click("#integrations");
      await page.locator("[name=meta_token]").waitFor();
      assert.equal(await page.inputValue("[name=meta_token]"),"");
      await capture("sources-"+width);
      assert.ok(await page.locator("#sources").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await page.getByRole("button",{name:"SNW",exact:true}).click();
      await page.locator("[name=snw_token]").waitFor();
      assert.equal(await page.locator("[name=smtp_host]").count(),0);
      await page.click("#closeSources");
      await page.locator("#daily").waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log("OK: planilla y seis secciones, tema, integraciones, escritorio y móvil");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
