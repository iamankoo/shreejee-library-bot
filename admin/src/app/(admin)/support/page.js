'use client';

import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '@/store/useAuthStore';
import { MessageSquare, Send, User, Clock, CheckCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

export default function SupportPage() {
  const [socket, setSocket] = useState(null);
  const [activeSessions, setActiveSessions] = useState([]);
  const [waitingSessions, setWaitingSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [message, setMessage] = useState('');
  const admin = useAuthStore(state => state.admin);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const newSocket = io('http://localhost:5000', {
      auth: { token },
      withCredentials: true,
      reconnection: true,
    });

    newSocket.on('connect', () => {
      console.log('Connected to Support Socket');
      toast.success('Connected to Live Support');
      // In a real implementation, we'd fetch the initial state of sessions here via REST
    });

    newSocket.on('admin:new_request', (session) => {
      setWaitingSessions(prev => [...prev, session]);
      toast.info(`New support request from ${session.studentId?.name || 'Student'}`);
    });

    newSocket.on('support:message_received', (data) => {
      if (currentSession?._id === data.sessionId) {
        setCurrentSession(prev => ({
          ...prev,
          messages: [...prev.messages, data.message]
        }));
      }
    });

    newSocket.on('support:updated', (session) => {
      if (session.status === 'active') {
        setActiveSessions(prev => [...prev, session]);
        setWaitingSessions(prev => prev.filter(s => s._id !== session._id));
      } else if (session.status === 'closed') {
        setActiveSessions(prev => prev.filter(s => s._id !== session._id));
        setWaitingSessions(prev => prev.filter(s => s._id !== session._id));
        if (currentSession?._id === session._id) setCurrentSession(null);
      }
    });

    setSocket(newSocket);

    return () => newSocket.disconnect();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentSession?.messages]);

  const joinSession = (session) => {
    socket.emit('support:join', { sessionId: session._id });
    setCurrentSession(session);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !currentSession || !socket) return;

    const newMessage = { sender: 'admin', content: message, timestamp: new Date().toISOString() };
    
    // Optimistic UI
    setCurrentSession(prev => ({
      ...prev,
      messages: [...(prev.messages || []), newMessage]
    }));

    socket.emit('support:message', { sessionId: currentSession._id, text: message });
    setMessage('');
  };

  const endSession = () => {
    if (!currentSession || !socket) return;
    if (confirm('Are you sure you want to end this session?')) {
      socket.emit('support:end', { sessionId: currentSession._id });
      setCurrentSession(null);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6">
      {/* Sidebar - Sessions List */}
      <div className="w-full md:w-1/3 lg:w-1/4 flex flex-col gap-4">
        <Card className="flex-1 bg-slate-900 border-slate-800 p-4 flex flex-col min-h-0">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Waiting Queue</h2>
          <div className="space-y-2 overflow-y-auto">
            {waitingSessions.map(session => (
              <div key={session._id} className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-200">{session.studentId?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Waiting...
                    </p>
                  </div>
                  <button 
                    onClick={() => joinSession(session)}
                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded transition-colors"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
            {waitingSessions.length === 0 && (
              <p className="text-xs text-slate-500 italic text-center py-4">No waiting requests</p>
            )}
          </div>

          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mt-6 mb-3">Active Sessions</h2>
          <div className="space-y-2 overflow-y-auto">
            {activeSessions.map(session => (
              <div 
                key={session._id} 
                onClick={() => setCurrentSession(session)}
                className={`p-3 rounded-lg border cursor-pointer transition-colors ${currentSession?._id === session._id ? 'bg-blue-600/10 border-blue-500/30' : 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800'}`}
              >
                <p className="text-sm font-medium text-slate-200">{session.studentId?.name || 'Unknown'}</p>
                <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Active
                </p>
              </div>
            ))}
             {activeSessions.length === 0 && (
              <p className="text-xs text-slate-500 italic text-center py-4">No active sessions</p>
            )}
          </div>
        </Card>
      </div>

      {/* Main Chat Area */}
      <Card className="flex-1 bg-slate-900 border-slate-800 flex flex-col min-h-0">
        {currentSession ? (
          <>
            <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 shrink-0 bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <h3 className="font-medium text-slate-200">{currentSession.studentId?.name || 'Student'}</h3>
                  <p className="text-xs text-slate-500">{currentSession.studentId?.mobile}</p>
                </div>
              </div>
              <button onClick={endSession} className="text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg transition-colors">
                End Session
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {(currentSession.messages || []).map((msg, idx) => (
                <div key={idx} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${msg.sender === 'admin' ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-slate-800 text-slate-200 rounded-bl-sm border border-slate-700'}`}>
                    <p className="text-sm">{msg.content}</p>
                    <p className={`text-[10px] mt-1 text-right ${msg.sender === 'admin' ? 'text-blue-200' : 'text-slate-500'}`}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-950 shrink-0">
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-200"
                />
                <button type="submit" disabled={!message.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-2.5 rounded-lg transition-colors flex items-center justify-center">
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-4">
            <MessageSquare className="w-12 h-12 text-slate-700" />
            <p>Select a session to start chatting</p>
          </div>
        )}
      </Card>
    </div>
  );
}
