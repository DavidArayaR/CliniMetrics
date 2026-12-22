const {valid,range,applyCells} = Function(require("node:fs").readFileSync("demo/rules.js","utf8")+";return {valid,range,applyCells}")();
let passed=0;
function check(value) { if (!value) throw Error("Fallo "+(passed+1)); passed++; }
function rejects(fn) {try {fn()} catch {check(true);return} check(false)}
check(range("CRM\t12500\r\nSNW\t0\r\n",1,"detail").length===4);
check(range(Array(50).fill("x\t1").join("\n"),1,"detail").length===100);
for(const s of ["x\t-1","x\t1.5","x\t01","x\t","x\t1\t2","x\t12\nz","x\t1000000000000000",Array(51).fill("x\t1").join("\n")])
  rejects(()=>range(s,1,"detail"));
rejects(()=>range("a\nb",120,"detail"));
rejects(()=>range("1\t2",1,"amount"));
const node={value:"borrador",selectionStart:2,selectionEnd:4};
let writes=[];
const table={getRow:id=>({getCell:field=>({getElement:()=>field==="detail"?node:null,setValue:value=>writes.push([id,field,value])})})};
const active=table.getRow(1).getCell("detail");
applyCells(table,range("24000",1,"amount"),active);
check(JSON.stringify(writes)==='[[1,"amount","24000"]]');
check(node.value==="borrador" && node.selectionStart===2 && node.selectionEnd===4);
rejects(()=>applyCells(table,range("a\t2",1,"detail"),active));
rejects(()=>applyCells(table,[{id:1,field:"center",value:"x"}],active));
check(writes.length===1);
console.log(passed);
