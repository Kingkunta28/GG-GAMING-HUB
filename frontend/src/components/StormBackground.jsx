import { useEffect, useRef } from "react";
import "./StormBackground.css";

const random = (min, max) => min + Math.random() * (max - min);
const makeRain = (w, h, count) => Array.from({length:count},()=>({x:random(-w*.2,w),y:random(-h,h),length:random(9,25),speed:random(520,980),alpha:random(.08,.3)}));
const makeParticles = (w,h,count)=>Array.from({length:count},(_,i)=>({x:random(0,w),y:random(0,h),r:random(.8,2.7),vx:random(-4,8),vy:random(-9,-2),phase:random(0,Math.PI*2),color:i%3===0?"139,92,246":i%3===1?"34,211,238":"0,168,255"}));
const makeClouds=(w,h)=>Array.from({length:11},(_,i)=>({x:random(-w*.2,w),y:random(-h*.05,h*.5),w:random(w*.2,w*.46),h:random(60,150),speed:random(1.5,5)*(i%2?1:-1),alpha:random(.035,.1),depth:random(.45,1)}));
const makeBolt=(w,h)=>{
  const points=[{x:random(w*.08,w*.92),y:-20}],target=random(h*.42,h*.98);
  while(points.at(-1).y<target){const p=points.at(-1);points.push({x:Math.max(5,Math.min(w-5,p.x+random(-34,34))),y:p.y+random(22,48)});}
  return{points,life:1,branches:Math.random()>.45};
};
const strokeBolt=(ctx,points,alpha,width)=>{
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);points.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineCap="round";ctx.lineJoin="round";
  ctx.shadowColor=`rgba(105,210,255,${alpha})`;ctx.shadowBlur=22;ctx.strokeStyle=`rgba(126,220,255,${alpha*.72})`;ctx.lineWidth=width*4;ctx.stroke();
  ctx.shadowBlur=10;ctx.strokeStyle=`rgba(235,249,255,${alpha})`;ctx.lineWidth=width;ctx.stroke();
};

export default function StormBackground(){
  const canvasRef=useRef(null);
  useEffect(()=>{
    const canvas=canvasRef.current,ctx=canvas.getContext("2d",{alpha:true}),motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let w=0,h=0,frame=0,last=performance.now(),untilBolt=random(2200,6200),boltTimer=0,flash=0,bolt=null,rain=[],particles=[],clouds=[],stopped=false;
    const resize=()=>{
      const dpr=Math.min(window.devicePixelRatio||1,1.75);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=`${w}px`;canvas.style.height=`${h}px`;ctx.setTransform(dpr,0,0,dpr,0,0);
      rain=makeRain(w,h,Math.min(280,Math.floor(w*h/6000)));particles=makeParticles(w,h,Math.min(48,Math.floor(w/24)));clouds=makeClouds(w,h);
      if(motion.matches){cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}
    };
    const sky=()=>{
      const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#02040a");g.addColorStop(.42,"#071127");g.addColorStop(.72,"#120d28");g.addColorStop(1,"#030610");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      const glow=ctx.createRadialGradient(w*.78,h*.15,0,w*.78,h*.15,w*.62);glow.addColorStop(0,"rgba(75,40,150,.16)");glow.addColorStop(.42,"rgba(0,110,220,.055)");glow.addColorStop(1,"transparent");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    };
    const drawClouds=(dt,reduced)=>{
      ctx.save();ctx.globalCompositeOperation="screen";clouds.forEach(c=>{if(!reduced)c.x+=c.speed*c.depth*dt;if(c.x>w+c.w*.4)c.x=-c.w;if(c.x<-c.w)c.x=w+c.w*.2;
        const g=ctx.createRadialGradient(c.x,c.y,4,c.x,c.y,c.w*.55);g.addColorStop(0,`rgba(92,112,165,${c.alpha})`);g.addColorStop(.48,`rgba(44,55,105,${c.alpha*.7})`);g.addColorStop(1,"transparent");ctx.fillStyle=g;ctx.save();ctx.scale(1,c.h/c.w);ctx.beginPath();ctx.arc(c.x,c.y*(c.w/c.h),c.w*.56,0,Math.PI*2);ctx.fill();ctx.restore();});ctx.restore();
    };
    const drawParticles=(time,dt,reduced)=>{
      ctx.save();ctx.globalCompositeOperation="screen";particles.forEach(p=>{if(!reduced){p.x+=p.vx*dt;p.y+=p.vy*dt}if(p.y<-10)p.y=h+10;if(p.x>w+10)p.x=-10;if(p.x<-10)p.x=w+10;
        const pulse=reduced?.3:.24+Math.sin(time*.001+p.phase)*.12;ctx.shadowBlur=12;ctx.shadowColor=`rgba(${p.color},.65)`;ctx.fillStyle=`rgba(${p.color},${pulse})`;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});ctx.restore();
    };
    const drawRain=(dt,reduced)=>{
      if(reduced)return;ctx.save();ctx.lineWidth=.7;rain.forEach(d=>{d.y+=d.speed*dt;d.x+=d.speed*dt*.12;if(d.y>h+30||d.x>w+30){d.y=random(-h*.4,-20);d.x=random(-w*.15,w)}ctx.strokeStyle=`rgba(125,190,235,${d.alpha})`;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-d.length*.12,d.y-d.length);ctx.stroke();});ctx.restore();
    };
    const render=time=>{
      if(stopped)return;const reduced=motion.matches,dt=Math.min((time-last)/1000,.034);last=time;sky();drawClouds(dt,reduced);drawParticles(time,dt,reduced);drawRain(dt,reduced);
      if(!reduced){boltTimer+=dt*1000;if(boltTimer>=untilBolt){bolt=makeBolt(w,h);flash=random(.28,.52);boltTimer=0;untilBolt=random(2300,7600)}
        if(bolt?.life>0){strokeBolt(ctx,bolt.points,bolt.life,1.15);if(bolt.branches&&bolt.points.length>5){const start=Math.floor(bolt.points.length*.42),branch=bolt.points.slice(start,start+4).map((p,i)=>({x:p.x+i*random(12,24),y:p.y+i*random(5,14)}));strokeBolt(ctx,branch,bolt.life*.6,.65)}bolt.life-=dt*5.5}
        if(flash>.005){ctx.fillStyle=`rgba(185,220,255,${flash})`;ctx.fillRect(0,0,w,h);flash*=Math.pow(.015,dt)}}
      if(!reduced)frame=requestAnimationFrame(render);
    };
    const visibility=()=>{stopped=document.hidden;if(stopped)cancelAnimationFrame(frame);else{last=performance.now();frame=requestAnimationFrame(render)}};
    const motionChange=()=>{cancelAnimationFrame(frame);last=performance.now();frame=requestAnimationFrame(render)};
    resize();frame=requestAnimationFrame(render);addEventListener("resize",resize);document.addEventListener("visibilitychange",visibility);motion.addEventListener("change",motionChange);
    return()=>{stopped=true;cancelAnimationFrame(frame);removeEventListener("resize",resize);document.removeEventListener("visibilitychange",visibility);motion.removeEventListener("change",motionChange)};
  },[]);
  return <div className="storm-background" aria-hidden="true"><canvas ref={canvasRef}/><div className="storm-vignette"/></div>;
}
