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
    await page.locator(".metrics").waitFor();
    await page.fill("#month","2026-12");
    await page.locator(".metrics").waitFor();
    await theme("dark");
    await page.click("#themeToggle");await theme("light");
    await page.locator(".brandMark").evaluate(img=>img.decode());
    assert.equal(await page.locator(".brand small").innerText(),"Gestión financiera");
    assert.equal(await page.title(),"Inicio · CliniMetrics");
    await capture("dashboard");
    await page.click("#menu");
    assert.ok(await page.locator("body.narrow").count());
    await page.click("#menu");
    const clinics=await page.locator("#center option").evaluateAll(options=>options.map(o=>Number(o.value)).filter(Boolean));
    for(const [i,id] of clinics.entries()){
      const result=await page.request.post(url+"/api/movements",{data:{center_id:id,effective_date:"2026-12-18",
        operation_id:crypto.randomUUID(),category_id:1,channel_id:1,cut_amount:String(210000+i*22000),payable:"60000",description:"Prueba visual"}});
      assert.ok(result.ok(),await result.text());
    }
    const invalidPaths=[];
    page.on("request",req=>{if(/centers\/(all|NaN|undefined|0)\//.test(req.url()))invalidPaths.push(req.url())});
    page.on("websocket",ws=>{if(!/centers\/[1-9]\d*\//.test(ws.url()))invalidPaths.push(ws.url())});
    const monthly=page.locator(".metrics article").filter({hasText:"Gastos del mes"}).locator("strong");
    await page.selectOption("#center",{label:"Todas las clínicas"});
    await monthly.filter({hasText:"$1.237.000"}).waitFor();
    assert.match(await page.locator("#actions a").getAttribute("href"),/all_centers=true/);
    await page.selectOption("#center","2");
    await monthly.filter({hasText:"$292.000"}).waitFor();
    await page.selectOption("#center","1");
    await monthly.filter({hasText:"$295.000"}).waitFor();
    await page.selectOption("#center","all");
    await monthly.filter({hasText:"$1.237.000"}).waitFor();
    const links=await page.locator("nav a").allTextContents();
    for(const width of [1366,390]){
      await page.setViewportSize({width,height:width===390?844:900});
      for(const [i,label] of links.entries()){
        if(width===390)await page.click("#menu");
        await page.getByRole("navigation").getByRole("link",{name:label,exact:true}).click();
        await page.waitForFunction(name=>document.querySelector("h1").textContent===name,label);
        await page.waitForFunction(()=>!!document.querySelector("#module:not([hidden]) > *,#invites:not([hidden])"));
        if(label==="Planilla de gastos"){
          await page.fill("[name=day]","2026-12-18");
          await page.dispatchEvent("[name=day]","change");
          await page.locator("#daily tbody tr").first().waitFor();
        }
        await page.waitForTimeout(220);
        if(["Inicio","Planilla de gastos","Historial de gastos","Estadísticas","Reportes","Presupuestos","Integraciones"].includes(label)){
          assert.equal(await page.inputValue("#center"),"all",label);
        }
        if(label==="Importación histórica")assert.equal(await page.inputValue("#center"),"1");
        if(label==="Historial de gastos"){
          await page.locator(".masterDetail tbody tr").nth(4).waitFor();
          assert.equal(await page.locator(".masterDetail tbody tr").count(),5);
        }
        if(label==="Reportes"||label==="Estadísticas")await page.locator(".reportMetrics strong").first().filter({hasText:"$1.237.000"}).waitFor();
        if(i!==6){
          const rect=await page.locator("#heading").boundingBox();
          const ref=(width===390?[12,64,28]:[250,72,34]);
          assert.equal(rect.x,ref[0],label+" margen");
          assert.ok(Math.abs(rect.y-ref[1])<=4,label+" posición "+rect.y);
          assert.ok(Math.abs(rect.height-ref[2])<=2,label+" alto "+rect.height);
          if(width===390)await page.locator("#sheetNav button[aria-current=page]").waitFor();
        }
        if(i<3||process.env.CF_CAPTURE)await capture("screen-"+width+"-"+i);
        await page.click("#themeToggle");await theme("dark");
        await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished.catch(()=>{}))));
        const bright=await page.evaluate(()=>Array.from(document.querySelectorAll("header,section:not(#module),article,tbody td,th,input,select,textarea,#sheetNav"))
          .filter(el=>{
            const rgb=getComputedStyle(el).backgroundColor.match(/[0-9.]+/g).map(Number);
            return el.getClientRects().length&&rgb[3]!==0&&rgb.slice(0,3).every(v=>v>215);
          }).map(el=>el.tagName+" "+(el.id||el.name||el.className)));
        assert.deepEqual(bright,[],label+" superficies claras");
        await capture("dark-"+width+"-"+i);
        if(label==="Planilla de gastos"){
          await page.click("#actions .primary");
          assert.equal(await page.locator(".expenseModal[open]").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(20, 34, 51)");
          await page.keyboard.press("Escape");
        }
        if(label==="Configuración"){
          await page.locator("[name=gmail_client]").waitFor();
          await page.locator("[name=waba]").waitFor();
          await page.locator("[name=meta_token]").waitFor();
          assert.equal(await page.locator("[name=meta_version]").inputValue(),"v27.0");
          await page.getByRole("button",{name:"Probar conexiones"}).click();
          await page.getByText("Guarda el token y la versión antes de probar las conexiones.").waitFor();
          await page.selectOption("[name=appearance]","system");await theme("light");
          await page.emulateMedia({colorScheme:"dark"});await theme("dark");
          await page.emulateMedia({colorScheme:"light"});await theme("light");
        }else{
          await page.click("#themeToggle");await theme("light");
        }
        if(label==="Planilla de gastos"){
          if(width===390){
            const y=await page.locator("#summary strong").evaluateAll(items=>items.map(e=>e.getBoundingClientRect().y));
            assert.ok(Math.max(...y)-Math.min(...y)<1,"Importes desalineados en móvil");
            const heading=await page.locator("#heading").boundingBox(),date=await page.locator(".dateNav").boundingBox();
            assert.ok(Math.abs(heading.y-date.y)<8,"La fecha quedó en otra línea");
          }
          const total=page.locator("#summary article:last-child strong");
          assert.equal(await total.innerText(),"$1.237.000");
          assert.equal(await page.locator("#daily tbody tr").count(),5);
          assert.equal(await page.locator("#daily tfoot td").nth(3).textContent(),"$1.237.000");
          if(width===1366)await page.selectOption("#center","1");
          else await page.click(".clinicPills [data-clinic='1']");
          await total.filter({hasText:"$295.000"}).waitFor();
          assert.equal(await page.inputValue("#center"),"1");
          await page.click(".clinicPills [data-clinic=all]");
          await total.filter({hasText:"$1.237.000"}).waitFor();
          for(const [key,name,title] of [["month","Mensual","mes"],["year","Anual","año"],["day","Diaria","día"]]){
            if(width===390)await page.selectOption(".mobileMode",key);
            else await page.locator(".modePills button").filter({hasText:name}).click();
            await page.waitForFunction(t=>document.querySelector("#summary:not([hidden]) article:last-child span")?.textContent==="Total del "+t,title);
            assert.equal(await total.innerText(),await page.locator("#daily tfoot td").nth(3).textContent());
          }
          await page.click("#actions .primary");
          await page.locator(".expenseModal[open]").waitFor();
          const destination=page.locator(".expenseModal [name=center_id]");
          assert.equal(await destination.inputValue(),"");
          await destination.selectOption("2");
          await page.locator(".expenseModal [name=category_id]:enabled").waitFor();
          assert.equal(await destination.inputValue(),"2");
          assert.ok(await page.locator(".expenseModal").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
          await page.keyboard.press("Escape");
          if(width===390){
            await page.click("#sheetNav button:last-child");
            await page.locator("nav a").first().waitFor();
            await page.click("nav a[href*='Planilla']");
          }
        }
        if(label==="Presupuestos"){
          const filter=page.locator("[name=budgetClinic]"),summary=page.locator(".budgetClinics article");
          assert.equal(await filter.inputValue(),"all");
          assert.equal(await summary.count(),clinics.length);
          assert.equal(await page.locator("#actions .primary").count(),0);
          assert.equal(await summary.getByRole("button",{name:"Agregar presupuesto"}).count(),clinics.length);
          const second=page.locator(".budgetClinics [data-clinic='2']");
          await second.getByRole("button",{name:"Agregar presupuesto"}).click();
          const dialog=page.locator("dialog[open]");
          await dialog.locator("form").waitFor();
          assert.ok((await dialog.locator("h3").innerText()).includes(await second.locator(".clinicTag").innerText()));
          const item=page.locator(".masterDetail article[data-clinic='2']").filter({hasText:"654.321"});
          if(width===1366){
            await dialog.locator("[name=amount]").fill("654321");
            const response=page.waitForResponse(r=>r.request().method()==="PUT"&&r.url().endsWith("/centers/2/budgets"));
            await dialog.getByRole("button",{name:"Guardar presupuesto"}).click();
            assert.ok((await response).ok());
          }else await page.keyboard.press("Escape");
          await item.first().waitFor();
          const before=await summary.allTextContents();
          await filter.selectOption("1");
          await item.first().waitFor({state:"detached"});
          assert.equal(await page.inputValue("#center"),"all");
          assert.deepEqual(await summary.allTextContents(),before);
          await filter.selectOption("all");
          await item.first().getByRole("button",{name:"Editar"}).click();
          assert.equal(await dialog.locator("[name=amount]").inputValue(),"654321");
          await page.keyboard.press("Escape");
          if(process.env.CF_CAPTURE)await capture("budget-check-"+width);
        }
        if(["Gastos recurrentes","Correos automáticos","Categorías","Clínicas y centros"].includes(label)){
          await page.click("#actions .primary");
          await page.locator("dialog[open] form").waitFor();
          await page.keyboard.press("Escape");
        }
        if(width===390&&["Historial de cambios","Estadísticas"].includes(label)){
          const toggle=page.locator(".auditToggle,.statToggle");
          await toggle.click();
          await page.locator("#module form.showFilters [name=start]").waitFor();
          await toggle.click();
        }
        if(label==="Usuarios e invitaciones")await page.getByText("Miembros del equipo",{exact:false}).waitFor();
        if(label==="Configuración"){
          const compact=page.locator("[name=compact]");
          await compact.setChecked(width===1366);
          await page.click("#actions .primary");
          await page.getByText("Preferencias guardadas en tu cuenta.").waitFor();
          const profile=(await (await page.request.get(url+"/api/me")).json()).data;
          assert.equal(profile.preferences.compact,width===1366);
          const host=page.locator("[name=smtp_host]");
          await host.fill("prueba"+width+".invalid");
          await page.getByRole("button",{name:"Guardar configuración general"}).click();
          await page.getByText("Configuración general guardada en la base de datos.").waitFor();
          assert.equal((await (await page.request.get(url+"/api/settings")).json()).data.smtp_host,"prueba"+width+".invalid");
        }
        if(label==="Reportes"&&width===1366){
          const promise=page.waitForEvent("download");
          await page.locator(".download").filter({hasText:"XLSX"}).click();
          const download=await promise;
          assert.equal(await download.failure(),null);
          await page.locator(".exportLog td").filter({hasText:"XLSX"}).waitFor();
        }
        const diff=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(diff<=1,label+" "+width+" desbordamiento "+diff);
      }
    }
    assert.deepEqual(invalidPaths,[]);
    assert.deepEqual(errors,[]);
    console.log("OK: menú plegable, 15 secciones en escritorio y móvil sin desbordes");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
