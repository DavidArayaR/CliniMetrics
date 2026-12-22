const state = document.querySelector("#state");
const link = document.querySelector("#link");
const socket = new WebSocket("ws://" + location.host + "/demo/ws");
socket.onopen = () => link.textContent = "Conectado";
socket.onclose = () => link.textContent = "Sin conexión · Recarga para conectar";
let active, applying = false;
const clp = new Intl.NumberFormat("es-CL", {style:"currency",currency:"CLP"});
document.querySelector("time").textContent = new Intl.DateTimeFormat("es-CL", {
  timeZone:"America/Santiago",day:"2-digit",month:"2-digit",year:"numeric"
}).format(new Date()).replaceAll("-", "/");

function send(edits) {
  if (socket.readyState !== 1) {
    state.textContent = "Cambio solo local";
    return;
  }
  socket.send(JSON.stringify(edits));
  state.textContent = "Enviado a la sesión";
}

function update(edits, broadcast) {
  applying = true;
  try {
    applyCells(table, edits, active);
    if (broadcast) send(edits);
    else state.textContent = "Actualización recibida";
  } catch (err) {
    state.textContent = err.message;
  } finally { applying = false; }
}

function editor(cell, rendered, success, cancel) {
  const input = document.createElement("input");
  const field = cell.getField(), id = cell.getRow().getIndex();
  input.value = cell.getValue();
  input.setAttribute("aria-label", field === "amount" ? "Monto" : "Detalle");
  if (field === "amount") input.inputMode = "numeric";
  active = cell;
  state.textContent = "Editando";
  rendered(() => {input.focus({preventScroll:true}); input.select();});
  let done = false;
  function finish(save) {
    if (done) return;
    done = true;
    active = null;
    const value = input.value;
    if (save && valid({id,field,value})) {
      state.textContent = "";
      success(value);
    } else {
      cancel();
      state.textContent = save ? "Valor inválido · Cambio descartado" : "";
    }
  }
  input.addEventListener("blur", () => finish(true));
  input.addEventListener("keydown", e => {
    if (e.isComposing) return;
    e.stopPropagation();
    if (!["Escape","Enter","Tab"].includes(e.key)) return;
    e.preventDefault();
    finish(e.key !== "Escape");
    if (e.key !== "Tab") cell.getElement().focus({preventScroll:true});
    if (e.key === "Tab") {
      const pos = (id-1)*2 + fields.indexOf(field) + (e.shiftKey ? -1 : 1);
      if (pos >= 0 && pos < count*2)
        table.getRow(1+Math.floor(pos/2)).getCell(fields[pos%2]).edit();
      else document.querySelector("#grid").focus();
    }
  });
  input.addEventListener("paste", e => {
    const text = e.clipboardData.getData("text/plain");
    if (!/[\t\r\n]/.test(text)) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      const edits = range(text,id,field);
      finish(false);
      update(edits,true);
    } catch(err) { state.textContent = err.message; }
  });
  return input;
}

function badge(center) {
  const tag = document.createElement("span");
  tag.className = "tag " + center.toLowerCase();
  tag.textContent = center;
  return tag;
}

const data = Array.from({length:count},(_,i)=>({id:i+1,
    center:["SMPT","MVyS","CMS","Prosalud"][i%4],detail:"Gasto "+(i+1),amount:"12000"}));

function nativeGrid() {
  const grid = document.querySelector("#grid");
  grid.className = "native";
  grid.innerHTML = "<table><thead><tr><th>Clínica</th><th>Detalle</th><th>Monto CLP</th></tr></thead><tbody></tbody></table>";
  const rows = new Map();
  for (const item of data) {
    const tr = grid.querySelector("tbody").insertRow();
    tr.insertCell().append(badge(item.center));
    const cells = {};
    const row = {getIndex:()=>item.id, getCell:key=>cells[key]};
    rows.set(item.id,row);
    for (const field of fields) {
      const td = tr.insertCell();
      td.tabIndex = 0;
      td.dataset.field = field;
      td.className = "tabulator-cell" + (field==="amount" ? " money" : "");
      const draw = () => td.textContent = field==="amount" ? clp.format(Number(item[field])) : item[field];
      const cell = cells[field] = {
        getRow:()=>row, getField:()=>field, getValue:()=>item[field], getElement:()=>td,
        setValue(value) {item[field]=value; draw();},
        edit() {
          if (active) return;
          let focus;
          const input = editor(cell, fn=>focus=fn, value=>{
            if (value!==item[field]) send([{id:item.id,field,value}]);
            cell.setValue(value);
          },draw);
          td.replaceChildren(input);
          td.scrollIntoView({block:"nearest"});
          focus();
        }
      };
      td.onclick = () => cell.edit();
      td.onkeydown = e => {
        if (e.key==="Enter" || e.key==="F2") {e.preventDefault();cell.edit();}
      };
      draw();
    }
  }
  return {getRow:id=>rows.get(id)};
}

const useTabulator = typeof Tabulator !== "undefined";
document.querySelector("#engine").textContent = useTabulator ? "Tabulator" : "Tabla nativa";
const table = useTabulator ? new Tabulator("#grid", {
  editTriggerEvent:"click",height:"60vh",layout:"fitColumns",rowHeight:48,renderVertical:"basic",
  data,
  columnDefaults:{headerSort:false},
  columns:[
    {title:"Clínica",field:"center",width:98,formatter:c=>badge(c.getValue())},
    {title:"Detalle",field:"detail",minWidth:120,editor,formatter:"plaintext"},
    {title:"Monto CLP",field:"amount",minWidth:120,editor,hozAlign:"right",
      cssClass:"money",formatter:c=>clp.format(Number(c.getValue()))}
  ]
}) : nativeGrid();
if (useTabulator) table.on("cellEdited", cell => {
  if (!applying) send([{id:cell.getRow().getIndex(),field:cell.getField(),value:cell.getValue()}]);
});
socket.onmessage = e => {
  try { update(JSON.parse(e.data),false); }
  catch { state.textContent = "Mensaje inválido"; }
};
