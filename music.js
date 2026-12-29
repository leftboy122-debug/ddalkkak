// Original pentatonic phrases. Schedule one measure ahead on the audio clock.
const score=(()=>{
  const themes={
    travel:[[62,69,74,76,78,76,74,69],[59,66,69,74,76,0,74,69],[55,62,67,69,71,74,71,69],[57,64,69,71,69,66,62,0]],
    field:[[50,57,62,64,65,64,62,57],[48,55,60,62,67,65,64,60],[46,53,58,62,65,69,65,62],[45,52,57,60,64,60,57,52]],
    peace:[[55,62,67,71,74,79,78,74],[57,64,69,71,76,74,71,69],[59,66,71,74,78,81,78,74],[50,57,62,69,74,0,0,0]]
  }
  let timer,bus,next,bar,theme
  function note(midi,start,length,volume,kind='sine'){
    const osc=audio.createOscillator(),gain=audio.createGain()
    osc.type=kind
    const hz=440*2**((midi-69)/12)
    osc.frequency.setValueAtTime(hz,start)
    if(midi<38)osc.frequency.exponentialRampToValueAtTime(hz*.48,start+.13)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.linearRampToValueAtTime(volume,start+.014)
    gain.gain.exponentialRampToValueAtTime(.0001,start+length)
    osc.connect(gain).connect(bus)
    osc.start(start)
    osc.stop(start+length+.02)
  }
  function tick(){
    const now=audio.currentTime
    const scene=state.ending||$('#panel[open] .endCard')?'peace':state.view==='battle'&&$('#title').hidden?'field':'travel'
    if(theme!==scene){
      if(bus){
        bus.gain.setTargetAtTime(0,now,.08)
        const previous=bus
        setTimeout(()=>previous.disconnect(),600)
      }
      theme=scene
      bus=audio.createGain()
      bus.connect(audio.destination)
      next=now+.06
      bar=0
    }
    if(next>now+.35)return
    next=Math.max(next,now+.02)
    const phrase=themes[theme][bar%4],field=theme==='field',beat=field?.26:.43
    note(phrase[0]-12,next,beat*9,.045)
    phrase.forEach((n,i)=>{
      const t=next+beat*i
      if(field&&[0,3,4,6].includes(i))note(36,t,.32,i===0?.082:.046)
      if(!n||!field&&i%2&&bar%2)return
      note(n,t,beat*3.4,i%2?.022:.036,'triangle')
      note(n+12,t,beat*.85,.012)
    })
    bar++
    next+=beat*8
  }
  return on=>{
    clearInterval(timer)
    if(on){
      tick()
      timer=setInterval(tick,160)
    }else{
      bus?.disconnect()
      bus=theme=null
    }
  }
})()
