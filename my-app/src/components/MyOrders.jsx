import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Chat from './Chat';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [activeChatOrder, setActiveChatOrder] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    axios.get('http://localhost:3000/api/orders/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setOrders(res.data))
    .catch(err => console.error(err));
  }, [token]);

  const handleCancelOrder = async (id) => {
    if (!window.confirm("Вы уверены, что хотите отменить эту подписку?")) return;
    
    try {
      await axios.delete(`http://localhost:3000/api/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(orders.filter(order => order.id !== id));
      alert("Подписка успешно отменена!");
    } catch (err) {
      alert("Ошибка при отмене заказа");
    }
  };

  return (
    <div className="plan-container">
      <div className="header-row">
        <h1 className="plan-title">Мои подписки</h1>
        <Link to="/" className="btn btn-add" style={{ textDecoration: 'none', padding: '10px 20px' }}>
          ← Вернуться к планам
        </Link>
      </div>
      
      {orders.length === 0 ? (
        <p className="empty-text">У вас пока нет оформленных подписок.</p>
      ) : (
        <ul className="plans-list">
          {orders.map(order => (
            <li key={order.id} className="plan-card" style={{ flexDirection: 'column', alignItems: 'stretch', borderLeft: '6px solid #4CAF50' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="plan-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="plan-name">{order.plan?.title || 'Бокс'}</span>
                    <span className="status-badge" style={{ backgroundColor: '#E8F5E9', color: '#2E7D32' }}>
                      ОПЛАЧЕНО
                    </span>
                  </div>
                  <span className="plan-price" style={{ marginTop: '5px' }}>
                    {order.plan?.pricePerWeek} BYN / нед. • на {order.plan?.persons} чел.
                  </span>
                  <span style={{ fontSize: '13px', color: '#a9a9a9', marginTop: '5px' }}>
                    Оформлено: {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                {/* Блок с кнопками */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button 
                    className="btn btn-icon btn-danger"
                    onClick={() => handleCancelOrder(order.id)}
                  >
                    Отменить
                  </button>
                  
                  <button 
                    className="btn btn-add"
                    onClick={() => setActiveChatOrder(activeChatOrder === order.id ? null : order.id)}
                  >
                    {activeChatOrder === order.id ? 'Закрыть чат' : '💬 Поддержка'}
                  </button>
                </div>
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