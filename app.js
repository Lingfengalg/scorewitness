"use strict";
const el=id=>document.getElementById(id);
const scenes={
  same:{title:"Would you record this 3/4?",intro:"Keep the note fixed. Change the receipt. Three Sentry traces cost 106 tokens each, but only one supports the grade.",
    note:"“First attempt: three out of four correct.”",
    options:[["supported","3 correct"],["conflict","2 correct"],["unverified","No receipt"]],
    next:["zero","Test zero →"]},
  zero:{title:"The faster agent lost a real zero.",intro:"Both formats parsed successfully. Only one preserved the difference between two wrong answers and no grade.",
    note:"“I got both questions wrong on my first try.”",
    options:[["zero-json","JSON · 0/2"],["zero-short","Short · no claim"]],
    next:["gate","Try the fix →"]},
  gate:{title:"What if the receipt comes first?",intro:"Check for evidence before asking the model. Compare the same missing receipt, then try one with all four answers.",
    note:"“First attempt: three out of four correct.”",
    options:[["unverified","Model first"],["deferred","Check first"],["gate","With receipt"]],
    next:["cost","Audit savings ↓"]}
};
const fixtures={supported:"1110",conflict:"1100",unverified:"","zero-json":"00","zero-short":"00",deferred:"",gate:"1110"};
const verdicts={
  supported:["Record","The exact counts agree. Keep the first-attempt grade.","green"],
  contradicted:["Hold","The counts disagree. Review the source before saving.","red"],
  unverified:["Unknown","A claim without a receipt is unverifiable, not necessarily false.","gold"],
  no_claim:["Lost","The model abstained. A real score of 0/2 went missing.","red"],
  deferred:["Skip","No receipt. Ask for evidence before spending tokens.","gold"]
};
const labels={same:"Receipt test",zero:"Format test",gate:"Order test"};
const pretty=n=>n.toLocaleString("en-US");
const fmt=n=>n.toFixed(2)+" ms";
let scene,choice,bits,edited;
function verify(markString,claim){
  if(!markString)return "unverified";
  if(!claim)return "no_claim";
  const hits=markString.split("").filter(x=>x==="1").length;
  return hits===claim[0]&&markString.length===claim[1]?"supported":"contradicted";
}
function buttons(where,choices,run){
  el(where).replaceChildren();
  for(const [id,label] of choices){
    const b=document.createElement("button");
    b.textContent=label;b.dataset.choice=id;b.onclick=()=>run(id);
    el(where).append(b);
  }
}
function press(id,key){for(const b of el(id).children)b.setAttribute("aria-pressed",b.dataset.choice===key)}
function choose(key){
  choice=key; bits=fixtures[key];edited=false;render();
}
function render(){
  const record=evidence.traces[choice];
  const claim=scene==="zero"?(choice==="zero-json"?[0,2]:null):[3,4];
  const status=choice==="deferred"&&!bits?"deferred":verify(bits,claim);
  if(!edited&&status!==record.status)throw Error("Receipt differs from recorded verdict");
  press("presets",edited?"":choice);
  el("case").textContent=edited?"Local edit":labels[scene];
  el("marks").replaceChildren();
  const enabled=scene==="same";
  if(!bits)el("marks").innerHTML='<span class="empty">No per-question results</span>';
  for(let i=0;i<bits.length;i++){
    const yes=bits[i]==="1";
    const b=document.createElement(enabled?"button":"span");
    b.className="mark"+(yes?"":" wrong");b.textContent=yes?"✓":"×";
    b.setAttribute("aria-label","Question "+(i+1)+(yes?" correct":" wrong")+(enabled?", toggle":""));
    if(enabled)b.onclick=()=>{
      bits=bits.slice(0,i)+(yes?"0":"1")+bits.slice(i+1);
      edited=bits!==fixtures[choice];render();el("marks").children[i].focus({preventScroll:true});
    };
    el("marks").append(b);
  }
  el("sum").textContent=bits?bits.split("1").length-1+" / "+bits.length:"—";
  const [stamp,reason,tone]=verdicts[status];
  el("stamp").textContent=stamp;el("stamp").style.setProperty("--tone","var(--"+tone+")");
  el("why").textContent=reason;
  el("hint").textContent=enabled&&bits?"Click any answer to test your own receipt. Presets restore a recorded run.":scene==="zero"?"Changing the output format never changes the original receipt.":"Missing evidence is a reason to defer, not a zero score.";
  el("capture").disabled=edited;
  el("which").textContent=edited?"Local verifier":"Sentry · cloud replay";
  el("traceid").textContent=edited?"No trace":"#"+record.id;
  if(edited){
    el("details").innerHTML='<h3>Your receipt, checked locally</h3><p class="outcome">verdict = '+status+'</p><p class="sandbox">Only the comparison tool ran. No model call or Sentry event was created. Choose a preset to return to the recorded evidence.</p>';
    return;
  }
  const [a,b]=record.tokens;
  let loc=0;
  let spans="";
  for(const [name,d] of record.steps){
    const left=Math.min(99,loc/record.ms*100);
    const w=Math.min(100-left,100*d/record.ms);
    spans+='<div class="step"><div class="row"><span>'+name+'</span><span>'+fmt(d)+'</span></div><div class="track"><i style="left:'+left+'%;width:'+w+'%"></i></div></div>';
    loc+=d;
  }
  el("details").innerHTML='<h3 class="row">ScoreWitness <span>'+fmt(record.ms)+'</span></h3><div class="outcome">witness.verdict = '+status+'</div><div>'+spans+'</div><div class="row total"><span>'+(a?a+' in + '+b+' out':'No model call')+'</span><strong>'+(a+b)+' tokens</strong></div>';
}
function navigate(){
  const key=location.hash.slice(1);
  if(key==="cost"&&scene)return;
  scene=Object.hasOwn(scenes,key)?key:"same";
  const model=scenes[scene];
  for(const a of document.querySelectorAll("nav a")){
    if(a.hash==="#"+scene)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  }
  for(const id of ["title","intro","note"])el(id).textContent=model[id];
  buttons("presets",model.options,choose);choose(model.options[0][0]);
  el("next").textContent=model.next[1];el("next").onclick=()=>{location.hash=model.next[0]};
  if(key!=="cost")scrollTo(0,0);
}
const insight={
 all:"<strong>35.5% fewer tokens.</strong> The gate avoided 28 model calls. All 80 pairs returned the same verified score or no score. Median time barely moved.",
 present:"<strong>0% saved.</strong> With complete receipts both versions used exactly 5,210 tokens. The prompt and the model are the same.",
 missing:"<strong>Every saved token is here.</strong> The gate deferred 28 requests. It also stopped distinguishing an unsupported claim from a note with no claim.",
 format:"<strong>A 17.5% saving became a 15.5% penalty.</strong> Short answers lost four valid grades per pass. Dividing all tokens by verified results exposes the cost."
};
function showCost(key){
  press("filters",key);el("insight").innerHTML=insight[key];
  const isFormat=key==="format";
  const data=evidence.table[key];
  const rows=data.map(([n,c,t,v,ms],i)=>'<tr><th scope="row">'+(isFormat?["JSON","Bounded output"]:["Model first","Receipt first"])[i]+'</th><td>'+n+'</td><td>'+c+'</td><td>'+pretty(t)+'</td><td>'+v+'</td><td>'+(v?(t/v).toFixed(1):"—")+'</td><td>'+fmt(ms)+'</td></tr>').join("");
  el("metrics").innerHTML='<table><thead><tr><th>Protocol</th><th>Requests</th><th>Calls</th><th>Tokens</th><th>Verified</th><th>Tokens / verified</th><th>Median</th></tr></thead><tbody>'+rows+'</tbody></table>';
  el("scope").textContent=(isFormat?"Round 2 · 32 scenarios":"Round 3 · "+data[0][0]/2+" scenarios")+" × 2 passes per protocol. These are measured requests, not independent students.";
}
el("capture").onclick=()=>{
  if(edited)return;
  el("ctitle").textContent="Sentry · "+evidence.traces[choice].id+" · "+evidence.traces[choice].status;
  el("image").src="captures/"+choice+".jpg";el("viewer").showModal();el("viewer").scrollTop=0;
};
el("close").onclick=()=>el("viewer").close();
buttons("filters",[["all","All requests"],["present","Complete receipts"],["missing","Missing receipts"],["format","Short-format test"]],showCost);
showCost("all");window.addEventListener("hashchange",navigate);navigate();
