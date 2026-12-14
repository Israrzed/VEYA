import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { createPeerConnection } from './webrtc';

const SERVER = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

export function useMeeting() {
  const socketRef = useRef(null), peersRef = useRef({});
  const localStreamRef = useRef(null), screenStreamRef = useRef(null), audioElsRef = useRef({});
  const [room, setRoom] = useState(null), [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]), [micOn, setMicOn] = useState(false), [cameraOn, setCameraOn] = useState(false), [screenSharing, setScreenSharing] = useState(false);
  const [localName, setLocalName] = useState('Guest'), [speaking, setSpeaking] = useState({});
  const [speakingSeconds, setSpeakingSeconds] = useState({}), [timeline, setTimeline] = useState([]);
  const [error, setError] = useState(''), [sharedDataset, setSharedDataset] = useState([]), [sharedDashboard, setSharedDashboard] = useState(null), [remoteStreams, setRemoteStreams] = useState({});
  const [localStreamVersion, setLocalStreamVersion] = useState(0);

  const attachMedia = useCallback((id, stream) => {
    setRemoteStreams(prev => ({ ...prev, [id]: stream }));
    let el = audioElsRef.current[id];
    if (!el) { el = document.createElement('audio'); el.autoplay = true; el.playsInline = true; el.dataset.peer = id; document.body.appendChild(el); audioElsRef.current[id] = el; }
    const audioTracks=stream.getAudioTracks(); if(audioTracks.length) el.srcObject = new MediaStream(audioTracks); el.play().catch(() => {});
  }, []);

  const signal = useCallback((to, payload) => socketRef.current?.emit('signal', { to, signal: payload }), []);
  const createPeer = useCallback((id) => {
    if (peersRef.current[id]) return peersRef.current[id];
    const pc = createPeerConnection(id, localStreamRef.current, signal, attachMedia);
    peersRef.current[id] = pc;
    return pc;
  }, [signal, attachMedia]);
  const offerPeer = useCallback(async id => {
    try {
      const pc = createPeer(id);
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      signal(id, { description: pc.localDescription });
    } catch (e) { console.warn('WebRTC offer failed', e); }
  }, [createPeer, signal]);

  useEffect(() => {
    const socket = io(SERVER, { autoConnect: true }); socketRef.current = socket;
    socket.on('room-state', data => { setRoom(data.room); setParticipants(data.participants); setMessages(data.messages || []); setSharedDataset(data.sharedDataset||[]); setSharedDashboard(data.sharedDashboard||null); });
    socket.on('participant-joined', async person => {
      setParticipants(prev => [...prev.filter(p => p.id !== person.id), person]);
      if (localStreamRef.current) await offerPeer(person.id);
    });
    socket.on('participant-left', id => {
      setParticipants(prev => prev.filter(p => p.id !== id));
      peersRef.current[id]?.close(); delete peersRef.current[id];
      if (audioElsRef.current[id]) { audioElsRef.current[id].srcObject = null; audioElsRef.current[id].remove(); delete audioElsRef.current[id]; }
      setRemoteStreams(prev => { const next={...prev}; delete next[id]; return next; });
    });
    socket.on('participant-updated', person => setParticipants(prev => prev.map(p => p.id === person.id ? person : p)));
    socket.on('chat-message', msg => setMessages(prev => [...prev, msg]));
    socket.on('shared-dataset', rows => setSharedDataset(Array.isArray(rows) ? rows : []));
    socket.on('shared-dashboard', settings => setSharedDashboard(settings||null));
    socket.on('signal', async ({ from, signal: incoming }) => {
      try {
        let pc = peersRef.current[from];
        if (!pc) pc = createPeer(from);
        if (incoming.description) {
          await pc.setRemoteDescription(incoming.description);
          if (incoming.description.type === 'offer') { const answer=await pc.createAnswer(); await pc.setLocalDescription(answer); signal(from,{description:pc.localDescription}); }
        } else if (incoming.candidate) await pc.addIceCandidate(incoming.candidate);
      } catch (e) { console.warn('WebRTC signalling:', e); }
    });
    return () => { Object.values(peersRef.current).forEach(p => p.close()); Object.values(audioElsRef.current).forEach(el=>el.remove()); socket.disconnect(); };
  }, [createPeer, offerPeer, signal]);

  const join = useCallback((name, code, avatarId, role='Participant') => {
    const cleanName = name.trim() || 'Guest'; setLocalName(cleanName);
    socketRef.current.emit('join-room', { name: cleanName, code: code.trim().toUpperCase(), avatarId, role }, response => {
      if (!response?.ok) { setError(response?.error || 'Could not join room'); return; }
      setError(''); setRoom(response.room); setParticipants(response.participants);
    });
  }, []);
  const createRoom = useCallback((name, title, sessionType, avatarId, role='Host') => {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    setLocalName(name.trim() || 'Host');
    socketRef.current.emit('create-room', { name: name.trim() || 'Host', title: title.trim() || 'Open conversation', code, sessionType, avatarId, role }, response => {
      if (!response?.ok) { setError(response?.error || 'Could not create room'); return; }
      setRoom(response.room); setParticipants(response.participants); setError('');
    });
  }, []);

  const acquireStream = useCallback(async constraints => {
    try {
      const fresh = await navigator.mediaDevices.getUserMedia(constraints);
      if (!localStreamRef.current) localStreamRef.current = new MediaStream();
      fresh.getTracks().forEach(track => { localStreamRef.current.addTrack(track); });
      setLocalStreamVersion(v=>v+1);
      Object.entries(peersRef.current).forEach(([id,pc]) => fresh.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current)));
      // Renegotiate each existing peer after adding a new media track.
      await Promise.all(Object.keys(peersRef.current).map(offerPeer));
      return fresh;
    } catch (e) { setError(`تعذر الوصول إلى الوسائط: ${e.message || 'تحققي من صلاحية الكاميرا والميكروفون.'}`); throw e; }
  }, [offerPeer]);
  const enableMic = useCallback(async () => {
    try {
      const current=localStreamRef.current;
      if (current?.getAudioTracks().some(t=>t.readyState==='live')) { current.getAudioTracks().forEach(t=>t.enabled=true); setMicOn(true); socketRef.current?.emit('update-participant',{micOn:true}); return; }
      await acquireStream({audio:true,video:false}); setMicOn(true); socketRef.current?.emit('update-participant',{micOn:true});
      const stream=localStreamRef.current; const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if (AudioContextClass) { const ctx=new AudioContextClass(), source=ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks())), analyser=ctx.createAnalyser(); analyser.fftSize=512; source.connect(analyser); const data=new Uint8Array(analyser.frequencyBinCount); let active=false;
        const monitor=()=>{ if(!localStreamRef.current||!stream.getAudioTracks().some(t=>t.readyState==='live'))return; analyser.getByteFrequencyData(data); const avg=data.reduce((a,b)=>a+b,0)/data.length; const next=avg>13; if(next!==active){active=next;socketRef.current?.emit('update-participant',{speaking:next});if(next)setTimeline(prev=>[...prev.slice(-19),{name:localName,time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}]);} if(next)setSpeakingSeconds(prev=>({...prev,[localName]:(prev[localName]||0)+.25})); requestAnimationFrame(monitor); }; monitor(); }
    } catch {}
  }, [acquireStream,localName]);
  const disableMic = useCallback(() => { localStreamRef.current?.getAudioTracks().forEach(t=>{t.enabled=false;}); setMicOn(false); setSpeaking({}); socketRef.current?.emit('update-participant',{micOn:false,speaking:false}); }, []);
  const enableCamera = useCallback(async () => { try { if(localStreamRef.current?.getVideoTracks().some(t=>t.readyState==='live')){localStreamRef.current.getVideoTracks().forEach(t=>t.enabled=true);setCameraOn(true);socketRef.current?.emit('update-participant',{cameraOn:true});return;} await acquireStream({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'},audio:false}); setCameraOn(true);socketRef.current?.emit('update-participant',{cameraOn:true}); } catch {} }, [acquireStream]);
  const disableCamera = useCallback(() => { localStreamRef.current?.getVideoTracks().forEach(t=>{t.enabled=false;}); setCameraOn(false);socketRef.current?.emit('update-participant',{cameraOn:false}); }, []);
  const toggleScreenShare = useCallback(async () => {
    if(screenStreamRef.current){screenStreamRef.current.getTracks().forEach(t=>t.stop());screenStreamRef.current=null;setScreenSharing(false);const cam=localStreamRef.current?.getVideoTracks().find(t=>t.enabled);Object.values(peersRef.current).forEach(pc=>{const sender=pc.getSenders().find(s=>s.track?.kind==='video');if(sender)sender.replaceTrack(cam||null).catch(()=>{});});return;}
    try { const display=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true}); screenStreamRef.current=display;setScreenSharing(true); const track=display.getVideoTracks()[0];
      Object.values(peersRef.current).forEach(pc=>{const sender=pc.getSenders().find(s=>s.track?.kind==='video');if(sender)sender.replaceTrack(track).catch(()=>{});else pc.addTrack(track,display);});
      await Promise.all(Object.keys(peersRef.current).map(offerPeer));
      track.onended=()=>{screenStreamRef.current=null;setScreenSharing(false);const cam=localStreamRef.current?.getVideoTracks().find(t=>t.enabled);Object.values(peersRef.current).forEach(pc=>{const sender=pc.getSenders().find(s=>s.track?.kind==='video');if(sender)sender.replaceTrack(cam||null).catch(()=>{});});};
    } catch(e){setError(`تعذرت مشاركة الشاشة: ${e.message}`);}
  }, []);
  const updateRole = useCallback((id, role) => { socketRef.current?.emit('update-participant',{targetId:id,role}); }, []);
  const shareDataset = useCallback(rows => { setSharedDataset(rows); socketRef.current?.emit('share-dataset', rows); }, []);
  const shareDashboard = useCallback(settings => socketRef.current?.emit('share-dashboard',settings), []);
  const sendMessage = useCallback(text => { if(text.trim()) socketRef.current.emit('chat-message',{text:text.trim()}); }, []);
  const leave = useCallback(() => { localStreamRef.current?.getTracks().forEach(t=>t.stop());screenStreamRef.current?.getTracks().forEach(t=>t.stop());localStreamRef.current=null;screenStreamRef.current=null;Object.values(peersRef.current).forEach(p=>p.close());peersRef.current={};Object.values(audioElsRef.current).forEach(el=>{el.srcObject=null;el.remove();});audioElsRef.current={};setCameraOn(false);setMicOn(false);setScreenSharing(false);socketRef.current?.emit('leave-room');setRoom(null);setParticipants([]);setMessages([]);setRemoteStreams({});setError(''); }, []);
  return {room,participants,messages,sharedDataset,sharedDashboard,shareDataset,shareDashboard,updateRole,micOn,cameraOn,screenSharing,localStream:localStreamRef.current,localScreenStream:screenStreamRef.current,localStreamVersion,remoteStreams,localName,localId:socketRef.current?.id,speaking,speakingSeconds,timeline,error,join,createRoom,enableMic,disableMic,enableCamera,disableCamera,toggleScreenShare,sendMessage,leave};
}
