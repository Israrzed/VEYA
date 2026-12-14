// WebRTC peer connection used for the small-room demonstration (mesh topology).
const turnUrl=import.meta.env.VITE_TURN_URL;
const iceServers=[{urls:'stun:stun.l.google.com:19302'}];
if(turnUrl)iceServers.push({urls:turnUrl,username:import.meta.env.VITE_TURN_USERNAME||undefined,credential:import.meta.env.VITE_TURN_CREDENTIAL||undefined});
const ICE = { iceServers };
export function createPeerConnection(remoteId, localStream, sendSignal, onTrack) {
  const pc = new RTCPeerConnection(ICE);
  localStream?.getTracks().forEach(track => pc.addTrack(track, localStream));
  pc.onicecandidate = event => { if (event.candidate) sendSignal(remoteId, { candidate: event.candidate }); };
  pc.ontrack = event => onTrack(remoteId, event.streams?.[0] || new MediaStream([event.track]));
  pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) pc.close(); };
  return pc;
}
