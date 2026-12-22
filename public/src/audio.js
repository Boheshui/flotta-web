// Bach, BWV 846, Prelude bars 1–4, BGA XIV (1866). Soft bell rendering.
let audio,master,enabled=false;
function tone(midi,time){
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.value=440*2**((midi-69)/12);
 gain.gain.setValueAtTime(0,time);
 gain.gain.linearRampToValueAtTime(.038,time+.045);
 gain.gain.exponentialRampToValueAtTime(.0001,time+2.7);
 osc.connect(gain).connect(master);osc.start(time);osc.stop(time+2.8)
}
function bubble(){
 if(!enabled)return;
 const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 osc.frequency.setValueAtTime(370,t);osc.frequency.exponentialRampToValueAtTime(990,t+.09);
 g.gain.setValueAtTime(.028,t);g.gain.exponentialRampToValueAtTime(.0001,t+.12);
 osc.connect(g).connect(master);osc.start();osc.stop(t+.13);
}
function startAudio(){
 audio=new AudioContext();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
 const noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate);
 const samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*.35;
 const water=audio.createBufferSource(),filter=audio.createBiquadFilter();
 filter.frequency.value=410;water.buffer=noise;water.loop=true;
 water.connect(filter).connect(master);water.start();
 const chords=[[48,52,55,60,64],[48,50,57,62,65],[47,50,55,62,65],[48,52,55,60,64]];
 let beat=0,next=audio.currentTime;
 setInterval(()=>{
 const now=audio.currentTime;
 filter.frequency.setTargetAtTime([530,720,340,230,370,460,285][window.acoustic??6]+120*Math.sin(now*.68),now,.25);
 next=Math.max(now,next);
 while(next<now+.45){
 tone(chords[Math.floor(beat/16)][[0,1,2,3,4,2,3,4][beat%8]],next);
 beat=(beat+1)%64;next+=beat===0?2.5:[.36,.28,.39,.48,.38,.33,.42][window.acoustic??6]
 }
 },125)
}
const sound=document.querySelector('#sound');
sound.onclick=()=>{
 if(!audio)startAudio();audio.resume();enabled=!enabled;
 master.gain.setTargetAtTime(enabled?.75:0,audio.currentTime,.1);
 sound.lastChild.textContent=enabled?'关闭声音':'开启声音';
 sound.classList.toggle('active',enabled)
};
document.addEventListener('click',e=>{if(e.target.closest('button'))bubble()});
document.addEventListener('visibilitychange',()=>{if(audio)document.hidden?audio.suspend():audio.resume()})
