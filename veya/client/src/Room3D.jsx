import React from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Float, OrbitControls, Text } from '@react-three/drei';
import { avatarById } from './avatarConfig';

const WOOD = '#9a785b';
function HumanAvatar({ person, position, rotation = 0 }) {
  const avatar = avatarById(person.avatarId);
  const active = person.speaking;
  return <group position={position} rotation={[0, rotation, 0]}>
    {active && <mesh position={[0,1.18,0]}><sphereGeometry args={[.72,24,24]}/><meshBasicMaterial color="#c69a76" transparent opacity={.13}/></mesh>}
    <mesh position={[0,1.72,0]} castShadow><sphereGeometry args={[.29,28,28]}/><meshStandardMaterial color={avatar.skin} roughness={.82}/></mesh>
    <mesh position={[0,1.91,-.015]} scale={avatar.style==='curly'?[1.06,.62,1.04]:avatar.style==='long'?[1.04,.72,1.08]:[1.02,.48,1.02]} castShadow><sphereGeometry args={[.30,24,20]}/><meshStandardMaterial color={avatar.hair} roughness={.9}/></mesh>
    {avatar.style==='long' && [-1,1].map(side=><mesh key={side} position={[side*.24,1.55,-.015]} castShadow><capsuleGeometry args={[.08,.48,5,10]}/><meshStandardMaterial color={avatar.hair}/></mesh>)}
    {avatar.style==='curly' && [-1,0,1].map((side,i)=><mesh key={side} position={[side*.18,2.02+(i%2)*.025,0]}><sphereGeometry args={[.12,16,16]}/><meshStandardMaterial color={avatar.hair}/></mesh>)}
    {[-1,1].map(side=><mesh key={side} position={[side*.10,1.74,.26]}><sphereGeometry args={[.025,12,12]}/><meshStandardMaterial color="#302923"/></mesh>)}
    <mesh position={[0,1.34,0]}><cylinderGeometry args={[.105,.12,.22,16]}/><meshStandardMaterial color={avatar.skin}/></mesh>
    <mesh position={[0,.91,0]} castShadow><capsuleGeometry args={[.26,.56,6,14]}/><meshStandardMaterial color={avatar.outfit} roughness={.76}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*.28,1.02,0]} rotation={[0,0,side*.13]}><mesh position={[side*.025,-.2,0]} castShadow><capsuleGeometry args={[.085,.40,5,10]}/><meshStandardMaterial color={avatar.outfit}/></mesh><mesh position={[side*.045,-.44,.015]}><sphereGeometry args={[.075,14,14]}/><meshStandardMaterial color={avatar.skin}/></mesh></group>)}
    {[-1,1].map(side=><group key={side} position={[side*.13,.49,0]}><mesh position={[0,-.24,0]} castShadow><capsuleGeometry args={[.10,.38,5,10]}/><meshStandardMaterial color="#59645b"/></mesh><mesh position={[0,-.49,.07]} castShadow><boxGeometry args={[.18,.10,.30]}/><meshStandardMaterial color="#f0eee5"/></mesh></group>)}
    <Text position={[0,2.22,0]} fontSize={.15} color={active?'#34483b':'#536257'} anchorX="center">{person.name}</Text>
    <Text position={[0,2.04,0]} fontSize={.085} color="#77877a" anchorX="center">{person.role||'Participant'}</Text>
  </group>;
}
function Chair({ position, rotation=0 }) {
  return <group position={position} rotation={[0,rotation,0]}>
    <mesh position={[0,.53,-.22]} castShadow><boxGeometry args={[.62,.12,.58]}/><meshStandardMaterial color="#d8d5c8" roughness={.82}/></mesh>
    <mesh position={[0,.91,-.48]} castShadow><boxGeometry args={[.64,.82,.12]}/><meshStandardMaterial color="#879b86" roughness={.8}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*.25,.28,-.22]} castShadow><cylinderGeometry args={[.035,.04,.52,10]}/><meshStandardMaterial color={WOOD}/></mesh>)}
  </group>;
}
function WindowPanel({x,z= -4.88,width=2.15}) {
  return <group position={[x,2.45,z]}>
    <mesh><boxGeometry args={[width,1.75,.10]}/><meshStandardMaterial color="#b8c9c2" roughness={.25} metalness={.1}/></mesh>
    <mesh position={[0,0,.07]}><boxGeometry args={[width-.13,1.62,.025]}/><meshBasicMaterial color="#dce9e5"/></mesh>
    <mesh position={[0,0,.09]}><boxGeometry args={[.055,1.65,.04]}/><meshStandardMaterial color="#f3f0e7"/></mesh>
    <mesh position={[0,0,.09]}><boxGeometry args={[width-.08,.055,.04]}/><meshStandardMaterial color="#f3f0e7"/></mesh>
  </group>;
}
function RoomShell({informal}) {
  return <>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow><planeGeometry args={[12,12]}/><meshStandardMaterial color={informal?'#d8cdbd':'#d9dfd4'} roughness={.92}/></mesh>
    <mesh position={[0,1.8,-5]} receiveShadow><boxGeometry args={[10,.12,.18]}/><meshStandardMaterial color="#e9e7dd"/></mesh>
    <mesh position={[-5,.62,0]}><boxGeometry args={[.10,1.24,10]}/><meshStandardMaterial color="#c8d4c5" transparent opacity={.42}/></mesh>
    <mesh position={[5,.62,0]}><boxGeometry args={[.10,1.24,10]}/><meshStandardMaterial color="#c8d4c5" transparent opacity={.42}/></mesh>
    <mesh position={[0,2.25,-5]}><boxGeometry args={[10,4.5,.055]}/><meshStandardMaterial color="#c9d9d2" transparent opacity={.16}/></mesh>
    <WindowPanel x={-2.55}/><WindowPanel x={0}/><WindowPanel x={2.55}/>
    <mesh position={[0,.10,-4.82]}><boxGeometry args={[9.8,.16,.16]}/><meshStandardMaterial color="#b6c2ad"/></mesh>
    <mesh position={[0,4.48,-4.82]}><boxGeometry args={[9.8,.14,.14]}/><meshStandardMaterial color="#c4cdbd"/></mesh>
    <group position={[4.25,0,2.5]}><mesh position={[0,1.25,0]}><boxGeometry args={[.06,2.5,1.55]}/><meshStandardMaterial color="#b28f70"/></mesh><mesh position={[-.04,1.25,.78]}><boxGeometry args={[.1,2.5,.08]}/><meshStandardMaterial color="#80674f"/></mesh></group>
    <mesh position={[-4.35,1.15,-3.2]}><boxGeometry args={[.72,1.85,.45]}/><meshStandardMaterial color="#a7b59d"/></mesh>
    {[-.45,0,.45].map((x,i)=><mesh key={i} position={[-4.35+x,2.2,-3.2]}><sphereGeometry args={[.28,16,12]}/><meshStandardMaterial color={i===1?'#718b72':'#91a78d'}/></mesh>)}
  </>;
}
function seatLayout(total, type) {
  // Classroom remains unchanged: seats face the teaching area.
  if (type==='lesson') return Array.from({length:total},(_,i)=>({x:((i%4)-1.5)*1.65,z:1.2+Math.floor(i/4)*1.35,rot:Math.PI}));

  // Every other meeting type uses a circle around the shared table.
  // Avatar forward is local +Z, so this rotation points each avatar inward.
  const radius=type==='gossip'?2.45:2.8;
  return Array.from({length:total},(_,i)=>{
    const a=(i/Math.max(total,1))*Math.PI*2-Math.PI/2;
    return {x:Math.cos(a)*radius,z:Math.sin(a)*radius,rot:-a-Math.PI/2};
  });
}
function Scene({participants,sessionType}) {
  const informal=sessionType==='gossip';
  const seats=seatLayout(participants.length,sessionType);
  const classroom=sessionType==='lesson';
  return <>
    <color attach="background" args={['#dfe7df']}/>
    <ambientLight intensity={1.05}/><hemisphereLight args={['#f5f4ec','#899a86',1.1]}/><directionalLight position={[-3,7,4]} intensity={2.1} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}/>
    <RoomShell informal={informal}/>
    {classroom ? <>
      <group position={[0,0,-3.25]}><mesh position={[0,1.45,0]} castShadow><boxGeometry args={[3.3,1.0,.28]}/><meshStandardMaterial color="#8c9e85"/></mesh><mesh position={[0,2.15,.17]}><boxGeometry args={[3.35,.07,.08]}/><meshStandardMaterial color="#c69a76"/></mesh><Text position={[0,1.48,.16]} fontSize={.24} color="#f7f5ed" anchorX="center">VEYA CLASS</Text></group>
      {seats.map((s,i)=><group key={i}><mesh position={[s.x,.78,s.z]} castShadow><boxGeometry args={[1.05,.12,.62]}/><meshStandardMaterial color="#b58e6c"/></mesh><mesh position={[s.x,.38,s.z+.08]}><boxGeometry args={[.08,.72,.08]}/><meshStandardMaterial color="#6e7d70"/></mesh><Chair position={[s.x,0,s.z+.5]} rotation={0}/></group>)}
    </> : <>
      <mesh position={[0,.73,0]} castShadow><cylinderGeometry args={[1.45,1.55,.18,64]}/><meshStandardMaterial color={informal?'#b28e70':'#9a785b'} roughness={.55}/></mesh>
      <mesh position={[0,.61,0]}><cylinderGeometry args={[.20,.28,.72,24]}/><meshStandardMaterial color="#80674f"/></mesh>
      <mesh position={[0,.22,0]}><cylinderGeometry args={[.72,.82,.12,32]}/><meshStandardMaterial color="#80674f"/></mesh>
      {seats.map((s,i)=><Chair key={i} position={[s.x,0,s.z]} rotation={s.rot}/>)}
    </>}
    {participants.map((p,i)=>{const s=seats[i]||{x:0,z:2.5,rot:Math.PI};return <HumanAvatar key={p.id} person={p} position={[s.x,0,s.z]} rotation={s.rot}/>;})}
    <mesh position={[0,.015,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[3.8,3.84,80]}/><meshBasicMaterial color="#a9bca5" transparent opacity={.8}/></mesh>
    <ContactShadows position={[0,-.06,0]} opacity={.25} scale={12} blur={2.5}/><Environment preset="city"/><OrbitControls enablePan={false} minDistance={6} maxDistance={12} maxPolarAngle={Math.PI/2.02} target={[0,1.2,0]}/>
  </>;
}
export default function Room3D({participants,sessionType}) {
  return <div className="scene"><Canvas shadows camera={{position:[8.5,7.2,10.5],fov:48}}><Scene participants={participants} sessionType={sessionType}/></Canvas></div>;
}
