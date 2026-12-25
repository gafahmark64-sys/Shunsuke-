const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let notes=read("shunsuke_notes",[]), tasks=read("shunsuke_tasks",[]);
const save=()=>{localStorage.setItem("shunsuke_notes",JSON.stringify(notes));localStorage.setItem("shunsuke_tasks",JSON.stringify(tasks));render()};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showTab(name){document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("hidden",p.id!==name));document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name))}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.open)));
$("noteForm").addEventListener("submit",e=>{e.preventDefault();const text=$("noteInput").value.trim();if(!text)return;notes.unshift({id:crypto.randomUUID(),text,created:new Date().toLocaleString()});$("noteInput").value="";save()});
$("taskForm").addEventListener("submit",e=>{e.preventDefault();const text=$("taskInput").value.trim();if(!text)return;tasks.unshift({id:crypto.randomUUID(),text,done:false,created:new Date().toLocaleString()});$("taskInput").value="";save()});
function render(){
 $("noteCount").textContent=notes.length;$("taskCount").textContent=tasks.filter(t=>!t.done).length;
 $("homeNotes").textContent=notes.length;$("homeTasks").textContent=tasks.filter(t=>!t.done).length;
 const hide=$("hidePreviews").checked;
 $("notesList").innerHTML=notes.length?notes.map(n=>`<article class="item"><div class="item-main"><p>${hide?"••••••••••••":esc(n.text)}</p><small>${esc(n.created)}</small></div><div class="item-actions"><button data-reveal="${n.id}">Reveal</button><button class="danger" data-del-note="${n.id}">Delete</button></div></article>`).join(""):'<p class="muted">No notes saved yet.</p>';
 $("tasksList").innerHTML=tasks.length?tasks.map(t=>`<article class="item ${t.done?"done":""}"><input class="check" type="checkbox" data-done="${t.id}" ${t.done?"checked":""} aria-label="Complete task"><div class="item-main"><p>${esc(t.text)}</p><small>${esc(t.created)}</small></div><div class="item-actions"><button class="danger" data-del-task="${t.id}">Delete</button></div></article>`).join(""):'<p class="muted">No tasks yet.</p>';
}
document.addEventListener("click",e=>{
 const delN=e.target.dataset.delNote, delT=e.target.dataset.delTask, reveal=e.target.dataset.reveal;
 if(delN){notes=notes.filter(n=>n.id!==delN);save()}
 if(delT){tasks=tasks.filter(t=>t.id!==delT);save()}
 if(reveal){const n=notes.find(x=>x.id===reveal);if(n)alert(n.text)}
});
document.addEventListener("change",e=>{const id=e.target.dataset.done;if(id){const t=tasks.find(x=>x.id===id);if(t){t.done=e.target.checked;save()}}});
$("hidePreviews").addEventListener("change",render);
$("exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({notes,tasks,exported:new Date().toISOString()},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="shunsuke-backup.json";a.click();URL.revokeObjectURL(a.href)});
$("clearBtn").addEventListener("click",()=>{if(confirm("Delete all SHUNSUKE notes and tasks from this browser? This cannot be undone.")){notes=[];tasks=[];save()}});
function command(){const v=$("commandInput").value.trim();const low=v.toLowerCase();if(!v)return;
 if(low==="show tasks"||low==="open tasks"){showTab("tasks");$("commandHint").textContent=`You have ${tasks.filter(t=>!t.done).length} open task(s).`}
 else if(low==="show notes"||low==="open memory"){showTab("memory");$("commandHint").textContent=`You have ${notes.length} saved note(s).`}
 else if(low.startsWith("save note:")){const text=v.slice(10).trim();if(text){notes.unshift({id:crypto.randomUUID(),text,created:new Date().toLocaleString()});save();showTab("memory");$("commandHint").textContent="Note saved on this device."}else $("commandHint").textContent="Add text after “save note:”.")}
 else $("commandHint").textContent="I don't know that command yet. Try “show tasks”, “show notes”, or “save note: …”.";
 $("commandInput").value="";
}
$("runCommand").addEventListener("click",command);$("commandInput").addEventListener("keydown",e=>{if(e.key==="Enter")command()});
$("voiceBtn").addEventListener("click",()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$("commandHint").textContent="Voice input is not supported in this browser. You can still type commands.";return}const rec=new SR();rec.lang="en-GH";rec.interimResults=false;rec.onresult=e=>{$("commandInput").value=e.results[0][0].transcript;command()};rec.onerror=()=>{$("commandHint").textContent="Voice input did not work. Please type your command."};rec.start();$("commandHint").textContent="Listening…"});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();