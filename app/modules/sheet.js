let sheetMode="day";
const sheetModes={day:"Diaria",month:"Mensual",year:"Anual"};
const clinicNames={SMPT:"Salud Mental Para Todos",MVyS:"Más Vida y Salud",CMS:"Centro Mentalidad Saludable",Prosalud:"Prosalud"};
function sheetDates(day){
  if(sheetMode==="day")return [day,day];
  if(sheetMode==="year")return [day.slice(0,4)+"-01-01",day.slice(0,4)+"-12-31"];
  const [y,m]=day.split("-").map(Number);
  return [day.slice(0,7)+"-01",new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)];
}
function sheetPercent(n,total){
  if(!total)return "—";
  return (Number((n*1000n+total/2n)/total)/10).toLocaleString("es-CL",{minimumFractionDigits:1,maximumFractionDigits:1})+"%";
}
function sheetIcon(name,label,fn){
  const b=button("",fn);
  b.title=label;b.setAttribute("aria-label",label);b.dataset.icon=name;
  return b;
}
function sheetNavigation(active="Planilla de gastos"){
  const bar=node("div");bar.id="sheetNav";bar.setAttribute("role","navigation");bar.setAttribute("aria-label","Acceso rápido");
  for(const [title,name,icon] of [["Inicio","Inicio","dashboard"],["Planilla","Planilla de gastos","table_chart"],["Historial","Historial de gastos","receipt_long"],["Estadísticas","Estadísticas","monitoring"],["Más","","apps"]]){
    const b=button(title,()=>{if(name)location.hash=name;else menu(true)});
    b.dataset.icon=icon;if(name===active||(!name&&!["Inicio","Planilla de gastos","Historial de gastos","Estadísticas"].includes(active)))b.setAttribute("aria-current","page");bar.append(b);
  }
  document.body.append(bar);
}
function clinicOptions(toolbar){
  const pills=node("div",null,"clinicPills");
  pills.setAttribute("role","group");pills.setAttribute("aria-label","Filtro por clínica");
  for(const option of center.options){
    const b=button(option.text,()=>{center.value=option.value;center.onchange()});
    b.dataset.clinic=option.value;
    b.setAttribute("aria-pressed",String(option.selected));
    pills.append(b);
  }
  toolbar.prepend(pills);
}
function periodOptions(toolbar){
  const segment=node("div",null,"modePills"),select=node("select");
  segment.setAttribute("role","group");segment.setAttribute("aria-label","Visualización");
  select.className="mobileMode";select.setAttribute("aria-label","Visualización");
  const change=value=>{sheetMode=value;render()};
  for(const [key,label] of Object.entries(sheetModes)){
    const b=button(label,()=>change(key));
    b.setAttribute("aria-pressed",String(sheetMode===key));
    segment.append(b);select.add(new Option("Vista: "+label,key));
  }
  select.value=sheetMode;select.onchange=()=>change(select.value);
  toolbar.append(segment,select);
}
function distribution(rows,total,clinics,day){
  const chart=$("#distribution");
  if(!chart)return;
  const head=node("div",null,"panelHeading");
  const date=sheetMode==="day"?day.split("-").reverse().join("/"):sheetMode==="month"?day.slice(0,7).split("-").reverse().join("/"):day.slice(0,4);
  head.append(node("h3","Distribución por clínica"),node("small",date));
  chart.replaceChildren(head);
  for(const c of clinics){
    const value=rows.filter(r=>r.clinic.id===c.id&&r.status==="active").reduce((sum,r)=>sum+BigInt(r.cut_amount)+BigInt(r.payable),0n);
    const line=node("div",null,"clinicLine"),label=node("div"),track=node("div"),fill=node("i");
    line.dataset.code=c.code;
    label.append(node("span",c.name+(c.name===c.code?"":" ("+c.code+")")),node("b",clp.format(value)+" ("+sheetPercent(value,total)+")"));
    fill.style.width=(total?Number(value*10000n/total)/100:0)+"%";
    track.append(fill);line.append(label,track);chart.append(line);
  }
}
function rowActions(line,row,grid,inline){
  const cell=line.cells[6],c=row.clinic;
  const writable=!demoMode&&c.role!=="viewer"&&["manual","import"].includes(row.origin)&&row.status==="active";
  const signature=[row.status,c.role,row.origin,inline].join("/");
  line.entry=row;
  if(cell.dataset.actions===signature)return;
  cell.dataset.actions=signature;
  const open=field=>movementDetail(line.entry,c,field);
  const view=sheetIcon("visibility","Detalle",()=>open());
  const edit=sheetIcon("edit","Editar importe",()=>inline?grid.start(line.cells[2]):open("cut_amount"));
  const comment=sheetIcon("chat_bubble_outline","Observaciones",()=>open("description"));
  const history=sheetIcon("history","Historial",()=>{
    auditFilters[c.id]={entity:"movement",key:row.id};
    if(c.id!==+center.value){center.value=String(c.id);center.onchange()}
    location.hash="Historial de cambios";
  });
  const block=sheetIcon("block",row.status==="void"?"Restaurar":"Anular",()=>open("status"));
  edit.disabled=comment.disabled=!writable;
  history.disabled=c.role!=="admin";
  block.disabled=demoMode||!writable&&!(row.status==="void"&&c.role==="admin"&&["manual","import"].includes(row.origin));
  cell.replaceChildren(view,edit,comment,history,block);
}
function sheetLabel(line,r){
  const name=[r.labels[0],r.labels[1],r.labels[3]].filter(Boolean).join(" - ");
  const state=r.status==="void"?"Anulado":r.origin==="snw"?"Automático SNW":r.origin==="recurring"?"Recurrente":r.origin==="import"?"Importado":"Confirmado";
  const signature=[name,state,r.date,r.clinic.code].join("/");
  if(line.dataset.name===signature)return;
  line.dataset.name=signature;line.dataset.code=r.clinic.code;
  const title=node("span",name,"expenseName");
  title.title=name;
  const tag=node("span",state,"expenseTag");
  tag.dataset.status=state;
  line.cells[0].replaceChildren(node("span",r.clinic.code,"clinicTag"));
  line.cells[1].replaceChildren(title,tag);
  if(sheetMode!=="day")line.cells[1].append(node("small",r.date.split("-").reverse().join("/")));
}
function prepareReport(chosen,day){
  const box=node("dialog"),title=node("h3","Enviar reporte"),info=node("p","Selecciona el reporte para revisar los datos antes de enviarlo.");
  const [start,end]=sheetDates(day);
  const path="centers/"+chosen.id+"/reports?start="+start+"&end="+end+"&all_centers="+allSelected();
  const link=node("a","Descargar PDF","outline");link.href="/api/"+path+"&fmt=pdf";
  box.append(title,info,node("p",(allSelected()?"Todas las clínicas":chosen.code)+" · "+start.split("-").reverse().join("/")+" – "+end.split("-").reverse().join("/")),link);
  if(chosen.role==="admin")box.append(button("Configurar envío",()=>{box.close();location.hash="Correos automáticos"}));
  else box.append(node("p","Solo un administrador puede configurar envíos."));
  box.append(button("Cerrar",()=>box.close()));box.onclose=()=>box.remove();
  document.body.append(box);box.showModal();
}
