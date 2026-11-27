import React, { useState, useEffect } from "react";
import axios from "axios";

export default function PlanCard({ plan, onToggle, onEdit, onDelete, isAdmin }) {
  const [isOrdering, setIsOrdering] = useState(false);
  const [isAlreadyOrdered, setIsAlreadyOrdered] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!isAdmin && token) {
      axios.get('http://localhost:3000/api/orders/my', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        const hasOrder = res.data.some(order => order.planId === plan.id);
        setIsAlreadyOrdered(hasOrder);
      })
      .catch(err => console.error(err));
    }
  }, [plan.id, isAdmin, token]);

  const handleOrder = async () => {
    if (!token) return alert("Войдите в систему!");
    setIsOrdering(true);
    try {
      await axios.post('http://localhost:3000/api/orders', 
        { planId: plan.id }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsAlreadyOrdered(true);
      alert("Заказ успешно оформлен! Чат доступен в разделе 'Мои заказы'.");
    } catch (err) {
      alert("Ошибка при оформлении заказа");
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <li className={`plan-card ${!plan.isActive ? "inactive" : ""}`}>
      <div className="plan-info">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span className="plan-name">{plan.title}</span>
          <span className={`status-badge ${plan.isActive ? "status-active" : "status-inactive"}`}>
            {plan.isActive ? "Активен" : "Скрыт"}
          </span>
        </div>
        <span className="plan-price">
          {plan.pricePerWeek} BYN / нед. • на {plan.persons} чел.
        </span>
      </div>

      <div className="plan-actions">
        {!isAdmin && plan.isActive && token && (
          <button 
            onClick={handleOrder} 
            disabled={isOrdering || isAlreadyOrdered} 
            className="btn" 
            style={{ 
              padding: '8px 12px', 
              fontSize: '14px',
              backgroundColor: isAlreadyOrdered ? '#4CAF50' : '#ff7f50',
              color: '#fff',
              border: 'none',
              cursor: isAlreadyOrdered ? 'default' : 'pointer',
              transition: '0.3s'
            }}
          >
            {isOrdering ? "Ждите..." : isAlreadyOrdered ? "✓ Заказано" : "Заказать"}
          </button>
        )}

        {isAdmin && (
          <>
            <button onClick={() => onToggle(plan)} className="btn btn-icon">
              {plan.isActive ? "Скрыть" : "Включить"}
            </button>
            <button onClick={() => onEdit(plan)} className="btn btn-icon">
              Изменить
            </button>
            <button onClick={() => onDelete(plan.id)} className="btn btn-icon btn-danger">
              Удалить
            </button>
          </>
        )}
      </div>
    </li>
  );
}