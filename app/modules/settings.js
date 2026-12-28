let savingPreferences=Promise.resolve();
function savePreferences(){
  const values={theme:financeTheme.preference,compact:document.body.classList.contains("compact")};
  savingPreferences=savingPreferences.catch(()=>{}).then(async()=>{
    const result=await requestJSON("me/preferences","PUT",values);
    profile.preferences=result;
  });
  return savingPreferences;
}
function loadPreferences(){
  if(demoMode)return;
  if(profile.preferences){
    financeTheme.choose(profile.preferences.theme);
    document.body.classList.toggle("compact",profile.preferences.compact);
  }else{
    try{document.body.classList.toggle("compact",localStorage.getItem("compact/"+profile.id)==="true")}catch{}
  }
  if(!("preferences" in profile))return;
  document.addEventListener("themechoice",()=>savePreferences().catch(()=>{
    $("#notice").textContent="No se pudo guardar el tema en tu cuenta.";
  }));
}

async function systemSettings(section){
  let values;
  try{values=await get("settings")}
  catch(e){section.append(node("p",e.message));return}
  if(!section.isConnected)return;
  const form=node("form"),smtp=node("div",null,"fields"),snw=node("div",null,"fields");
  form.autocomplete="off";
  const links=node("div"),preview=node("p");
  const base=control(links,"URL base para correos","public_url","url",values.public_url);
  base.required=true;base.maxLength=512;base.placeholder="https://finanzas.example.org";
  function previewLink(){
    try{
      const url=new URL(base.value);
      if(!["https:","http:"].includes(url.protocol)||url.pathname!=="/"||/[?#@%\\\s]/.test(base.value))throw Error();
      base.setCustomValidity("");
      preview.textContent="Invitaciones y recuperación de contraseña · "+url.origin+"/access";
    }catch{
      preview.textContent="Escribe el dominio con http:// o https://, sin rutas, credenciales ni parámetros.";
      base.setCustomValidity(preview.textContent);
    }
  }
  base.oninput=previewLink;
  previewLink();
  links.append(preview,node("p","Usa la dirección donde los destinatarios abren CliniMetrics. En producción se requiere HTTPS. Si cambias el dominio o puerto, reinicia el servidor antes de enviar correos."));
  const host=control(smtp,"Servidor SMTP","smtp_host","text",values.smtp_host);
  const port=control(smtp,"Puerto STARTTLS","smtp_port","number",values.smtp_port);
  port.min=1;port.max=65535;
  const from=control(smtp,"Remitente","smtp_from","email",values.smtp_from);
  const user=control(smtp,"Usuario SMTP","smtp_user","text",values.smtp_user);
  for(const field of [host,port,from,user])field.required=true;
  const password=control(smtp,"Contraseña SMTP","smtp_password","password");
  const clearPassword=control(smtp,"Eliminar contraseña","clear_password","checkbox",false);
  const reports=control(smtp,"Habilitar envíos programados","reports_enabled","checkbox",values.reports_enabled);
  const actor=control(snw,"ID de usuario SNW","snw_actor","number",values.snw_actor??"");
  actor.min=1;
  const token=control(snw,"Token SNW","snw_token","password");
  token.minLength=32;
  const clearToken=control(snw,"Eliminar token","clear_token","checkbox",false);
  for(const field of [password,token])field.autocomplete="new-password";
  function resetSecrets(){
    for(const [field,remove,saved] of [[password,clearPassword,values.has_password],[token,clearToken,values.has_token]]){
      field.placeholder=saved?"Guardado · dejar vacío para conservar":"Sin configurar";
      field.value="";remove.checked=false;remove.disabled=!saved;field.disabled=false;
      remove.onchange=()=>{field.disabled=remove.checked};
    }
  }
  resetSecrets();
  const submit=node("button","Guardar configuración general","primary"),status=node("p");
  status.setAttribute("role","status");
  form.append(node("h3","Enlaces de correo"),links,node("h3","Correo SMTP"),smtp,node("p","Al cambiar servidor, puerto o usuario, vuelve a ingresar la contraseña o elimínala."),
    node("h3","Integración SNW"),snw,node("p","El token requiere al menos 32 caracteres. Estos ajustes afectan a todas las clínicas."),submit,status);
  section.append(form);
  const meta=node("div",null,"metaSettings"),gmail=node("div");
  section.append(meta,gmail);
  metaSettings(meta,gmail);
  gmailSettings(gmail);
  form.onsubmit=async e=>{
    e.preventDefault();
    submit.disabled=true;
    status.textContent="Guardando…";
    try{
      const previous=values.public_url;
      values=await requestJSON("settings","PUT",{version:values.version,public_url:base.value,smtp_host:host.value,smtp_port:+port.value,
        smtp_from:from.value,smtp_user:user.value,smtp_password:password.value,clear_password:clearPassword.checked,
        reports_enabled:reports.checked,snw_actor:actor.value?+actor.value:null,snw_token:token.value,clear_token:clearToken.checked});
      resetSecrets();
      base.value=values.public_url;previewLink();
      status.textContent=previous===values.public_url?"Configuración general guardada en la base de datos.":
        "URL guardada. Reinicia el servidor y comprueba que puedes abrir "+values.public_url+"/access antes de enviar correos.";
    }catch(e){
      status.textContent=({STALE_VERSION:"Otro administrador cambió estos ajustes. Recarga la página.",
        INVALID_ACTOR:"El usuario de SNW debe existir y estar activo.",
        INVALID_PUBLIC_URL:"Revisa la URL base. En producción se requiere HTTPS. Usa solo el dominio y el puerto opcional.",
        SMTP_PASSWORD_REQUIRED:"Ingresa la contraseña SMTP o desactiva los envíos y elimina la contraseña anterior.",
        INVALID_INPUT:"Revisa los datos de correo y SNW."})[e.code]||"No se pudo guardar la configuración general.";
    }finally{submit.disabled=false}
  };
}
