function getTrialStart(){return localStorage.getItem('easydm_trial_start')}
function joursRestantsEssai(){
  const s=getTrialStart(); if(!s) return 7;
  const p=Math.floor((Date.now()-s)/(1000*60*60*24));
  return Math.max(0,7-p);
}
function isPremium(){
  if(localStorage.getItem('easydm_premium')==='oui') return true;
  if(getTrialStart()!==null && joursRestantsEssai()>0) return true;
  return false;
}

const personnes=["Crush","Meuf","Mec","Nouveau numéro fille","Nouveau numéro garçon","Ex","Maman","Papa","Frère","Soeur","Famille","Client","Patron","Prof","Collègue","Ami","Meilleur ami","Groupe"];
const stylesGratuits=["Drôle","Sérieux","Respectueux","Froid","Séducteur"];
const stylesPremium=["Mystérieux","Sombre","B-Aura"];

let personneChoisie="", stylesChoisis=[], imageCapturee="";
const aujourdhui=new Date().toDateString();
let derniereDate=localStorage.getItem('easydm_today_date')||"";
let messagesUtilises=parseInt(localStorage.getItem('easydm_today_count')||"0");
if(derniereDate!==aujourdhui){messagesUtilises=0;localStorage.setItem('easydm_today_count',"0");localStorage.setItem('easydm_today_date',aujourdhui);}

function majAffichage(){
  const c=document.getElementById('compteur');
  if(c) c.textContent=isPremium()?"👑 Premium : Illimité":`${10-messagesUtilises} / 10 messages restants aujourd'hui`;
  const e=document.getElementById('essai-text');
  if(e){
    if(localStorage.getItem('easydm_premium')==='oui') e.textContent="👑 Tu es Premium";
    else if(getTrialStart()) e.textContent=`Essai gratuit : ${joursRestantsEssai()} jours restants`;
    else e.textContent="Essai gratuit : 7 jours - Active-le dans Premium";
  }
}

function afficherChips(){
  document.getElementById('personnes').innerHTML=personnes.map(p=>`<button class="chip" onclick="choisirPersonne('${p}',this)">${p}</button>`).join('');
  let html=stylesGratuits.map(s=>`<button class="chip" onclick="choisirStyle('${s}',this)">${s}</button>`).join('');
  const actif=isPremium();
  html+=stylesPremium.map(s=>{
    if(actif) return `<button class="chip" onclick="choisirStyle('${s}',this)">👑 ${s}</button>`;
    else return `<button class="chip premium" onclick="allerPremium()">🔒 ${s} 👑</button>`;
  }).join('');
  document.getElementById('styles').innerHTML=html;
}
function allerPremium(){alert("Style Premium 🔒\n1000 F / mois ou 7 jours d'essai.");window.location.href='premium.html';}
function choisirPersonne(p,el){personneChoisie=p;document.querySelectorAll('#personnes .chip').forEach(c=>c.classList.remove('active'));el.classList.add('active');}
function choisirStyle(s,el){
  if(stylesChoisis.includes(s)){stylesChoisis=stylesChoisis.filter(x=>x!==s);el.classList.remove('active');}
  else{if(stylesChoisis.length>=3){alert("Max 3 styles !");return;}stylesChoisis.push(s);el.classList.add('active');}
  document.getElementById('styleCount').textContent=stylesChoisis.length+"/3";
}

document.getElementById('captureInput').addEventListener('change',(e)=>{
  const file=e.target.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=()=>{imageCapturee=reader.result;const img=document.getElementById('preview');img.src=reader.result;img.style.display='block';};
  reader.readAsDataURL(file);
});

document.getElementById('nbReponses').addEventListener('input',(e)=>{document.getElementById('nbVal').textContent=e.target.value;});

document.getElementById('genererBtn').addEventListener('click',async()=>{
  if(!isPremium() && messagesUtilises>=10){alert("Tu as utilisé tes 10 messages.\nPasse en Premium");window.location.href='premium.html';return;}
  if(!personneChoisie){alert("Choisis à qui tu parles");return;}
  if(stylesChoisis.length===0){alert("Choisis au moins 1 style");return;}
  const msg=document.getElementById('messageInput').value.trim();
  if(!msg && !imageCapturee){alert("Colle un message OU mets une capture");return;}
  const nb=parseInt(document.getElementById('nbReponses').value);
  const btn=document.getElementById('genererBtn');
  btn.textContent="⏳ Génération..."; btn.disabled=true;
  try{
    const reponses=await genererReponsesAvecMetaAI(msg||"Regarde la capture",personneChoisie,stylesChoisis,nb,imageCapturee);
    afficherReponses(reponses);
    messagesUtilises++; localStorage.setItem('easydm_today_count',messagesUtilises); localStorage.setItem('easydm_today_date',aujourdhui);
    majAffichage();
  }catch(e){alert("Erreur, vérifie que ton backend tourne (node server.js)");console.log(e);}
  btn.textContent="✨ Générer mes réponses"; btn.disabled=false;
});

afficherChips(); majAffichage();