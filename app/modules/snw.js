async function snwPanel(chosen,current){
  const clinics=allSelected()?profile.centers:[chosen];
  const scope=allSelected()?"Todas las clínicas":chosen.code;
  const feeds=await Promise.all(clinics.map(async c=>({c,items:(await get("centers/"+c.id+"/snw")).filter(r=>r.date.startsWith(month.value))})));
  if(current!==generation)return;
  const rows=feeds.flatMap(({c,items})=>items.map(r=>({...r,clinic:c}))).sort((a,b)=>b.date.localeCompare(a.date));
  $("#message").textContent="SNW (WhatsApp API) · "+scope+" · "+rows.length+" envíos del periodo";
  panel.hidden=false;
  const wrap=node("div",null,"scroll"),table=node("table"),head=table.createTHead().insertRow();
  for(const label of ["Clínica","Fecha","Referencia","Mensajes","Costo unitario","Estimación","Confirmado","Diferencia","Última sincronización","Estado"])head.append(node("th",label));
  const body=table.createTBody();
  for(const r of rows){
    const tr=body.insertRow(),confirmed=r.confirmed!==null;
    for(const v of [r.clinic.code,r.date.split("-").reverse().join("/"),r.reference,r.messages,r.unit.replace(/0+$/,"").replace(/\.$/,"").replace(".",","),clp.format(BigInt(r.estimate)),
        confirmed?clp.format(BigInt(r.confirmed)):"—",confirmed?clp.format(BigInt(r.confirmed)-BigInt(r.estimate)):"—",
        timeCL(r.synced)])tr.insertCell().textContent=v;
    tr.insertCell().append(button(confirmed?"Conciliado":"Pendiente",()=>snwDetail(r,r.clinic)));
  }
  const latest=rows.map(r=>r.synced).sort().at(-1);
  action("Actualizar registros","sync",render,true);
  panel.append(viewMetrics([
    ["Centros con envíos",feeds.filter(f=>f.items.length).length+" / "+feeds.length,"SNW"],
    ["Última sincronización SNW",latest?timeCL(latest):"—",month.value],
    ["Gastos importados",rows.length,"Registros SNW"],
    ["Por conciliar",rows.filter(r=>r.confirmed===null).length,"Estimaciones pendientes"]
  ]));
  const cards=node("div",null,"cards");
  for(const [name,text] of [["SNW (WhatsApp API)",rows.length?"Último registro · "+rows[0].date.split("-").reverse().join("/"):"Sin registros recibidos"],
    ["Meta Ads","Publicidad · Registro manual"],["Google Ads","Publicidad · Registro manual"],
    ["WhatsApp API","CRM · Registro manual independiente de SNW"]]){
    const card=node("article");card.append(node("h3",name),node("p",text));cards.append(card);
  }
  mobileRows(table);wrap.append(table);panel.append(cards,viewTable("Integración SNW (WhatsApp API) — Desglose por clínica",
    ["Clínica","Cantidad de mensajes","Estimado","Confirmado","Por conciliar"],feeds.map(({c,items})=>[
      c.code,totalOf(items,"messages").toLocaleString("es-CL"),clp.format(totalOf(items,"estimate")),
      clp.format(totalOf(items,"confirmed")),items.filter(r=>r.confirmed===null).length])),
    node("h3","Bitácora de sincronizaciones recientes · "+scope),wrap);
}
function snwDetail(r,chosen){
  const box=node("dialog");
  box.append(node("h2","SNW · "+r.reference),node("p","Estimación original "+clp.format(BigInt(r.initial))+" · Vigente "+clp.format(BigInt(r.estimate))));
  if(r.confirmed!==null)box.append(node("p","Factura "+r.invoice+" · "+clp.format(BigInt(r.confirmed))));
  else if(!demoMode&&chosen.role==="admin"){
    const form=node("form"),output=node("p"),save=node("button","Confirmar importe","primary");
    for(const [name,label] of [["invoice","Referencia de factura"],["cut_amount","Gasto de corte"],["payable","Por pagar"]]){
      const el=control(form,label,name);el.required=true;
      if(name!=="invoice"){el.pattern="0|[1-9][0-9]{0,18}";el.inputMode="numeric"}
    }
    form.append(output,save);box.append(form);
    form.oninput=()=>{
      const a=form.elements.cut_amount.value,b=form.elements.payable.value;
      output.textContent=amountValid(a)&&amountValid(b)?"Total real "+clp.format(BigInt(a)+BigInt(b)):"";
    };
    form.onsubmit=async e=>{
      e.preventDefault();save.disabled=true;
      try{
        await write("centers/"+chosen.id+"/snw/"+r.id+"/confirm",{...Object.fromEntries(new FormData(form)),version:r.version});
        box.close();render();
      }catch(err){output.textContent=err.message;save.disabled=false}
    };
  }
  box.append(button("Cerrar",()=>box.close()));box.onclose=()=>box.remove();
  document.body.append(box);box.showModal();
}
