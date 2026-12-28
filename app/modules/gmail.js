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
async function gmailSettings(section,offset=0,message=""){
  const title=node("h3","Meta · Recibos de WhatsApp"),status=node("p",message);
  status.setAttribute("role","status");
  section.replaceChildren(title,status);
  let data;
  try{data=await get("gmail?offset="+offset)}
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
      await gmailSettings(section,offset,done);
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
        if(!web.redirect_uris?.includes(location.origin+"/api/gmail/callback")){
          status.textContent="Registra en Google "+location.origin+"/api/gmail/callback y descarga el JSON actualizado.";return;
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
  section.append(controls,node("h3","Cuentas de WhatsApp"));
  for(const account of data.accounts){
    const line=node("div",null,"metaControls");
    const clinic=profile.centers.find(c=>c.id===account.center)?.code||account.center;
    line.append(node("span",clinic+" · "+account.system+" · "+account.waba),button("Desvincular",()=>{
      if(confirm("¿Desvincular esta cuenta? Sus recibos quedarán sin clasificar."))run("/accounts/"+account.waba,"DELETE");
    }));
    section.append(line);
  }
  const form=node("form",null,"fields");
  const waba=control(form,"WABA ID","waba");
  waba.required=true;waba.pattern="[0-9]{5,32}";waba.inputMode="numeric";
  const centerField=control(form,"Clínica","clinic","select");
  for(const c of profile.centers)centerField.add(new Option(c.code,c.id));
  const system=control(form,"Sistema","system","select");
  for(const name of ["CRM","SNW"])system.add(new Option(name,name));
  form.append(node("button","Vincular cuenta"));
  form.onsubmit=e=>{e.preventDefault();run("/accounts","POST",{waba:waba.value,center:+centerField.value,system:system.value})};
  section.append(form,node("h3","Recibos · "+data.pending+" por revisar"),
    node("p","Compara el importe facturado con los gastos del mismo período. Revisar un recibo no confirma el cargo bancario ni cambia la planilla."),
    button("Actualizar lista",()=>gmailSettings(section,offset)));
  if(!data.receipts.length)section.append(node("p","Sin recibos en esta página."));
  const price=n=>n==null?"—":clp.format(BigInt(n));
  for(const r of data.receipts){
    const card=node("article");
    card.append(node("strong",(r.clinic?r.clinic+" · "+r.system:"WABA sin asociar · "+r.waba)+" · "+price(r.total)),
      node("p","Recibido "+timeCL(r.received)));
    if(r.issue)card.append(node("p","Revisa el formato y los importes en Gmail."));
    else{
      card.append(node("p",r.start+" a "+r.end+" · Neto "+price(r.subtotal)+" · IVA "+price(r.vat)));
      if(r.clinic)card.append(node("p","En planilla "+price(r.registered)+" · Diferencia "+price(BigInt(r.total)-BigInt(r.registered||0))));
      if(r.reviewed)card.append(node("span","Revisado"));
      else if(r.clinic)card.append(button("Marcar revisado",()=>run("/review/"+r.id)));
    }
    section.append(card);
  }
  if(offset)section.append(button("Anteriores",()=>gmailSettings(section,offset-50)));
  if(data.next)section.append(button("Siguientes",()=>gmailSettings(section,offset+50)));
}
