const gmailErrors={
  GMAIL_ORIGIN:"Abre CliniMetrics en su URL base registrada en Google. Reinicia el servidor si cambiaste el dominio.",
  GMAIL_KEY:"No se puede acceder al cifrado de credenciales del servicio.",
  GMAIL_PERMISSION:"Verifica que Gmail API esté habilitada y autoriza la lectura.",
  GMAIL_AUTH:"Vuelve a conectar Gmail para renovar el permiso.",
  GMAIL_NETWORK:"No se pudo consultar Google. Revisa la conexión y las credenciales.",
  GMAIL_UNVERIFIED:"Se omitieron mensajes que no pasaron las comprobaciones del recibo.",
  GMAIL_BUSY:"Ya hay una consulta en curso.",
  GMAIL_READ:"No se pudo procesar el buzón. Se reintentará automáticamente.",
  DUPLICATE:"Ese WABA ya tiene una asociación.",
  INVALID_INPUT:"Revisa los datos ingresados."
};
function watchGmail(){
  const update=async()=>{
    if(document.hidden)return;
    try{
      const {pending}=await get("gmail/alerts");
      const alerts=$("#alerts");
      alerts.title=pending?"Recibos de Meta por revisar · "+pending:"Avisos";
      alerts.classList.toggle("metaPending",pending>0);
    }catch{}
  };
  update();
  setInterval(update,60000);
}
async function gmailSettings(section,offset=0,message="",range=null){
  const title=node("h3","Historial de pagos de Meta · WhatsApp"),status=node("p",message);
  status.setAttribute("role","status");
  section.replaceChildren(title,status);
  let data;
  try{data=await get("gmail?"+new URLSearchParams({offset,...range}))}
  catch{status.textContent="No se pudo cargar la integración. Comprueba las migraciones.";return}
  if(!section.isConnected)return;
  const controls=node("div",null,"metaControls");
  section.classList.add("metaSettings");
  let busy=false;
  async function run(path,method="POST",payload={},done="Guardado."){
    if(busy)return;
    busy=true;status.textContent="Procesando…";
    try{
      const result=await requestJSON("gmail"+path,method,payload);
      if(path==="/start"){location.assign(result);return}
      if(path.startsWith("/sync"))done="Nuevos recibos · "+result.added+" · Omitidos en la verificación · "+result.skipped;
      await gmailSettings(section,offset,done,range);
    }catch(e){status.textContent=gmailErrors[e.code]||"No se completó la operación. Actualiza la vista y revisa los permisos."}
    finally{busy=false}
  }
  section.append(node("p",data.mailbox?"Conectado a "+data.mailbox+" · Consulta automática cada hora":"Conecta el buzón que recibe los comprobantes de las clínicas."));
  if(data.last)section.append(node("p","Última consulta · "+timeCL(data.last)));
  if(data.error)section.append(node("p",gmailErrors[data.error]||"Revisa la conexión."));
  if(!data.mailbox){
    section.append(node("p","Carga el JSON del cliente web de Google. El permiso de lectura abarca el buzón. CliniMetrics consulta solo los recibos de WhatsApp."));
    const file=control(controls,"Cliente OAuth de Google","gmail_client","file");
    file.accept=".json,application/json";
    file.onchange=async()=>{
      if(!file.files.length)return;
      try{
        const {web}=JSON.parse(await file.files[0].text());
        if(!web?.client_id||!web.client_secret)throw Error();
        if(!web.redirect_uris?.includes(cfURLs.absolute("/api/gmail/callback"))){
          status.textContent="Registra en Google "+cfURLs.absolute("/api/gmail/callback")+" y descarga el JSON actualizado.";return;
        }
        await run("/client","PUT",{client_id:web.client_id,client_secret:web.client_secret},"Cliente guardado. Conecta tu cuenta.");
      }catch{status.textContent="Selecciona el JSON de una aplicación web de Google."}
      finally{file.value=""}
    };
  }
  if(data.configured)controls.append(button(data.mailbox?"Renovar acceso":"Conectar con Google",()=>run("/start")));
  if(data.mailbox){
    controls.append(button("Consultar ahora",()=>run("/sync")),button("Importar historial",()=>run("/sync?history=true")));
    if(data.more)section.append(node("p","Quedan páginas por consultar. La siguiente se importará automáticamente."));
  }
  if(data.configured)controls.append(button("Desconectar",()=>{
    if(confirm("¿Eliminar las credenciales locales? Se conservarán los recibos. Puedes revocar el permiso en tu cuenta de Google."))run("","DELETE",{},"Credenciales eliminadas.");
  }));
  section.append(controls);
  const dates=node("form",null,"metaControls"),feedback=node("p");
  feedback.setAttribute("role","status");
  const account=control(dates,"Cuenta de WhatsApp","received_waba","select");
  account.add(new Option("Todas las cuentas",""));
  for(const a of data.accounts){
    account.add(new Option(a.system+" · "+a.clinic_name,a.waba));
  }
  if(range?.waba)account.value=range.waba;
  const start=control(dates,"Desde","received_start","date",range?.start||"");
  const end=control(dates,"Hasta (opcional)","received_end","date",range?.end||"");
  start.min="1971-01-01";
  end.min=start.value;
  const search=node("button","Buscar en Gmail","primary");
  const results=node("div");
  const reset=button("Ver todos",()=>{
    account.value=start.value=end.value="";
    filterSaved();
  });
  if(data.mailbox)dates.append(search);
  dates.append(reset);
  let revision=0,timer;
  function filterSaved(){
    clearTimeout(timer);
    const current=++revision;
    end.min=start.value;
    reset.hidden=!account.value&&!start.value&&!end.value&&!start.validity.badInput&&!end.validity.badInput;
    feedback.textContent="";
    results.replaceChildren();
    if(!start.validity.valid||!end.validity.valid||(!start.value&&end.value)){
      feedback.textContent=!start.value?"Selecciona la fecha inicial.":"Revisa el intervalo de fechas.";
      return;
    }
    const filter={};
    if(account.value)filter.waba=account.value;
    if(start.value)filter.start=start.value;
    if(end.value)filter.end=end.value;
    feedback.textContent="Filtrando recibos...";
    timer=setTimeout(async()=>{
      if(!dates.isConnected)return;
      try{
        const response=await get("gmail?"+new URLSearchParams(filter));
        if(current!==revision||!dates.isConnected)return;
        range=Object.keys(filter).length?filter:null;
        offset=0;
        feedback.textContent="";
        renderReceipts(response);
      }catch{
        if(current===revision)feedback.textContent="No se pudieron cargar los recibos.";
      }
    },250);
  }
  reset.hidden=!range;
  dates.oninput=filterSaved;
  dates.onsubmit=e=>e.preventDefault();
  search.type="button";
  search.onclick=async()=>{
    if(busy||!dates.reportValidity())return;
    if(!start.value){feedback.textContent="Selecciona la fecha inicial.";return}
    clearTimeout(timer);
    revision++;
    const filter={};
    if(start.value)filter.start=start.value;
    if(end.value)filter.end=end.value;
    busy=true;
    for(const field of dates.elements)field.disabled=true;
    try{
      let added=0,skipped=0,cursor=null,page=0;
      do{
        feedback.textContent="Consultando Gmail · Página "+(++page);
        const result=await requestJSON("gmail/search","POST",{...filter,cursor});
        added+=result.added;skipped+=result.skipped;
        cursor=result.cursor;
      }while(cursor&&section.isConnected);
      if(account.value)filter.waba=account.value;
      if(section.isConnected)await gmailSettings(section,0,
        "Nuevos recibos · "+added+" · Omitidos en la verificación · "+skipped,filter);
    }catch(error){
      feedback.textContent=gmailErrors[error.code]||"No se pudo completar la búsqueda. Puedes repetirla sin duplicar recibos.";
    }finally{
      busy=false;
      for(const field of dates.elements)field.disabled=false;
    }
  };
  const price=n=>n==null?"-":clp.format(BigInt(n));
  section.append(node("h3","Buscar por fecha de recepción"),
    node("p","Hora de Chile. Deja Hasta vacío para buscar un solo día. La búsqueda en Gmail importa todas las cuentas del intervalo y luego filtra la vista."),
    dates,feedback,results);
  renderReceipts(data);
  function renderReceipts(data){
    results.replaceChildren();
    const totals=data.totals;
    results.append(node("h3",totals.count+" recibos · "+data.pending+" por revisar"),
    node("strong","Total facturado "+price(totals.total)+" · Neto "+price(totals.subtotal)+" · IVA "+price(totals.vat)),
    ...(totals.invalid?[node("p","Recibos excluidos del total por formato incompleto: "+totals.invalid)]:[]),
    node("p","Compara el importe facturado con los gastos del mismo período. Revisar un recibo no confirma el cargo bancario ni cambia la planilla."),
    button("Actualizar lista",()=>gmailSettings(section,offset,"",range)));
    if(!data.receipts.length)results.append(node("p",range?"Sin recibos para estos filtros.":"Sin recibos en esta página."));
    for(const r of data.receipts){
      const card=node("article");
      card.append(node("strong",(r.clinic?r.clinic+" · "+r.system:"WABA sin asociar · "+r.waba)+" · "+price(r.total)),
        node("p","Recibido "+timeCL(r.received)+(r.clinic?" · WABA "+r.waba:"")));
      if(r.issue)card.append(node("p","Revisa el formato y los importes en Gmail."));
      else{
        card.append(node("p",r.start+" a "+r.end+" · Neto "+price(r.subtotal)+" · IVA "+price(r.vat)));
        if(r.clinic)card.append(node("p","En planilla "+price(r.registered)+(r.registered==null?"":" · Diferencia con el neto "+price(BigInt(r.subtotal)-BigInt(r.registered)))));
        if(r.reviewed)card.append(node("span","Revisado"));
        else if(r.clinic)card.append(button("Marcar revisado",()=>run("/review/"+r.id)));
      }
      results.append(card);
    }
    if(offset)results.append(button("Anteriores",()=>gmailSettings(section,offset-50,"",range)));
    if(data.next)results.append(button("Siguientes",()=>gmailSettings(section,offset+50,"",range)));
  }
}
