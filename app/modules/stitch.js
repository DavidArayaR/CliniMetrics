function action(label,icon,fn,primary=false){
  const b=button(label,fn);
  b.dataset.icon=icon;
  const compact={"Nueva regla de envío":"Regla","Agregar centro":"Centro","Nuevo gasto recurrente":"Nueva","Invitar usuario":"Invitar","Nueva categoría":"Nueva","Guardar cambios":"Guardar","Exportar bitácora CSV":"CSV","Actualizar registros":"Actualizar"};
  if(compact[label])b.dataset.short=compact[label];
  if(primary)b.className="primary";
  $("#actions").append(b);return b;
}
function timeCL(value){
  return new Date(value).toLocaleString("es-CL",{timeZone:"America/Santiago",hour12:false,
    year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).replaceAll("-","/");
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
    manual:"Manual",import:"Importación",recurring:"Recurrente",snw:"SNW",meta:"Meta API",admin:"Administración",
    catalog:"Catálogo",categories:"Categorías",channels:"Canales",subcategories:"Subcategorías",
    centers:"Clínicas",schedule:"Programación",movement:"Movimiento",invitation:"Invitación",
    membership:"Acceso",period:"Periodo",note:"Nota",budget:"Presupuesto",recurrence:"Recurrencia",
    create:"Creación",update:"Actualización",status:"Estado",description:"Descripción",move:"Traslado",
    arrival:"Recepción",invite:"Invitación",cancel:"Cancelación",resend:"Reenvío",revoke:"Revocación",
    cut_amount:"Pagado",payable:"Por pagar",confirm:"Confirmación",estimate:"Estimación",
    configure:"Configuración",reverse:"Reversión",toggle:"Cambio de estado",activate:"Activación",
    sent:"Enviado",sending:"En proceso",failed:"Fallido",uncertain:"Entrega por verificar"
  };
  return Object.hasOwn(names,value)?names[value]:value;
}
