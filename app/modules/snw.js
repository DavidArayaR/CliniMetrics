function snwDetail(r,chosen){
  const box=node("dialog");
  box.append(node("h2","SNW · "+r.reference),node("p","Estimación original "+clp.format(BigInt(r.initial))+" · Vigente "+clp.format(BigInt(r.estimate))));
  if(r.confirmed!==null)box.append(node("p","Factura "+r.invoice+" · "+clp.format(BigInt(r.confirmed))));
  else if(!demoMode&&chosen.role==="admin"){
    const form=node("form"),output=node("p"),save=node("button","Confirmar importe","primary");
    for(const [name,label] of [["invoice","Referencia de factura"],["cut_amount","Pagado"],["payable","Por pagar"]]){
      const el=control(form,label,name);el.required=true;
      if(name!=="invoice"){el.pattern="0|[1-9][0-9]{0,18}";el.inputMode="numeric"}
    }
    form.append(output,save);box.append(form);
    form.oninput=()=>{
      const a=form.elements.cut_amount.value,b=form.elements.payable.value;
      output.textContent=amountValid(a)&&amountValid(b)?"Total real "+clp.format(BigInt(a)+BigInt(b)):"";
    };
    form.onsubmit=async e=>{
      e.preventDefault();save.disabled=true;
      try{
        await write("centers/"+chosen.id+"/snw/"+r.id+"/confirm",{...Object.fromEntries(new FormData(form)),version:r.version});
        box.close();render();
      }catch(err){output.textContent=err.message;save.disabled=false}
    };
  }
  box.append(button("Cerrar",()=>box.close()));box.onclose=()=>box.remove();
  document.body.append(box);box.showModal();
}
