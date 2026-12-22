const fields = ["detail", "amount"];
const count = 120;

function valid({id, field, value}) {
  return Number.isInteger(id) && id >= 1 && id <= count &&
    typeof value === "string" && (field === "detail"
    ? value.length <= 120 && !/[\t\r\n]/.test(value)
    : field === "amount" && /^(0|[1-9]\d{0,14})$/.test(value));
}

function range(text, id, field) {
  const start = fields.indexOf(field);
  if (start < 0) throw Error("Columna desconocida");
  const rows = text.replace(/\r\n?/g,"\n").replace(/\n$/,"").split("\n");
  const edits = rows.flatMap((row,i) => row.split("\t").map((value,j) =>
    ({id:id+i,field:fields[start+j],value})));
  if (edits.length > 100 || edits.some(e => !valid(e)) ||
      rows.some(r => r.split("\t").length !== rows[0].split("\t").length))
    throw Error("Rango o monto inválido");
  return edits;
}

function applyCells(table, edits, active) {
  if (!Array.isArray(edits) || edits.length > 100 || !edits.every(valid))
    throw Error("Datos inválidos");
  const cells = edits.map(e => table.getRow(e.id).getCell(e.field));
  if (cells.some(c => !c || c.getElement() === active?.getElement()))
    throw Error("Conflicto de edición");
  cells.forEach((c,i) => c.setValue(edits[i].value));
}
