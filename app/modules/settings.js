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
  const form=node("form"),snw=node("div",null,"metaControls");
  form.autocomplete="off";
  const actor=control(snw,"ID de usuario SNW","snw_actor","number",values.snw_actor??"");
  actor.min=1;
  const token=control(snw,"Token SNW","snw_token","password");
  token.minLength=32;
  const clearToken=control(snw,"Eliminar token","clear_token","checkbox",false);
  token.autocomplete="new-password";
  function resetSecrets(){
    for(const [field,remove,saved] of [[token,clearToken,values.has_token]]){
      field.placeholder=saved?"Guardado · dejar vacío para conservar":"Sin configurar";
      field.value="";remove.checked=false;remove.disabled=!saved;field.disabled=false;
      remove.onchange=()=>{field.disabled=remove.checked};
    }
  }
  resetSecrets();
  const submit=node("button","Guardar SNW","primary"),status=node("p");
  status.setAttribute("role","status");
  form.append(node("h3","Envíos automáticos de SNW"),node("p","SNW envía los costos de WhatsApp a la planilla de cada clínica. Usa un token de al menos 32 caracteres."),snw,submit,status);
  section.append(form);
  form.onsubmit=async e=>{
    e.preventDefault();
    submit.disabled=true;
    status.textContent="Guardando…";
    try{
      const {version,public_url,smtp_host,smtp_port,smtp_from,smtp_user,reports_enabled}=values;
      values=await requestJSON("settings","PUT",{version,public_url,smtp_host,smtp_port,smtp_from,smtp_user,reports_enabled,
        snw_actor:actor.value?+actor.value:null,snw_token:token.value,clear_token:clearToken.checked});
      resetSecrets();
      status.textContent="Configuración de SNW guardada.";
    }catch(e){
      status.textContent=({STALE_VERSION:"Otro administrador cambió estos ajustes. Recarga la página.",
        INVALID_ACTOR:"El usuario de SNW debe existir y estar activo.",
        INVALID_PUBLIC_URL:"Revisa la URL base. En producción se requiere HTTPS. Usa solo el dominio y el puerto opcional.",
        SMTP_PASSWORD_REQUIRED:"Ingresa la contraseña SMTP o desactiva los envíos y elimina la contraseña anterior.",
        INVALID_INPUT:"Revisa los datos de correo y SNW."})[e.code]||"No se pudo guardar la configuración general.";
    }finally{submit.disabled=false}
  };
}

function openSources(){
  if(!profile?.global_admin)return;
  const box=$("#sources"),tabs=box.querySelectorAll(".modePills button");
  const sections=Array.from(box.querySelectorAll("section"),old=>{
    const section=node("section",null,"metaSettings");
    old.replaceWith(section);
    return section;
  });
  const select=index=>{
    sections.forEach((section,i)=>{
      section.hidden=i!==index;
      tabs[i].setAttribute("aria-pressed",String(i===index));
    });
    const section=sections[index];
    if(!section.childNodes.length){
      section.textContent="Cargando…";
      if(index===0)metaSettings(section);
      else {section.replaceChildren();systemSettings(section)}
    }
  };
  tabs.forEach((tab,i)=>tab.onclick=()=>select(i));
  box.onclose=()=>sections.forEach(section=>section.replaceChildren());
  select(0);
  box.showModal();
}
