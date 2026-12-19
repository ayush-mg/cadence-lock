"use strict";
document.addEventListener("DOMContentLoaded",()=>{
const profilekey="cadencelockprofile";
const historykey="cadencelockhistory";
const rootel=document.documentElement;
const ripplecanvas=document.getElementById("ripplecanvas");
const rctx=ripplecanvas.getContext("2d");
const followtext=document.getElementById("followtext");
const flashtoggle=document.getElementById("flashtoggle");
const tiltcards=document.querySelectorAll(".tiltcard");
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
let ripples=[];
let animrunning=false;
let targetx=-200;
let targety=-200;
let curx=-200;
let cury=-200;
let followloopon=false;
let profile=loadjson(profilekey,null);
let history=loadjson(historykey,[]);
function resizecanvas(){
ripplecanvas.width=window.innerWidth;
ripplecanvas.height=window.innerHeight;
}
function spawnripple(x,y,color){
ripples.push({x,y,r:6,maxr:130,alpha:0.55,color});
ripples.push({x,y,r:2,maxr:90,alpha:0.35,color});
if(!animrunning){
animrunning=true;
requestAnimationFrame(drawripples);
}
}
function spawnkeyripple(inputel,color){
const rect=inputel.getBoundingClientRect();
const offset=(Math.random()-0.5)*Math.min(200,rect.width*0.65);
spawnripple(rect.left+rect.width*0.5+offset,rect.top+rect.height*0.5,color);
}
function drawripples(){
rctx.clearRect(0,0,ripplecanvas.width,ripplecanvas.height);
for(let i=ripples.length-1;i>=0;i--){
const rp=ripples[i];
rp.r+=2.6;
rp.alpha*=0.95;
if(rp.alpha<0.01||rp.r>rp.maxr){
ripples.splice(i,1);
continue;
}
rctx.beginPath();
rctx.arc(rp.x,rp.y,rp.r,0,Math.PI*2);
rctx.strokeStyle=rp.color;
rctx.globalAlpha=rp.alpha;
rctx.lineWidth=1.8;
rctx.stroke();
}
rctx.globalAlpha=1;
if(ripples.length>0){
requestAnimationFrame(drawripples);
}else{
animrunning=false;
}
}
function updatefollow(){
curx+=(targetx-curx)*0.16;
cury+=(targety-cury)*0.16;
followtext.style.transform="translate3d("+Math.round(curx)+"px,"+Math.round(cury)+"px,0)";
if(Math.abs(targetx-curx)>0.4||Math.abs(targety-cury)>0.4){
requestAnimationFrame(updatefollow);
}else{
followloopon=false;
}
}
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
keysel.textContent=timestamps.length+" keys";
if(timestamps.length>=2){
const delta=Math.round(timestamps[timestamps.length-1]-timestamps[timestamps.length-2]);
deltael.textContent="Δ "+delta+" ms";
followtext.textContent="CADENCE // Δ "+delta+" ms";
}else{
deltael.textContent="Δ -- ms";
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
spawnkeyripple(inputel,document.body.classList.contains("flashlight")?"#e09f3e":"#d1492a");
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
function setverdict(score,label,color,pourbg,avgdev){
rootel.style.setProperty("--statecolor",color);
rootel.style.setProperty("--pourbg",pourbg);
scorenum.textContent=score===null?"--%":score+"%";
verdictbadge.textContent=label;
meterfill.style.height=(score===null?0:score)+"%";
avgdevchip.textContent="Avg Δ "+(avgdev===null?"--":avgdev)+" ms";
followtext.textContent=score===null?"CADENCE // STANDBY":label.toUpperCase()+" · "+score+"%";
}
function rendercadence(expected,actual,tolerance){
if(!expected||!expected.length||!profile){
cadencechart.innerHTML='<p class="emptychart">Enroll a passphrase to inspect inter-keystroke intervals.</p>';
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
const state=item.granted?"Unlocked":"Denied";
return '<li class="historyitem">'
+'<span>'+item.time+' · '+item.mode+'</span>'
+'<span class="'+cls+'">'+item.score+'% '+state+'</span>'
+'</li>';
}).join("");
}
function updateprofileui(){
if(profile){
profilebadge.textContent="Armed ("+profile.phrase.length+" chars)";
profilebadge.className="profilebadge ready";
verifyhint.textContent="Expected: "+profile.phrase.length+" chars";
rendercadence(profile.intervals,null,Number(toleranceslider.value));
}else{
profilebadge.textContent="No profile";
profilebadge.className="profilebadge";
verifyhint.textContent="Enroll first";
rendercadence(null,null,Number(toleranceslider.value));
}
}
function updatepips(){
enrollpips.forEach((pip,idx)=>{
pip.classList.toggle("filled",idx<enrollsamples.length);
});
enrollrep.textContent="Rep "+Math.min(3,enrollsamples.length+1)+" / 3";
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
if(tol<=60)strictnesslabel.textContent="Ultra Strict";
else if(tol<=130)strictnesslabel.textContent="Balanced";
else strictnesslabel.textContent="Forgiving";
if(profile&&lastactual&&lasttextmatch){
const res=scoreattempt(profile.intervals,lastactual,tol,normalizedmode);
const granted=res.score>=50;
setverdict(res.score,granted?"Access Granted":"Access Denied",granted?"var(--sage)":"var(--vermilion)",granted?"rgba(31,111,80,0.2)":"rgba(209,73,42,0.18)",res.avgdev);
rendercadence(profile.intervals,lastactual,tol);
}else if(profile){
rendercadence(profile.intervals,getintervals(verifytimes),tol);
}
}
window.addEventListener("resize",resizecanvas);
window.addEventListener("pointermove",(e)=>{
rootel.style.setProperty("--fx",e.clientX+"px");
rootel.style.setProperty("--fy",e.clientY+"px");
targetx=e.clientX+16;
targety=e.clientY+18;
if(!followloopon){
followloopon=true;
requestAnimationFrame(updatefollow);
}
});
window.addEventListener("pointerdown",(e)=>{
spawnripple(e.clientX,e.clientY,document.body.classList.contains("flashlight")?"#e09f3e":"#191613");
});
tiltcards.forEach((card)=>{
card.addEventListener("mousemove",(e)=>{
const rect=card.getBoundingClientRect();
const px=(e.clientX-rect.left)/rect.width-0.5;
const py=(e.clientY-rect.top)/rect.height-0.5;
card.style.transform="perspective(900px) rotateX("+(-py*5).toFixed(2)+"deg) rotateY("+(px*5).toFixed(2)+"deg)";
});
card.addEventListener("mouseleave",()=>{
card.style.transform="perspective(900px) rotateX(0deg) rotateY(0deg)";
});
});
flashtoggle.addEventListener("click",()=>{
const on=document.body.classList.toggle("flashlight");
flashtoggle.setAttribute("aria-pressed",String(on));
flashtoggle.textContent=on?"☀ Light":"🌙 Dark";
});
tabenroll.addEventListener("click",()=>switchmode("enroll"));
tabunlock.addEventListener("click",()=>switchmode("unlock"));
modetoggle.addEventListener("click",()=>{
normalizedmode=!normalizedmode;
modetoggle.setAttribute("aria-pressed",String(normalizedmode));
modetoggle.textContent=normalizedmode?"Normalized":"Strict ms";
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
setverdict(null,"Standby","var(--ink)","rgba(25,22,19,0.14)",null);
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
setverdict(100,"Enrolled","var(--sage)","rgba(31,111,80,0.2)",0);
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
const modebadge=normalizedmode?"Norm":"Strict";
if(val!==profile.phrase){
lastactual=null;
lasttextmatch=false;
setverdict(0,"Access Denied","var(--vermilion)","rgba(209,73,42,0.18)",null);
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
setverdict(res.score,granted?"Access Granted":"Access Denied",granted?"var(--sage)":"var(--vermilion)",granted?"rgba(31,111,80,0.2)":"rgba(209,73,42,0.18)",res.avgdev);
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
resizecanvas();
updatepips();
updateprofileui();
renderhistory();
updatesliderui();
if(profile)switchmode("unlock");
});
