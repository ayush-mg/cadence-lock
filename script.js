"use strict";
document.addEventListener("DOMContentLoaded",()=>{
const profilekey="cadencelockprofile";
const historykey="cadencelockhistory";
const rootel=document.documentElement;
const tabenroll=document.getElementById("tabenroll");
const tabunlock=document.getElementById("tabunlock");
const modetoggle=document.getElementById("modetoggle");
const enrollsection=document.getElementById("enrollsection");
const unlocksection=document.getElementById("unlocksection");
const enrollform=document.getElementById("enrollform");
const unlockform=document.getElementById("unlockform");
const enrollinput=document.getElementById("enrollinput");
const verifyinput=document.getElementById("verifyinput");
const btnclearenroll=document.getElementById("btnclearenroll");
const btnclearverify=document.getElementById("btnclearverify");
const btnwipe=document.getElementById("btnwipe");
const btnclearhistory=document.getElementById("btnclearhistory");
const enrollrep=document.getElementById("enrollrep");
const enrollpips=document.getElementById("enrollpips").querySelectorAll(".pip");
const enrollkeys=document.getElementById("enrollkeys");
const enrolldelta=document.getElementById("enrolldelta");
const enrollalert=document.getElementById("enrollalert");
const enrollmsg=document.getElementById("enrollmsg");
const verifykeys=document.getElementById("verifykeys");
const verifydelta=document.getElementById("verifydelta");
const verifyalert=document.getElementById("verifyalert");
const verifymsg=document.getElementById("verifymsg");
const verifyhint=document.getElementById("verifyhint");
const profilebadge=document.getElementById("profilebadge");
const toleranceslider=document.getElementById("toleranceslider");
const toleranceval=document.getElementById("toleranceval");
const strictnesslabel=document.getElementById("strictnesslabel");
const avgdevchip=document.getElementById("avgdevchip");
const scorenum=document.getElementById("scorenum");
const verdictbadge=document.getElementById("verdictbadge");
const meterfill=document.getElementById("meterfill");
const cadencechart=document.getElementById("cadencechart");
const historylist=document.getElementById("historylist");
let enrolltimes=[];
let verifytimes=[];
let enrollsamples=[];
let enrollphrase="";
let normalizedmode=false;
let lastactual=null;
let lasttextmatch=false;
let profile=loadjson(profilekey,null);
let history=loadjson(historykey,[]);
function loadjson(key,fallback){
try{
const raw=localStorage.getItem(key);
return raw?JSON.parse(raw):fallback;
}catch{
return fallback;
}
}
function savejson(key,val){
localStorage.setItem(key,JSON.stringify(val));
}
function getintervals(timestamps){
const deltas=[];
for(let i=1;i<timestamps.length;i++){
deltas.push(timestamps[i]-timestamps[i-1]);
}
return deltas;
}
function mean(arr){
if(!arr.length)return 0;
let sum=0;
for(let i=0;i<arr.length;i++){
sum+=arr[i];
}
return sum/arr.length;
}
function scoreattempt(expected,actual,tolerance,normalized){
if(!expected.length||actual.length!==expected.length){
return{score:0,avgdev:0,pairscores:[]};
}
const pairscores=[];
let scoresum=0;
let diffsum=0;
const expmean=mean(expected)||1;
const actmean=mean(actual)||1;
const reltol=tolerance/100;
for(let i=0;i<expected.length;i++){
const msdiff=Math.abs(actual[i]-expected[i]);
diffsum+=msdiff;
let pairscore=0;
if(normalized){
const reldiff=Math.abs((actual[i]/actmean)-(expected[i]/expmean));
pairscore=Math.max(0,100*(1-reldiff/(reltol*2)));
}else{
pairscore=Math.max(0,100*(1-msdiff/(tolerance*2)));
}
pairscores.push(pairscore);
scoresum+=pairscore;
}
return{
score:Math.round(scoresum/expected.length),
avgdev:Math.round(diffsum/expected.length),
pairscores
};
}
function updatetelemetry(timestamps,keysel,deltael){
keysel.textContent="KEYS: "+timestamps.length;
if(timestamps.length>=2){
const delta=Math.round(timestamps[timestamps.length-1]-timestamps[timestamps.length-2]);
deltael.textContent="LAST Δ: "+delta+" ms";
}else{
deltael.textContent="LAST Δ: -- ms";
}
}
function handlekeydown(e,timestamps,inputel,keysel,deltael){
if(e.repeat)return;
if(e.key==="Backspace"){
if(timestamps.length>0){
timestamps.pop();
}
updatetelemetry(timestamps,keysel,deltael);
return;
}
if(e.ctrlKey||e.metaKey||e.altKey)return;
if(e.key.length!==1)return;
timestamps.push(performance.now());
updatetelemetry(timestamps,keysel,deltael);
}
function synconinput(e,timestamps,inputel,keysel,deltael,alertel){
if(e.inputType&&(e.inputType.indexOf("Paste")!==-1||e.inputType.indexOf("Drop")!==-1)){
inputel.value="";
timestamps.length=0;
flashalert(alertel);
updatetelemetry(timestamps,keysel,deltael);
return;
}
while(timestamps.length>inputel.value.length){
timestamps.pop();
}
updatetelemetry(timestamps,keysel,deltael);
}
function flashalert(alertel){
alertel.hidden=false;
clearTimeout(alertel.timerid);
alertel.timerid=setTimeout(()=>{
alertel.hidden=true;
},1600);
}
function blockpaste(e,alertel){
e.preventDefault();
flashalert(alertel);
}
function setstatus(el,text,type){
el.textContent=text;
el.className="statusmsg"+(type?" "+type:"");
}
function setverdict(score,label,color,avgdev){
rootel.style.setProperty("--statecolor",color);
scorenum.textContent=score===null?"--%":score+"%";
verdictbadge.textContent=label;
meterfill.style.width=(score===null?0:score)+"%";
avgdevchip.textContent="AVG Δ: "+(avgdev===null?"--":avgdev)+" ms";
}
function rendercadence(expected,actual,tolerance){
if(!expected||!expected.length||!profile){
cadencechart.innerHTML='<p class="emptychart">Enroll a passphrase to visualize inter-keystroke intervals.</p>';
return;
}
const maxms=Math.max(400,...expected,...(actual||[]));
const chars=profile.phrase.split("");
let html="";
for(let i=0;i<expected.length;i++){
const expval=Math.round(expected[i]);
const expw=Math.min(100,Math.round((expected[i]/maxms)*100));
const hasact=actual&&i<actual.length;
const actval=hasact?Math.round(actual[i]):null;
const actw=hasact?Math.min(100,Math.round((actual[i]/maxms)*100)):0;
let cls="baractual";
if(hasact){
const diff=Math.abs(actual[i]-expected[i]);
if(diff>tolerance)cls+=" bad";
else if(diff>tolerance*0.6)cls+=" warn";
}
const label=(chars[i]||"?")+"→"+(chars[i+1]||"?");
const mslbl=hasact?actval+" / "+expval+"ms":"-- / "+expval+"ms";
html+='<div class="barpair">'
+'<span class="pairlabel">'+escapehtml(label)+'</span>'
+'<div class="bartracks">'
+'<div class="track"><div class="bar barexpected" style="width:'+expw+'%"></div></div>'
+'<div class="track"><div class="'+cls+'" style="width:'+actw+'%"></div></div>'
+'</div>'
+'<span class="pairms">'+mslbl+'</span>'
+'</div>';
}
cadencechart.innerHTML=html;
}
function escapehtml(str){
return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function renderhistory(){
if(!history.length){
historylist.innerHTML='<li class="emptyhistory">No unlock attempts recorded yet.</li>';
return;
}
historylist.innerHTML=history.map((item)=>{
const cls=item.granted?"pass":"fail";
const state=item.granted?"UNLOCKED":"DENIED";
return '<li class="historyitem">'
+'<span>'+item.time+' · '+item.mode+'</span>'
+'<span class="'+cls+'">'+item.score+'% '+state+'</span>'
+'</li>';
}).join("");
}
function updateprofileui(){
if(profile){
profilebadge.textContent="ARMED ("+profile.phrase.length+" CHARS)";
profilebadge.className="profilebadge ready";
verifyhint.textContent="EXPECTED: "+profile.phrase.length+" CHARS";
rendercadence(profile.intervals,null,Number(toleranceslider.value));
}else{
profilebadge.textContent="NO PROFILE";
profilebadge.className="profilebadge";
verifyhint.textContent="ENROLL FIRST";
rendercadence(null,null,Number(toleranceslider.value));
}
}
function updatepips(){
enrollpips.forEach((pip,idx)=>{
pip.classList.toggle("filled",idx<enrollsamples.length);
});
enrollrep.textContent="REP "+Math.min(3,enrollsamples.length+1)+" / 3";
}
function switchmode(mode){
const isenroll=mode==="enroll";
tabenroll.classList.toggle("active",isenroll);
tabunlock.classList.toggle("active",!isenroll);
tabenroll.setAttribute("aria-selected",String(isenroll));
tabunlock.setAttribute("aria-selected",String(!isenroll));
enrollsection.classList.toggle("hidden",!isenroll);
unlocksection.classList.toggle("hidden",isenroll);
if(isenroll){
enrollinput.focus();
}else{
verifyinput.focus();
}
}
function updatesliderui(){
const tol=Number(toleranceslider.value);
toleranceval.textContent="±"+tol+" ms";
if(tol<=60)strictnesslabel.textContent="ULTRA STRICT";
else if(tol<=130)strictnesslabel.textContent="BALANCED";
else strictnesslabel.textContent="FORGIVING";
if(profile&&lastactual&&lasttextmatch){
const res=scoreattempt(profile.intervals,lastactual,tol,normalizedmode);
const granted=res.score>=50;
setverdict(res.score,granted?"ACCESS GRANTED":"ACCESS DENIED",granted?"var(--green)":"var(--red)",res.avgdev);
rendercadence(profile.intervals,lastactual,tol);
}else if(profile){
rendercadence(profile.intervals,getintervals(verifytimes),tol);
}
}
tabenroll.addEventListener("click",()=>switchmode("enroll"));
tabunlock.addEventListener("click",()=>switchmode("unlock"));
modetoggle.addEventListener("click",()=>{
normalizedmode=!normalizedmode;
modetoggle.setAttribute("aria-pressed",String(normalizedmode));
modetoggle.textContent=normalizedmode?"MODE: NORMALIZED":"MODE: STRICT MS";
updatesliderui();
});
enrollinput.addEventListener("keydown",(e)=>handlekeydown(e,enrolltimes,enrollinput,enrollkeys,enrolldelta));
enrollinput.addEventListener("input",(e)=>synconinput(e,enrolltimes,enrollinput,enrollkeys,enrolldelta,enrollalert));
enrollinput.addEventListener("paste",(e)=>blockpaste(e,enrollalert));
enrollinput.addEventListener("drop",(e)=>blockpaste(e,enrollalert));
verifyinput.addEventListener("keydown",(e)=>handlekeydown(e,verifytimes,verifyinput,verifykeys,verifydelta));
verifyinput.addEventListener("input",(e)=>{
synconinput(e,verifytimes,verifyinput,verifykeys,verifydelta,verifyalert);
if(profile){
rendercadence(profile.intervals,getintervals(verifytimes),Number(toleranceslider.value));
}
});
verifyinput.addEventListener("paste",(e)=>blockpaste(e,verifyalert));
verifyinput.addEventListener("drop",(e)=>blockpaste(e,verifyalert));
btnclearenroll.addEventListener("click",()=>{
enrollinput.value="";
enrolltimes.length=0;
updatetelemetry(enrolltimes,enrollkeys,enrolldelta);
enrollinput.focus();
});
btnclearverify.addEventListener("click",()=>{
verifyinput.value="";
verifytimes.length=0;
updatetelemetry(verifytimes,verifykeys,verifydelta);
if(profile)rendercadence(profile.intervals,null,Number(toleranceslider.value));
verifyinput.focus();
});
btnwipe.addEventListener("click",()=>{
localStorage.removeItem(profilekey);
profile=null;
enrollsamples=[];
enrollphrase="";
enrolltimes=[];
lastactual=null;
lasttextmatch=false;
enrollinput.value="";
updatetelemetry(enrolltimes,enrollkeys,enrolldelta);
updatepips();
updateprofileui();
setverdict(null,"STANDBY","var(--cyan)",null);
setstatus(enrollmsg,"Stored profile wiped. Ready to enroll.","");
});
btnclearhistory.addEventListener("click",()=>{
history=[];
savejson(historykey,history);
renderhistory();
});
toleranceslider.addEventListener("input",updatesliderui);
enrollform.addEventListener("submit",(e)=>{
e.preventDefault();
const val=enrollinput.value;
if(val.length<4){
setstatus(enrollmsg,"Passphrase must be at least 4 characters.","error");
return;
}
if(enrolltimes.length!==val.length){
setstatus(enrollmsg,"Timing desync detected. Clear and retype naturally.","error");
enrollinput.value="";
enrolltimes.length=0;
updatetelemetry(enrolltimes,enrollkeys,enrolldelta);
return;
}
if(enrollsamples.length===0){
enrollphrase=val;
}else if(val!==enrollphrase){
setstatus(enrollmsg,"Must match Rep 1 exactly. Retype Rep "+(enrollsamples.length+1)+".","error");
enrollinput.value="";
enrolltimes.length=0;
updatetelemetry(enrolltimes,enrollkeys,enrolldelta);
return;
}
enrollsamples.push(getintervals(enrolltimes));
enrollinput.value="";
enrolltimes.length=0;
updatetelemetry(enrolltimes,enrollkeys,enrolldelta);
updatepips();
if(enrollsamples.length<3){
setstatus(enrollmsg,"Rep "+enrollsamples.length+"/3 captured. Type it again.","");
enrollinput.focus();
return;
}
const avgintervals=[];
const len=enrollsamples[0].length;
for(let i=0;i<len;i++){
avgintervals.push((enrollsamples[0][i]+enrollsamples[1][i]+enrollsamples[2][i])/3);
}
profile={phrase:enrollphrase,intervals:avgintervals,createdat:Date.now()};
savejson(profilekey,profile);
enrollsamples=[];
enrollphrase="";
updatepips();
updateprofileui();
setverdict(100,"ENROLLED","var(--green)",0);
setstatus(enrollmsg,"Profile enrolled & saved! Switching to Unlock mode.","success");
switchmode("unlock");
});
unlockform.addEventListener("submit",(e)=>{
e.preventDefault();
if(!profile){
setstatus(verifymsg,"No enrolled profile found. Enroll first.","error");
return;
}
const val=verifyinput.value;
const tol=Number(toleranceslider.value);
const nowstr=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
const modebadge=normalizedmode?"NORM":"STRICT";
if(val!==profile.phrase){
lastactual=null;
lasttextmatch=false;
setverdict(0,"ACCESS DENIED","var(--red)",null);
setstatus(verifymsg,"Passphrase text mismatch.","error");
history.unshift({time:nowstr,mode:modebadge,score:0,granted:false});
history=history.slice(0,5);
savejson(historykey,history);
renderhistory();
verifyinput.value="";
verifytimes.length=0;
updatetelemetry(verifytimes,verifykeys,verifydelta);
return;
}
const actual=getintervals(verifytimes);
const res=scoreattempt(profile.intervals,actual,tol,normalizedmode);
const granted=res.score>=50;
lastactual=actual;
lasttextmatch=true;
setverdict(res.score,granted?"ACCESS GRANTED":"ACCESS DENIED",granted?"var(--green)":"var(--red)",res.avgdev);
setstatus(verifymsg,granted?"Cadence verified ("+res.score+"% match).":"Rhythm mismatch ("+res.score+"% < 50% threshold).",granted?"success":"error");
rendercadence(profile.intervals,actual,tol);
history.unshift({time:nowstr,mode:modebadge,score:res.score,granted});
history=history.slice(0,5);
savejson(historykey,history);
renderhistory();
verifyinput.value="";
verifytimes.length=0;
updatetelemetry(verifytimes,verifykeys,verifydelta);
});
updatepips();
updateprofileui();
renderhistory();
updatesliderui();
if(profile)switchmode("unlock");
});
