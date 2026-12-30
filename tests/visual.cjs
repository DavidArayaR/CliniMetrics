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
    assert.equal(await page.locator("header [aria-label=Integraciones],#sheetNav").count(),0);
    assert.equal(await page.locator("#actions button").count(),1);
    const account={clinic:"SMPT",system:"CRM",waba:"123456789"};
    const requests=[];
    await page.route("**/api/meta",route=>route.fulfill({json:{data:{
      has_token:true,api_version:"v27.0",accounts:[account],enabled:false
    }}}));
    await page.route("**/api/meta/sync",route=>{
      const dates=route.request().postDataJSON();
      requests.push(dates);
      return route.fulfill({json:{data:{...dates,rows:[{...account,cost:"55",currency:"CLP",volume:1,
        changes:{[dates.start]:"CREATED"}}]}}});
    });
    for(const width of [1366,390,340]){
      await page.setViewportSize({width,height:850});
      if(width>850){
        await page.click("#openNav");
        await page.waitForFunction(()=>document.querySelector("#sidebar").offsetWidth===64);
        await capture("compact");
        await page.reload();await page.locator("#daily").waitFor();
        assert.equal(await page.getAttribute("#openNav","aria-expanded"),"false");
        await page.click("#openNav");
        await page.waitForFunction(()=>document.querySelector("#sidebar").offsetWidth>220);
      }else{
        await page.click("#openNav");
        await page.waitForFunction(()=>document.querySelector("#sidebar.open")?.getBoundingClientRect().left===0);
        await capture("menu-"+width);
        await page.keyboard.press("Escape");
        assert.equal(await page.getAttribute("#openNav","aria-expanded"),"false");
      }
      await page.click("#themeToggle");
      await capture("sheet-"+width);
      const mode=async(key,label)=>{
        if(width<=700)await page.selectOption(".mobileMode",key);
        else await page.locator(".modePills").getByText(label,{exact:true}).click();
      };
      assert.equal(await page.locator("#sheetFilters [name=day]").count(),1);
      const delayed=async route=>{
        await page.waitForTimeout(150);
        await route.continue();
      };
      await page.route("**/movements?*day=2026-12-31",delayed);
      await page.fill("[name=day]","2026-12-31");
      await page.locator('#module[aria-busy=true] #daily').waitFor();
      assert.ok(await page.locator("#summary").isVisible());
      await page.locator('#module:not([aria-busy]) #daily').waitFor();
      await page.unroute("**/movements?*day=2026-12-31",delayed);
      await mode("week","Semanal");
      await page.locator(".weekDates").filter({hasText:"28/12/2026 – 03/01/2027"}).waitFor();
      await page.getByRole("button",{name:"Semana siguiente"}).click();
      await page.locator(".weekDates").filter({hasText:"04/01/2027 – 10/01/2027"}).waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await mode("range","Rango");
      const fromRequest=page.waitForResponse(r=>r.url().includes("start=2026-12-18&end="));
      await page.fill("[name=sheet_from]","2026-12-18");
      assert.ok((await fromRequest).ok());
      await page.locator("#module:not([aria-busy]) #daily").waitFor();
      const interval=page.waitForResponse(r=>r.url().includes("start=2026-12-18&end=2027-01-08"));
      await page.fill("[name=sheet_until]","2027-01-08");
      assert.ok((await interval).ok());
      await page.locator("#module:not([aria-busy]) #daily").waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await mode("day","Diaria");
      await page.locator("[name=day]").waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for(const [name,target] of [["Reportes",".download"],["Historial de pagos","#module [name=received_waba]"],["Historial de cambios","[name=entity]"],["Categorías",".cards article"],["Usuarios e invitaciones","#module table"],["Configuración","[name=smtp_host]"],["Planilla de gastos","#daily"]]){
        if(width<=850)await page.click("#openNav");
        assert.equal(await page.locator("#pages :is(a,button):visible").count(),8);
        await page.locator("#pages").getByText(name,{exact:true}).click();
        await page.locator(target).first().waitFor({state:"attached"});
        if(name==="Usuarios e invitaciones"){
          assert.ok(await page.locator("#center").isHidden());
          await page.locator("#module").getByText("Miembros del equipo",{exact:true}).waitFor();
          const title=await page.locator("#heading").boundingBox();
          const invite=await page.locator("#actions button").boundingBox();
          const note=await page.locator("#message").boundingBox();
          assert.ok(Math.abs(invite.x-title.x)<1 && invite.y>=title.y+title.height);
          assert.ok(note.y>=invite.y+invite.height);
          await page.getByRole("button",{name:"Invitar usuario"}).click();
          await page.locator("#invite").getByText("El rol se aplicará a todas las clínicas actuales y futuras.").waitFor();
          assert.equal(await page.locator("#invite [name=centers]").count(),0);
          await page.click("#cancelInvite");
        }
        if(name==="Historial de pagos"){
          await page.locator("#module article").filter({hasText:"119.000"}).waitFor();
          assert.equal(await page.locator("#module [name=received_waba] option[value='99999999999999999']").textContent(),"SNW · Salud Mental Para Todos");
          await page.fill("#module [name=received_start]","2026-11-30");
          await page.getByText("Sin recibos para estos filtros.").waitFor();
          await page.fill("#module [name=received_end]","2026-12-01");
          await page.locator("#module article").filter({hasText:"119.000"}).waitFor();
          await page.getByRole("button",{name:"Ver todos"}).click();
          assert.equal(await page.inputValue("#module [name=received_start]"),"");
          assert.equal(await page.locator("#pages [aria-current]").innerText(),name);
          assert.ok(await page.locator("#scopeBar").isHidden());
        }
        if(name==="Configuración"){
          assert.equal(await page.locator("#module").getByText("Abrir integraciones",{exact:true}).count(),0);
          assert.equal(await page.locator("#module [name=public_url]").count(),1);
          assert.doesNotMatch(await page.locator("#module").innerText(),/Invitaciones y recuperación de contraseña|Usa la dirección donde los destinatarios/);
          assert.equal(await page.locator("#module summary").filter({hasText:"Gmail"}).count(),0);
          assert.equal(await page.locator("#module [name=received_waba],#module [name=gmail_client]").count(),0);
          if(width===1366){
            const settings=async()=> (await (await page.request.get(url+"/api/settings")).json()).data;
            const before=await settings();
            await page.getByRole("button",{name:"Guardar configuración general"}).click();
            await page.getByText("Configuración general guardada en la base de datos.").waitFor();
            const after=await settings();
            assert.equal(after.version,before.version+1);
            assert.ok(!("snw_actor" in after || "has_token" in after));
          }
        }
        if(name==="Reportes")assert.equal(await page.locator(".download").count(),3);
        await capture("view-"+await page.locator("body").getAttribute("data-view")+"-"+width);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+" "+width);
      }
      if(width<=850)await page.click("#openNav");
      await page.locator("#pages button[aria-label=Integraciones]").click();
      await page.locator("[name=meta_token]").waitFor();
      assert.equal(await page.inputValue("[name=meta_token]"),"");
      const period=page.locator("[name=meta_month]");
      const today=await page.evaluate(()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Santiago"}).format(new Date()));
      const end=width===1366?"2024-02-29":width===390?"2023-02-28":today;
      await period.fill(end.slice(0,7));
      page.once("dialog",dialog=>dialog.accept());
      await page.getByRole("button",{name:"Rellenar mes"}).click();
      await page.getByText("1 de "+Number(end.slice(-2))+" días con gastos",{exact:false}).waitFor();
      assert.deepEqual(requests.splice(0),[{start:end.slice(0,8)+"01",end}]);
      await capture("sources-"+width);
      assert.ok(await page.locator("#sources").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert.equal(await page.locator("[name=snw_token],[name=snw_actor]").count(),0);
      assert.equal(await page.locator("[name=system] option").count(),2);
      assert.equal(await page.locator("[name=smtp_host]").count(),0);
      await page.click("#metaPayments");
      await page.locator("#sources article").filter({hasText:"119.000"}).waitFor();
      await page.locator("#sources strong").filter({hasText:"Total facturado"}).filter({hasText:"19.000"}).waitFor();
      const filtered=page.waitForResponse(r=>r.url().includes("/api/gmail?waba=99999999999999999"));
      await page.selectOption("[name=received_waba]","99999999999999999");
      await filtered;
      await page.fill("[name=received_start]","2026-11-30");
      assert.equal(await page.getByRole("button",{name:"Filtrar guardados"}).count(),0);
      await page.getByText("Sin recibos para estos filtros.").waitFor();
      assert.ok(await page.locator("#sources").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await page.click("#metaCosts");
      await page.locator("[name=meta_month]").waitFor();
      await page.click("#closeSources");
      await page.locator("#daily").waitFor();
    }
    await page.goto(url+"/api/gmail/callback?error=access_denied");
    await page.getByRole("link",{name:"Volver al historial de pagos"}).click();
    await page.locator("#module [name=received_waba]").waitFor();
    assert.deepEqual(errors,[]);
    console.log("OK: planilla, historial de pagos, tema, integraciones, escritorio y móvil");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
