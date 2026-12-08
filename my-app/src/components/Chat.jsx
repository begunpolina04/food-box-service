import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

export default function Chat({ orderId, token, viewerRole }) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [text, setText] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const readThrough = useRef(null);

  useEffect(() => {
    socketRef.current = io(import.meta.env.VITE_API_URL || window.location.origin, { auth: { token } });
    const socket = socketRef.current;

    socket.on('connect', () => {
      setError('');
      readThrough.current = null;
      socket.timeout(8000).emit('join chat', { orderId }, (timeout, result) => {
        if (timeout || result?.error) {
          setError(result?.error || 'Чат не ответил');
          return;
        }
        setIsConnected(true);
      });
    });

    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => {
      setError('Не удалось подключиться к чату');
      setIsConnected(false);
    });

    socket.on('chat history', (history) => {
      setMessages(current => {
        // A live message can arrive while the history request is in flight.
        const recent = new Map([...history, ...current.filter(message => message._id)]
          .map(message => [message._id, message]));
        return [...recent.values()].sort((a, b) => a._id.localeCompare(b._id));
      });
    });

    socket.on('chat message', (msg) => {
      setMessages(current => current.some(message => message._id === msg._id) ? current : [...current, msg]);
    });

    socket.on('system message', (sysMsg) => {
      setMessages((prev) => [...prev, { isSystem: true, text: sysMsg.text }]);
    });

    return () => socket.disconnect();
  }, [orderId, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const incoming = messages.filter(message => message._id && message.role !== viewerRole).at(-1);
    function markRead() {
      const socket = socketRef.current;
      if (!socket?.connected || !isConnected || !incoming || readThrough.current === incoming._id ||
          document.visibilityState !== 'visible') return;
      readThrough.current = incoming._id;
      socket.timeout(8000).emit('chat read', { orderId, throughId: incoming._id }, (timeout, result) => {
        if ((timeout || result?.error) && readThrough.current === incoming._id) readThrough.current = null;
      });
    }

    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [isConnected, messages, orderId, viewerRole]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !isConnected || isSending) return;
    setIsSending(true);
    setError('');
    socketRef.current.timeout(8000).emit('chat message', { orderId, text }, (timeout, result) => {
      setIsSending(false);
      if (timeout || result?.error) {
        setError(result?.error || 'Сервер не подтвердил отправку сообщения');
        return;
      }
      setText('');
    });
  };

  return (
    <div style={{ marginTop: '15px', border: '1px solid var(--chat-line, #ffe4d6)', borderRadius: 'var(--chat-radius, 10px)', overflow: 'hidden' }}>
      <div style={{ backgroundColor: 'var(--chat-panel, #fff5ee)', padding: '10px', fontWeight: 'bold', color: 'var(--chat-title, #d2691e)' }}>
        Чат по заказу #{orderId} {isConnected ? '🟢' : '🔴'}
      </div>
      
      <div style={{ height: '250px', overflowY: 'auto', padding: '10px', backgroundColor: '#fff' }}>
        {messages.length === 0 && <p style={{ color: '#aaa', textAlign: 'center' }}>Нет сообщений</p>}
        
        {messages.map((msg, index) => {
          if (msg.isSystem) {
            return (
              <div key={index} style={{ textAlign: 'center', margin: '10px 0' }}>
                <span style={{ 
                  fontSize: '12px', 
                  color: '#888', 
                  backgroundColor: '#f5f5f5', 
                  padding: '4px 12px', 
                  borderRadius: '10px' 
                }}>
                  {msg.text}
                </span>
              </div>
            );
          }

          return (
            <div key={msg._id} style={{ marginBottom: '10px', textAlign: msg.role === viewerRole ? 'right' : 'left' }}>
              <small style={{ color: 'var(--chat-title, #8b4513)', display: 'block', marginBottom: '2px' }}>
                {msg.userName} ({msg.role === viewerRole ? 'Вы' : msg.role === 'admin' ? 'Поддержка' : 'Клиент'})
              </small>
              <div style={{ 
                background: msg.role === 'admin' ? '#f1f0f0' : 'var(--chat-customer, #ffe4d6)', 
                padding: '8px 12px', 
                borderRadius: '12px', 
                display: 'inline-block',
                color: '#4a3b32',
                textAlign: 'left'
              }}>
                {msg.text}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {error && <p role="alert">{error}</p>}
      <form className="chat-compose" onSubmit={sendMessage} style={{ display: 'flex', gap: '5px', padding: '10px', backgroundColor: 'var(--chat-panel, #fff5ee)' }}>
        <input
          type="text"
          maxLength={2000}
          disabled={isSending}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Написать сообщение..."
          className="plan-input"
          style={{ flex: 1, padding: '8px' }}
        />
        <button disabled={!isConnected || isSending || !text.trim()} type="submit" className="btn btn-add" style={{ padding: '8px 16px' }}>Отправить</button>
      </form>
    </div>
  );
}