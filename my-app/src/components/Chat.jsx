import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

export default function Chat({ orderId, token }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    socketRef.current = io('http://localhost:3000', { auth: { token } });
    const socket = socketRef.current;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join chat', { orderId });
    });

    socket.on('connect_error', (err) => {
      console.error('Ошибка подключения:', err.message);
      setIsConnected(false);
    });

    socket.on('chat history', (history) => {
      setMessages(history);
    });

    socket.on('chat message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('system message', (sysMsg) => {
      setMessages((prev) => [...prev, { isSystem: true, text: sysMsg.text }]);
    });

    return () => socket.disconnect();
  }, [orderId, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (text.trim() && socketRef.current) {
      socketRef.current.emit('chat message', { orderId, text });
      setText('');
    }
  };

  return (
    <div style={{ marginTop: '15px', border: '1px solid #ffe4d6', borderRadius: '10px', overflow: 'hidden' }}>
      <div style={{ backgroundColor: '#fff5ee', padding: '10px', fontWeight: 'bold', color: '#d2691e' }}>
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
            <div key={index} style={{ marginBottom: '10px', textAlign: msg.role === 'admin' ? 'left' : 'right' }}>
              <small style={{ color: '#8b4513', display: 'block', marginBottom: '2px' }}>
                {msg.userName} ({msg.role === 'admin' ? 'Поддержка' : 'Вы'})
              </small>
              <div style={{ 
                background: msg.role === 'admin' ? '#f1f0f0' : '#ffe4d6', 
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

      <form onSubmit={sendMessage} style={{ display: 'flex', gap: '5px', padding: '10px', backgroundColor: '#fff5ee' }}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Написать сообщение..."
          className="plan-input"
          style={{ flex: 1, padding: '8px' }}
        />
        <button type="submit" className="btn btn-add" style={{ padding: '8px 16px' }}>Отправить</button>
      </form>
    </div>
  );
}