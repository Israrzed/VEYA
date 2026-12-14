const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const app = express();
app.use(cors({ origin: true }));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'Veya realtime server' }));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, methods: ['GET', 'POST'] } });
const rooms = new Map();
function publicPerson(p) { return { id:p.id, name:p.name, avatarId:p.avatarId, micOn:p.micOn, cameraOn:p.cameraOn, speaking:p.speaking, role:p.role, joinedAt:p.joinedAt }; }
function publicRoom(room) { return { code:room.code, title:room.title, sessionType:room.sessionType }; }
function leave(socket) {
  const code = socket.data.roomCode;
  if (!code || !rooms.has(code)) return;
  const room = rooms.get(code); const departing=room.participants.get(socket.id); room.participants.delete(socket.id);
  socket.to(code).emit('participant-left', socket.id); socket.leave(code); socket.data.roomCode = null;
  if (departing?.role==='Host' && room.participants.size) { const successor=[...room.participants.values()].sort((a,b)=>a.joinedAt-b.joinedAt)[0]; successor.role='Host'; io.to(code).emit('participant-updated',publicPerson(successor)); }
  if (!room.participants.size) rooms.delete(code);
}
io.on('connection', socket => {
  socket.on('create-room', ({ name, title, code, sessionType, avatarId, role }, ack = () => {}) => {
    leave(socket);
    const room = { code, title, sessionType: sessionType || 'work', createdAt:Date.now(), participants:new Map(), messages:[], dataset:[], dashboard:null };
    rooms.set(code, room); enterRoom(socket, room, name, avatarId, 'Host');
    ack({ ok:true, room:publicRoom(room), participants:[...room.participants.values()].map(publicPerson) });
  });
  socket.on('join-room', ({ name, code, avatarId, role }, ack = () => {}) => {
    leave(socket); const room = rooms.get(code);
    if (!room) return ack({ ok:false, error:'رمز الغرفة غير صحيح أو أن الغرفة لم تعد موجودة.' });
    if (room.participants.size >= 12) return ack({ ok:false, error:'الغرفة ممتلئة (الحد الأقصى 12 مشاركاً).' });
    enterRoom(socket, room, name, avatarId, role==='Host'?'Participant':role);
    ack({ ok:true, room:publicRoom(room), participants:[...room.participants.values()].map(publicPerson) });
  });
  socket.on('update-participant', patch => {
    const room=rooms.get(socket.data.roomCode), actor=room?.participants.get(socket.id); if (!room || !actor || !patch || typeof patch !== 'object') return;
    const targetId=typeof patch.targetId==='string' && actor.role==='Host' ? patch.targetId : socket.id;
    const person=room.participants.get(targetId); if(!person) return;
    if (targetId===socket.id && typeof patch.micOn === 'boolean') person.micOn=patch.micOn;
    if (targetId===socket.id && typeof patch.cameraOn === 'boolean') person.cameraOn=patch.cameraOn;
    if (targetId===socket.id && typeof patch.speaking === 'boolean') person.speaking=patch.speaking;
    const allowedRoles=['Host','Participant','Teacher','Student','Presenter','Interviewer','Candidate','Moderator','Panelist','Audience'];
    if (typeof patch.role === 'string' && allowedRoles.includes(patch.role) && (targetId===socket.id || actor.role==='Host')) person.role=patch.role;
    io.to(room.code).emit('participant-updated', publicPerson(person));
  });
  socket.on('share-dataset', rows => { const room=rooms.get(socket.data.roomCode); if(room && Array.isArray(rows)) { room.dataset=rows.slice(0,2000); io.to(room.code).emit('shared-dataset', room.dataset); } });
  socket.on('share-dashboard', settings => { const room=rooms.get(socket.data.roomCode); if(!room || !settings || typeof settings!=='object') return; room.dashboard={chartType:String(settings.chartType||'bar').slice(0,20),xKey:String(settings.xKey||'').slice(0,80),yKey:String(settings.yKey||'').slice(0,80),datasetFilter:String(settings.datasetFilter||'').slice(0,100),sortMode:['none','asc','desc'].includes(settings.sortMode)?settings.sortMode:'none'}; io.to(room.code).emit('shared-dashboard',room.dashboard); });
  socket.on('chat-message', ({ text }) => {
    const room=rooms.get(socket.data.roomCode), person=room?.participants.get(socket.id);
    if (!room || !person || typeof text !== 'string') return;
    const msg={ id:`${Date.now()}-${socket.id}`, name:person.name, text:text.slice(0,600), time:new Date().toISOString() };
    room.messages.push(msg); room.messages=room.messages.slice(-100); io.to(room.code).emit('chat-message',msg);
  });
  socket.on('signal', ({ to, signal }) => { if (typeof to==='string' && signal) io.to(to).emit('signal',{from:socket.id,signal}); });
  socket.on('leave-room',()=>leave(socket)); socket.on('disconnect',()=>leave(socket));
});
function enterRoom(socket, room, name, avatarId, role='Participant') {
  const person={ id:socket.id, name:String(name||'Guest').slice(0,32), avatarId:String(avatarId||'sage'), role:String(role||'Participant').slice(0,24), micOn:false, cameraOn:false, speaking:false, joinedAt:Date.now() };
  room.participants.set(socket.id,person); socket.join(room.code); socket.data.roomCode=room.code;
  socket.emit('room-state',{room:publicRoom(room),participants:[...room.participants.values()].map(publicPerson),messages:room.messages,sharedDataset:room.dataset||[],sharedDashboard:room.dashboard||null});
  socket.to(room.code).emit('participant-joined',publicPerson(person));
}
const PORT=process.env.PORT||4000;
server.listen(PORT,'0.0.0.0',()=>console.log(`Veya server running on http://localhost:${PORT}`));
