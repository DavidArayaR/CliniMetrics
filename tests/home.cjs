const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const backend=process.env.CF_UI_TEST_URL;
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(backend||""))throw Error("Usar el servidor temporal de pruebas");
// La aplicación se configura con la IP. Comprobar la sesión y WebSocket por el alias.
const url=backend.replace("127.0.0.1","localhost");
(async()=>{
  const browser=await chromium.launch({channel:"msedge"});
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{});
      page.setDefaultTimeout(5000);
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      for(const hash of ["#invite=demo","#reset=demo",""]){
        await page.goto("about:blank");
        await page.goto(url+"/access"+hash);
        const password=page.locator("#password");
        const toggle=page.locator("#passwordToggle");
        assert.equal(await password.getAttribute("type"),"password");
        await password.fill("Clave_de_prueba");
        await page.getByRole("button",{name:"Mostrar contraseña"}).click();
        assert.equal(await password.getAttribute("type"),"text");
        assert.equal(await password.inputValue(),"Clave_de_prueba");
        await page.getByRole("button",{name:"Ocultar contraseña"}).press("Space");
        assert.equal(await password.getAttribute("type"),"password");
        assert.equal(await password.inputValue(),"Clave_de_prueba");
        const field=await password.boundingBox(),eye=await toggle.boundingBox();
        assert.ok(eye.x>=field.x&&eye.x+eye.width<=field.x+field.width&&eye.y>=field.y&&eye.y+eye.height<=field.y+field.height);
        await toggle.click();
        await page.click("#other");
        if(!hash){
          assert.ok(await toggle.isHidden());
          await page.click("#other");
        }
        assert.equal(await password.getAttribute("type"),"password");
      }
      await page.goto(url);
      await page.waitForURL(url+"/access");
      await page.fill('[name=email]',mobile?"guest@example.invalid":"test@example.invalid");
      await page.fill('[name=password]',mobile?"Reemplazo_test_123":"SoloPrueba_1024");
      await page.click("button[type=submit]");
      await page.waitForURL(url+"/");
      if(mobile){
        await page.getByText("No tienes centros asignados.").waitFor();
      }else{
        await page.getByText("En línea").waitFor();
        await page.fill("#month","2026-12");
        await page.dispatchEvent("#month","change");
        await page.locator(".metrics article").filter({hasText:"Gastos del mes"}).getByText("$25.000",{exact:true}).waitFor();
        await page.click("nav a[href*='Planilla']");
        await page.fill("[name=day]","2026-12-18");
        await page.dispatchEvent("[name=day]","change");
        await page.locator("#daily tbody tr").first().waitFor();
        assert.equal(await page.locator("#daily th").count(),7);
        await page.click("#daily button");
        await page.selectOption("dialog[open] [name=field]","status");
        await page.fill("dialog[open] [name=reason]","Prueba");
        await page.click("dialog[open] .primary");
        await page.getByText("Sin movimientos para esta selección.").waitFor();
        await page.check("[name=void]");
        await page.click("#daily button");
        await page.fill("dialog[open] [name=reason]","Restaurar");
        await page.click("dialog[open] .primary");
        await page.getByRole("button",{name:"Detalle",exact:true}).first().waitFor();
        await page.click("#actions .primary");
        const clinic=page.locator(".expenseModal [name=center_id]");
        assert.equal(await clinic.inputValue(),"");
        assert.ok(await page.getByRole("button",{name:"Guardar gasto"}).isDisabled());
        await clinic.selectOption("1");
        await page.selectOption("[name=category_id]","1");
        await page.selectOption("[name=channel_id]","1");
        await page.fill("[name=description]","Borrador");
        await clinic.selectOption("2");
        await page.waitForSelector("[name=description]:enabled");
        assert.equal(await page.inputValue("[name=description]"),"");
        await clinic.selectOption("1");
        await page.waitForSelector("[name=description]:enabled");
        await page.locator("[name=description]").evaluate(el=>{window.editing=el;el.focus();el.setSelectionRange(1,5)});
        const change=async active=>page.request.put(url+"/api/centers/1/catalog/links",{data:{category_id:1,channel_id:1,active}});
        assert.ok((await change(false)).ok());
        await page.getByText(/Conservamos tu borrador/).waitFor();
        assert.equal(await page.inputValue("[name=description]"),"Borrador");
        assert.ok(await page.locator("[name=description]").evaluate(el=>el===window.editing&&document.activeElement===el&&el.selectionStart===1&&el.selectionEnd===5));
        assert.ok((await change(true)).ok());
        await page.keyboard.press("Escape");
        await page.click("nav a[href*='Categor']");
        await page.locator(".cards article").first().waitFor();
        await page.locator(".cards article button").first().click();
        await page.fill("dialog[open] [name=name]","Anuncios");
        await page.click("dialog[open] .primary");
        await page.getByText("Anuncios",{exact:true}).first().waitFor();
        await page.click("nav a[href*='Historial%20de%20cambios']");
        await page.fill("[name=entity]","movement");
        assert.ok((await change(true)).ok());
        await page.fill("[name=key]","1");
        assert.equal(await page.inputValue("[name=entity]"),"movement");
        await page.click("#module .primary");
        await page.getByText("4 cambios",{exact:true}).waitFor();
        await page.click("nav a[href*='Inicio']");
        await page.selectOption("#center","2");
        await page.getByText("No hay movimientos en este periodo.").waitFor();
        await page.getByText("Usuarios e invitaciones",{exact:true}).first().click();
        await page.getByRole("button",{name:"Invitar usuario",exact:true}).click();
        await page.fill("#invite [name=email]","demo@example.invalid");
        await page.click("#invite button[type=submit]");
        await page.getByText("Correo no disponible.").waitFor();
        assert.equal(await page.inputValue("#invite [name=email]"),"demo@example.invalid");
        await page.click("#cancelInvite");
        await page.click("nav a[href*='Planilla']");
        await page.fill("[name=day]","2026-11-19");
        await page.dispatchEvent("[name=day]","change");
        await page.locator("form[data-day='2026-11-19']").waitFor({state:"attached"});
        await page.click("#actions .primary");
        assert.equal(await clinic.inputValue(),"2");
        await clinic.selectOption("1");
        await page.selectOption("[name=category_id]","1");
        await page.selectOption("[name=channel_id]","1");
        const cut=page.locator(".expenseModal [name=cut_amount]");
        assert.equal(await cut.getAttribute("aria-label"),"Pagado");
        assert.equal(await page.locator("#summary [data-icon=fact_check]").textContent(),"Pagado");
        const payable=page.locator(".expenseModal [name=payable]");
        await cut.fill("9007199254740993");
        assert.equal(await cut.inputValue(),"$9.007.199.254.740.993");
        await cut.fill("");
        await cut.pressSequentially("317000");
        assert.equal(await cut.inputValue(),"$317.000");
        await payable.fill("0");
        assert.equal(await payable.inputValue(),"$0");
        await payable.fill("$1.250.000");
        assert.equal(await payable.inputValue(),"$1.250.000");
        await page.fill(".expenseModal [name=description]","Prueba destino");
        await page.getByRole("button",{name:"Guardar gasto"}).click();
        await page.locator("#daily tbody tr").filter({hasText:"317"}).first().waitFor();
        assert.equal(await page.inputValue("#center"),"1");
        for(const id of [1,2]){
          const rows=await (await page.request.get(url+"/api/centers/"+id+"/movements?day=2026-11-19")).json();
          assert.equal(rows.data.filter(r=>r.description==="Prueba destino").length,id===1?1:0);
          if(id===1){
            const expense=rows.data.find(r=>r.description==="Prueba destino");
            assert.equal(String(expense.cut_amount),"317000");
            assert.equal(String(expense.payable),"1250000");
          }
        }
        assert.equal(await page.locator("#permission").textContent(),"Administrador");
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(mobile)await page.click("#menu");
      await page.click("#logout");await page.click("#confirm");await page.waitForURL(url+"/access");
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log("OK: inicio, sesión, totales, cambio de centro, cuenta sin acceso y móvil");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
