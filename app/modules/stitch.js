const views={
  "Inicio":["dashboard","Resumen general"],
  "Planilla de gastos":["table_chart","Registro diario de gastos"],
  "Historial de gastos":["receipt_long","Historial de gastos"],
  "Estadísticas":["monitoring","Estadísticas y análisis financiero"],
  "Reportes":["summarize","Generación de reportes"],
  "Presupuestos":["account_balance_wallet","Control de presupuestos mensuales"],
  "Importación histórica":["upload_file","Importación histórica"],
  "Gastos recurrentes":["autorenew","Gastos recurrentes y cargos programados"],
  "Integraciones":["hub","Integraciones y sincronización"],
  "Historial de cambios":["history","Historial de cambios y auditoría"],
  "Usuarios e invitaciones":["group","Equipo, roles e invitaciones"],
  "Clínicas y centros":["domain","Centros de salud registrados"],
  "Categorías":["category","Categorías y plataformas de gasto"],
  "Correos automáticos":["mail","Correos automáticos y alertas"],
  "Configuración":["settings","Configuración general del sistema"]
};
function action(label,icon,fn,primary=false){
  const b=button(label,fn);
  b.dataset.icon=icon;
  const compact={"Nueva regla de envío":"Regla","Agregar centro":"Centro","Nuevo gasto recurrente":"Nueva","Invitar usuario":"Invitar","Nueva categoría":"Nueva","Guardar cambios":"Guardar","Exportar bitácora CSV":"CSV","Actualizar registros":"Actualizar"};
  if(compact[label])b.dataset.short=compact[label];
  if(primary)b.className="primary";
  $("#actions").append(b);return b;
}
function settingsView(chosen){
  panel.hidden=false;panel.className="settingsGrid";
  $("#message").textContent="Parámetros regionales de Chile, comportamiento de la planilla colaborativa y seguridad";
  const region=node("section"),sheet=node("section"),security=node("section");
  region.append(node("h3","Configuración regional"));
  sheet.append(node("h3","Planilla diaria y colaboración"));
  security.append(node("h3","Seguridad y retención de auditoría"));
  const item=(box,label,value)=>{
    const line=node("div",null,"setting");
    line.append(node("span",label),node("b",value));box.append(line);
  };
  const appearance=control(region,"Tema de la interfaz","appearance","select");
  for(const [key,name] of [["system","Según el sistema"],["light","Claro"],["dark","Oscuro"]])appearance.add(new Option(name,key));
  appearance.value=financeTheme.preference;
  appearance.onchange=()=>financeTheme.choose(appearance.value);
  item(region,"Idioma","Español de Chile (es-CL)");
  item(region,"Moneda","CLP · Peso chileno");
  item(region,"Zona horaria","America/Santiago");
  item(region,"Formato de fecha","DD/MM/AAAA");
  item(sheet,"Clínica seleccionada",chosen.code);
  item(sheet,"Bloqueo por celda","30 segundos");
  item(sheet,"Renovación automática","Cada 10 segundos");
  const compact=control(sheet,"Filas compactas","compact","checkbox",document.body.classList.contains("compact"));
  if(!demoMode)action("Guardar cambios","fact_check",async()=>{
    try{await savePreferences();$("#message").textContent="Preferencias guardadas en tu cuenta."}
    catch{$("#notice").textContent="No se pudieron guardar las preferencias."}
  },true);
  compact.onchange=()=>document.body.classList.toggle("compact",compact.checked);
  item(security,"Duración de sesión","8 horas");
  item(security,"Vigencia de invitaciones","48 horas");
  item(security,"Permiso actual",roles[chosen.role]);
  security.append(button("Ver historial de cambios",()=>location.hash="Historial de cambios"));
  panel.append(region,sheet,security);
  if(demoMode)panel.append(examples.densitySample(chosen.id));
  else if(profile.global_admin){
    const system=node("section");
    panel.append(system);
    systemSettings(system);
  }
}
function plot(title,values,accumulated=false,previous=[]){
  const card=node("section",null,"plot"),box=node("div",null,"lineplot");
  card.append(node("h3",title),box);
  const ns="http://www.w3.org/2000/svg";
  const svg=(parent,type,props)=>{
    const el=document.createElementNS(ns,type);
    for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
    parent.append(el);return el;
  };
  let n=0;
  const nums=Object.values(values).map(v=>accumulated?n+=Number(v):Number(v));
  const max=Math.max(1,...nums,...previous),base=10**Math.floor(Math.log10(max));
  const top=Math.ceil(max/base*2)*base/2;
  const graph=svg(box,"svg",{viewBox:"0 0 540 172",role:"img","aria-label":title});
  const axis=new Intl.NumberFormat("es-CL",{notation:"compact",maximumFractionDigits:1});
  for(let i=0;i<=4;i++){
    const y=12+33*i;
    svg(graph,"line",{x1:59,y1:y,x2:530,y2:y,stroke:"#e2e8f0","stroke-dasharray":"4 3"});
    svg(graph,"text",{x:52,y:y+4,"text-anchor":"end"}).textContent="$"+axis.format(Math.round(top*(4-i)/4));
  }
  const points=nums.map((v,i)=>[59+471*i/Math.max(1,nums.length-1),144-v/top*132]);
  if(previous.length){
    const comparison=previous.map((v,i)=>[59+471*i/Math.max(1,nums.length-1),144-v/top*132].join(",")).join(" ");
    svg(graph,"polyline",{points:comparison,stroke:"#94a3b8","stroke-width":2,fill:"none","stroke-dasharray":"5 4"});
    card.append(node("small","Azul · Periodo actual / Gris · Periodo anterior"));
  }
  const ink=accumulated?"var(--plot-green,#007361)":"var(--plot-blue,#1b5e9e)";
  const path=points.map(p=>p.join(",")).join(" ");
  svg(graph,"polygon",{points:"59,144 "+path+" "+points.at(-1)[0]+",144",fill:ink,opacity:".07"});
  svg(graph,"polyline",{points:path,stroke:ink,"stroke-width":2.4,fill:"none","stroke-linejoin":"round"});
  points.forEach(([x,y],i)=>{
    const day=Object.keys(values)[i].slice(-2);
    if(i%Math.ceil(nums.length/7)===0)svg(graph,"text",{x,y:165,"text-anchor":"middle"}).textContent=day;
    const dot=svg(graph,"circle",{cx:x,cy:y,r:3,fill:"white",stroke:ink,"stroke-width":1.5});
    svg(dot,"title",{}).textContent=day+" · "+clp.format(nums[i]);
  });
  if(!nums.some(Boolean))card.append(node("small","Sin gastos en el periodo"));
  return card;
}
function breakdown(title,entries,ring=false){
  const card=node("section",null,"breakdown"),list=node("div"),wrap=node("div",null,ring?"ringWrap":"");
  card.append(node("h3",title),wrap);
  const colors=["#00467d","#007e72","#d48b21","#6654a2","#578fa6"];
  const rows=Object.entries(entries),sum=rows.reduce((a,[,v])=>a+Number(v),0);
  const slices=[];let at=0;
  rows.forEach(([label,v],i)=>{
    const line=node("div",null,"bar"),pct=sum?100*Number(v)/sum:0;
    const color="var(--series-"+i%colors.length+","+colors[i%colors.length]+")",bar=node("i");
    bar.style.width=pct+"%";bar.style.background=color;
    line.style.setProperty("--ink",color);
    line.append(node("span",label),node("b",clp.format(BigInt(v))));
    if(!ring)line.append(bar);
    list.append(line);slices.push(color+" "+at+"% "+(at+pct)+"%");at+=pct;
  });
  if(ring){
    const circle=node("div",null,"donut");
    if(sum)circle.style.background="conic-gradient("+slices.join(",")+")";
    wrap.append(circle);
  }
  wrap.append(list);
  if(!rows.length)list.append(node("small","Sin gastos en el periodo"));
  return card;
}

async function dashboard(chosen,current){
  const path="centers/"+chosen.id,period=month.value;
  panel.hidden=false;panel.className="dashboard";
  const consolidated=allSelected();
  const clinics=consolidated?profile.centers:[chosen];
  const scopeLabel=consolidated?"Todas las clínicas":chosen.code;
  const periodFilter=node("input");periodFilter.type="month";periodFilter.value=period;
  periodFilter.setAttribute("aria-label","Mes del resumen");
  periodFilter.onchange=()=>{if(periodFilter.value){month.value=periodFilter.value;render()}};
  $("#actions").append(periodFilter);
  const exportLink=node("a","Exportar","outline");
  exportLink.dataset.icon="download";$("#actions").append(exportLink);
  const health=await get("health");
  if(current!==generation)return;
  const iso=d=>new Date(d).toISOString().slice(0,10);
  const [y,m]=period.split("-").map(Number);
  const start=period+"-01",last=iso(Date.UTC(y,m,0));
  const day=health.date.startsWith(period)?health.date:last;
  const monday=iso(Date.parse(day)-((new Date(day).getUTCDay()+6)%7)*86400000);
  const year=period.slice(0,4)+"-01-01";
  const url=(a,b)=>path+"/reports?start="+a+"&end="+b+"&all_centers="+consolidated;
  if(demoMode)exportLink.remove();else exportLink.href="/api/"+url(start,day)+"&fmt=xlsx";
  const fmt=d=>d.split("-").reverse().join("/");
  const money=v=>clp.format(BigInt(v));
  let ticket=0;
  async function update(){
    const req=++ticket;
    const [monthData,annual,weekly,parts]=await Promise.all([
      get(url(start,day)),get(url(year,day)),get(url(monday,day)),
      Promise.all(clinics.map(async clinic=>{
        const base="centers/"+clinic.id;
        const [rows,limits,changes]=await Promise.all([
          get(base+"/movements?start="+start+"&end="+day),
          get(base+"/budgets?month="+start),clinic.role==="admin"?get(base+"/history?limit=4"):[]]);
        return {clinic,rows,limits,changes};
      }))]);
    const rows=parts.flatMap(({clinic,rows})=>rows.slice(demoMode?-40:-5).map(r=>({...r,clinic})))
      .sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
    const changes=parts.flatMap(({clinic,changes})=>changes.map(r=>({...r,clinic})))
      .sort((a,b)=>b.time.localeCompare(a.time)).slice(0,4);
    if(current!==generation||req!==ticket)return;
    const {groups:g}=monthData,days=Object.keys(g.daily).length;
    const total=BigInt(monthData.total),prior=BigInt(monthData.previous),diff=total-prior;
    const avg=days?(total+BigInt(Math.floor(days/2)))/BigInt(days):0n;
    const percent=prior?new Intl.NumberFormat("es-CL",{maximumFractionDigits:1,signDisplay:"exceptZero"}).format(Number(diff)*100/Number(prior))+" %":"—";
    const time=new Date(monthData.cutoff).toLocaleTimeString("es-CL",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"America/Santiago"});
    $("#message").textContent=(monthData.rows?"Consolidado financiero al "+fmt(day):"No hay movimientos en este periodo.") ;
    const cards=node("div",null,"metrics");
    const data=[
      [day===health.date?"Gastos de hoy":"Gastos del día",money(g.daily[day]||0),fmt(day),"today"],
      ["Gastos de la semana",money(weekly.total),fmt(monday).slice(0,5)+" – "+fmt(day).slice(0,5),"date_range"],
      ["Gastos del mes",money(total),fmt(start).slice(0,5)+" – "+fmt(day),"calendar_month"],
      ["Gastos del año",money(annual.total),fmt(year)+" – "+fmt(day),"monitoring"],
      ["Promedio diario",days?money(avg):"—",days===1?"1 día con registros":days+" días con registros","payments"],
      ["Variación vs periodo anterior",percent,(diff>0?"+":"")+money(diff)+" · "+day.slice(-2)+" días","monitoring"],
      ["Pendientes de confirmar",money(monthData.pending),"Estimaciones por conciliar","schedule"],
      ["Proyección cierre mensual",days?money(avg*BigInt(last.slice(-2))):"—","Promedio × "+last.slice(-2)+" días","summarize"]
    ];
    const previousDay=iso(Date.parse(day)-86400000);
    const compare=[[g.daily[day]||0,annual.groups.daily[previousDay]], [weekly.total,weekly.previous],
      [monthData.total,monthData.previous],[annual.total,annual.previous]];
    for(const [i,[label,value,detail,icon]] of data.entries()){
      const card=node("article"),title=node("h3",label),line=node("div",null,"metricLine");
      title.dataset.icon=icon;line.append(node("strong",value));
      if(compare[i]&&Number(compare[i][1])){
        const [actual,base]=compare[i],change=(Number(actual)/Number(base)-1)*100;
        const tag=node("span",change.toLocaleString("es-CL",{maximumFractionDigits:1,signDisplay:"exceptZero"})+" %","pill "+(change>0?"negative":"success"));
        tag.title="Periodo anterior de igual duración · "+money(base);
        line.append(tag);
      }
      card.append(title,line,node("small",detail));cards.append(card);
    }
    const series={};
    for(let t=Date.parse(start);t<=Date.parse(day);t+=86400000)series[iso(t)]=g.daily[iso(t)]||"0";
    const comparison=Object.fromEntries(profile.centers.map(c=>[c.code,0]));
    if(!consolidated){
      const totals=await get(path+"/reports?start="+start+"&end="+day+"&all_centers=true");
      if(current!==generation||ticket!==req)return;
      Object.assign(comparison,totals.groups.clinics);
    }else Object.assign(comparison,g.clinics);
    const plots=node("div",null,"plots");
    plots.append(plot("Evolución de gastos diarios",series),breakdown("Comparación entre clínicas",comparison),
      breakdown("Distribución por categoría",g.categories,true),plot("Evolución de gastos acumulados",series,true));
    const latest=node("section"),table=node("table"),wrap=node("div",null,"scroll");
    const head=table.createTHead().insertRow(),body=table.createTBody();
    for(const title of ["Fecha",...(consolidated?["Clínica"]:[]),"Categoría","Canal","Total",""])head.append(node("th",title));
    for(const r of rows.slice(demoMode?-40:-5).reverse()){
      const tr=body.insertRow();
      for(const v of [fmt(r.date),...(consolidated?[r.clinic.code]:[]),...r.labels.slice(0,2),money(BigInt(r.cut_amount)+BigInt(r.payable))])tr.insertCell().textContent=v;
      tr.insertCell().append(button("Detalle",()=>movementDetail(r,r.clinic)));
    }
    latest.append(node("h3","Últimos gastos registrados · "+scopeLabel));
    mobileRows(table);wrap.append(table);latest.append(rows.length?wrap:node("p","No hay gastos registrados en esta selección."));
    const alerts=node("section");
    alerts.append(node("h3","Alertas presupuestarias · "+scopeLabel));
    for(const {clinic,limits} of parts)for(const item of limits.items.filter(item=>item.alerts.length))alerts.append(node("p",clinic.code+" · "+item.name+" · "+item.alerts.join(" %, ")+" %"));
    if(alerts.children.length===1)alerts.append(node("p","Sin umbrales alcanzados."));
    const bottom=node("div",null,"plots");bottom.append(latest,alerts);
    const activity=node("div",null,"plots");
    if(chosen.role==="admin"){
      const history=node("section");
      history.append(node("h3","Últimas modificaciones · "+scopeLabel));
      for(const row of changes){
        const line=node("div",null,"setting");
        line.append(node("span",row.clinic.code+" · "+row.name+" · "+displayCode(row.entity)+" #"+row.key),node("small",timeCL(row.time)));
        history.append(line);
      }
      if(!changes.length)history.append(node("p","Todavía no hay modificaciones."));
      history.append(button("Ver historial",()=>location.hash="Historial de cambios"));
      activity.append(history);
    }
    const snw=node("section");
    snw.append(node("h3","Sincronización SNW · "+scopeLabel));
    for(const {clinic,limits} of parts){
      const warning=limits.warnings.find(v=>v.startsWith("SNW"));
      snw.append(node("p",clinic.code+" · "+(warning||"Hay entregas registradas en las últimas 24 horas.")));
    }
    snw.append(button("Ver integraciones",()=>location.hash="Integraciones"));
    activity.append(snw);
    panel.replaceChildren(cards,plots,bottom,activity);
    if(monthData.rows)$("#message").textContent+=" · "+time+" (Santiago de Chile) · Moneda CLP";
  }
  panel.refresh=update;
  panel.refreshAll=()=>!panel.contains(document.activeElement)&&update();
  await update();
}

function timeCL(value){
  return new Date(value).toLocaleString("es-CL",{timeZone:"America/Santiago",hour12:false,
    year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).replaceAll("-","/");
}
function teamView(chosen,current){
  const base="centers/"+chosen.id;
  panel.hidden=false;
  let revision=0;
  function makeTable(title,fields){
    const card=node("section"),wrap=node("div",null,"scroll"),table=node("table");
    const header=table.createTHead().insertRow();
    for(const label of fields)header.append(node("th",label));
    wrap.append(table);card.append(node("h3",title),wrap);
    return {card,body:table.createTBody()};
  }
  async function load(){
    const ticket=++revision;
    try{
      const data=await get(base+"/team");
      if(current!==generation||ticket!==revision)return;
      const members=makeTable("Miembros del equipo · "+chosen.code,["Nombre","Correo","Rol","Estado","Acciones"]);
      for(const user of data.members){
        const row=members.body.insertRow();
        for(const val of [user.name,user.email,roles[user.role]])row.insertCell().textContent=val;
        row.insertCell().append(node("span",user.active?"Activo":"Inactivo",user.active?"pill success":"pill"));
        const actions=row.insertCell();
        if(demoMode)actions.textContent="—";
        else if(user.id===profile.id)actions.textContent="Mi cuenta";
        else actions.append(button("Revocar acceso",async()=>{
          if(!confirm("¿Revocar el acceso de "+user.name+" a "+chosen.code+"?"))return;
          try{await write(base+"/members/"+user.id,undefined,"DELETE");await load()}catch{}
        }));
      }
      const pending=makeTable("Invitaciones pendientes",["Correo","Rol","Vencimiento","Estado","Acciones"]);
      for(const invite of data.invitations){
        const row=pending.body.insertRow();
        for(const val of [invite.email,roles[invite.role],timeCL(invite.expires)])row.insertCell().textContent=val;
        row.insertCell().append(node("span",invite.expired?"Vencida":"Pendiente","pill warn"));
        const actions=row.insertCell();
        if(!demoMode)for(const [name,verb] of [["Reenviar","resend"],["Cancelar","cancel"]]){
          actions.append(button(name,async()=>{
            if(!confirm("¿"+name+" la invitación de "+invite.email+" para todas sus clínicas?"))return;
            try{await write("invitations/"+invite.id+"/"+verb,{});await load()}catch{}
          }));
        }
      }
      if(!data.invitations.length)pending.card.append(node("p","No hay invitaciones pendientes."));
      mobileRows(members.body.parentElement);mobileRows(pending.body.parentElement);
      const active=data.members.filter(u=>u.active);
      const layout=node("div",null,"masterDetail");
      layout.append(members.card,pending.card);
      panel.replaceChildren(viewMetrics([
        ["Usuarios activos",active.length,chosen.code],
        ["Invitaciones pendientes",data.invitations.filter(i=>!i.expired).length,"Vigencia de 48 horas"],
        ["Administradores",active.filter(u=>u.role==="admin").length,"Acceso administrativo"],
        ["Editores",active.filter(u=>u.role==="editor").length,"Edición de planilla"]
      ]),layout);
    }catch{
      if(current===generation)panel.textContent="No se pudo consultar el equipo. Comprueba la versión del servidor.";
    }
  }
  panel.refresh=load;
  load();
}

function mobileRows(table){
  const labels=Array.from(table.tHead.rows[0].cells,cell=>cell.textContent);
  table.classList.add("responsiveTable");
  for(const row of table.tBodies[0].rows){
    for(const cell of row.cells)cell.dataset.label=labels[cell.cellIndex]||"Acciones";
  }
}

function displayCode(value){
  const names={
    manual:"Manual",import:"Importación",recurring:"Recurrente",snw:"SNW",admin:"Administración",
    catalog:"Catálogo",categories:"Categorías",channels:"Canales",subcategories:"Subcategorías",
    centers:"Clínicas",schedule:"Programación",movement:"Movimiento",invitation:"Invitación",
    membership:"Acceso",period:"Periodo",note:"Nota",budget:"Presupuesto",recurrence:"Recurrencia",
    create:"Creación",update:"Actualización",status:"Estado",description:"Descripción",move:"Traslado",
    arrival:"Recepción",invite:"Invitación",cancel:"Cancelación",resend:"Reenvío",revoke:"Revocación",
    cut_amount:"Gasto de corte",payable:"Por pagar",confirm:"Confirmación",estimate:"Estimación",
    configure:"Configuración",reverse:"Reversión",toggle:"Cambio de estado",activate:"Activación",
    sent:"Enviado",sending:"En proceso",failed:"Fallido",uncertain:"Entrega por verificar"
  };
  return Object.hasOwn(names,value)?names[value]:value;
}
