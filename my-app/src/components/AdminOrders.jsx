import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Chat from './Chat';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [activeChatOrder, setActiveChatOrder] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    // Запрашиваем ВСЕ заказы (доступно только админу)
    axios.get('http://localhost:3000/api/orders/all', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      console.log("Заказы, полученные с сервера:", res.data); // Для отладки
      setOrders(res.data);
    })
    .catch(err => {
      console.error("Ошибка загрузки заказов:", err);
    });
  }, [token]);

  return (
    <div className="plan-container">
      <div className="header-row">
        <h1 className="plan-title">Заказы клиентов (Чаты)</h1>
        <Link to="/" className="btn btn-add" style={{ textDecoration: 'none', padding: '10px 20px' }}>
          ← Вернуться к планам
        </Link>
      </div>
      
      {orders.length === 0 ? (
        <p className="empty-text">Заказов пока нет. Зайдите под клиентом и оформите заказ.</p>
      ) : (
        <ul className="plans-list">
          {orders.map(order => (
            <li key={order.id} className="plan-card" style={{ flexDirection: 'column', alignItems: 'stretch', borderLeft: '6px solid #ff7f50' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="plan-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                    <span className="plan-name" style={{ color: '#d2691e' }}>
                      Клиент: {order.user?.email || 'Неизвестный клиент'}
                    </span>
                  </div>
                  <span style={{ fontWeight: '600', color: '#4a3b32' }}>
                    Бокс: {order.plan?.title || 'Удаленный бокс'}
                  </span>
                  <span style={{ fontSize: '13px', color: '#a9a9a9', marginTop: '5px' }}>
                    Оформлен: {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                <button 
                  className="btn btn-add"
                  onClick={() => setActiveChatOrder(activeChatOrder === order.id ? null : order.id)}
                >
                  {activeChatOrder === order.id ? 'Закрыть чат' : '💬 Открыть чат'}
                </button>
              </div>
              
              {activeChatOrder === order.id && (
                <Chat orderId={order.id} token={token} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}