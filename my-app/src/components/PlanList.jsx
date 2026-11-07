import { useState, useEffect } from 'react';
import { fetchPlans, createPlan, updatePlan, deletePlan } from '../api';
import PlanForm from './PlanForm';
import PlanCard from './PlanCard';
import { useAuth } from '../context/AuthContext';
import './PlanList.css';

export default function PlanList() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [sortBy, setSortBy] = useState('default'); 
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
 
  const loadPlans = async (signal) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchPlans({ signal });
      setPlans(response.data);
      localStorage.setItem('plans_cache', JSON.stringify(response.data));
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') {
        return; 
      }
      const cachedData = localStorage.getItem('plans_cache');
      if (cachedData) {
        setPlans(JSON.parse(cachedData));
        setError('Сервер недоступен. Показаны данные из кэша.');
      } else {
        setError('Не удалось загрузить данные. Проверьте, запущен ли сервер.');
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadPlans(controller.signal);
    return () => {
      controller.abort();
    };
  }, []);

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setIsFormOpen(true);
  };

  const handleSave = async (formData) => {
    setIsFormOpen(false);

    if (editingPlan) {
      const oldPlan = plans.find((p) => p.id === editingPlan.id);
      setPlans(plans.map((p) => p.id === editingPlan.id ? { ...p, ...formData } : p));
      try {
        await updatePlan(editingPlan.id, formData);
        localStorage.removeItem('plans_cache');
      } catch (err) {
        alert('Ошибка при сохранении. Изменения отменены.');
        setPlans((prev) => prev.map((p) => p.id === editingPlan.id ? oldPlan : p));
      }
      setEditingPlan(null);
    } else {
      const tempId = Date.now(); 
      const newPlan = { id: tempId, ...formData }; 
      setPlans([...plans, newPlan]);
      try {
        const response = await createPlan(formData);
        setPlans((prev) => prev.map((p) => p.id === tempId ? response.data : p));
        localStorage.removeItem('plans_cache');
      } catch (err) {
        alert('Ошибка при создании плана.');
        setPlans((prev) => prev.filter((p) => p.id !== tempId));
      }
    }
  };

  const handleDelete = async (id) => {
    const deletedPlan = plans.find((p) => p.id === id);
    setPlans(plans.filter((p) => p.id !== id));
    try {
      await deletePlan(id);
      localStorage.removeItem('plans_cache');
    } catch (err) {
      alert('Ошибка при удалении. План возвращен в список.');
      setPlans((prev) => [...prev, deletedPlan]);
    }
  };

  const handleToggle = async (plan) => {
    const newStatus = !plan.isActive;
    setPlans(plans.map((p) => p.id === plan.id ? { ...p, isActive: newStatus } : p));
    try {
      await updatePlan(plan.id, {
        title: plan.title,
        description: plan.description || "Описание",
        pricePerWeek: plan.pricePerWeek,
        mealsPerWeek: plan.mealsPerWeek || 5,
        persons: plan.persons,
        isActive: newStatus
      });
      localStorage.removeItem('plans_cache');
    } catch (err) {
      alert('Ошибка при изменении статуса.');
      setPlans((prev) => prev.map((p) => p.id === plan.id ? { ...p, isActive: plan.isActive } : p));
    }
  };

  const processedPlans = [...plans]
    .filter((p) => {
      if (!isAdmin && !p.isActive) return false;
      return p.title.toLowerCase().includes(searchQuery.toLowerCase());
    })
    .sort((a, b) => {
      if (sortBy === 'priceAsc') return a.pricePerWeek - b.pricePerWeek;
      if (sortBy === 'priceDesc') return b.pricePerWeek - a.pricePerWeek;
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return 0;
    });

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Загрузка планов с сервера...</p>
      </div>
    );
  }

  return (
    <div className="plan-container">
      
      {error && (
        <div style={{ backgroundColor: '#FFF0F0', color: '#CD5C5C', padding: '15px', borderRadius: '10px', marginBottom: '20px', textAlign: 'center', boxShadow: '0 4px 15px rgba(210, 105, 30, 0.1)' }}>
          <p style={{ margin: '0 0 10px 0', fontWeight: '600' }}>{error}</p>
          <button className="btn btn-add" onClick={() => loadPlans()} style={{ padding: '8px 16px' }}>Повторить запрос</button>
        </div>
      )}

      <div className="header-row">
        <h1 className="plan-title">Планы подписки</h1>
        <div className="user-info">
          <span>Вы вошли как: <strong>{user.name}</strong> ({user.role})</span>
          <button onClick={logout} className="btn btn-cancel" style={{ padding: '6px 12px', marginLeft: '10px' }}>Выйти</button>
        </div>
      </div>
      
      {isAdmin && (
        <button 
          className="btn btn-add" 
          onClick={() => { setEditingPlan(null); setIsFormOpen(true); }}
          style={{ width: '100%', marginBottom: '20px', padding: '15px', fontSize: '16px' }}
        >
          + Добавить новый план
        </button>
      )}

      <div className="toolbar">
        <div className="sort-group">
          <input 
            type="text" 
            placeholder="Поиск по названию..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="plan-input"
            style={{ flex: '1', minWidth: '200px', padding: '8px 12px' }}
          />
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)} 
            className="plan-input"
            style={{ flex: '0 0 180px', padding: '8px 12px', cursor: 'pointer' }}
          >
            <option value="default">По умолчанию</option>
            <option value="priceAsc">Сначала дешевле</option>
            <option value="priceDesc">Сначала дороже</option>
            <option value="name">По алфавиту</option>
          </select>
        </div>
        <div className="stats-inline">
          {isAdmin ? (
            <>Всего: <strong>{plans.length}</strong> | Активных: <strong>{plans.filter(p => p.isActive).length}</strong></>
          ) : (
            <>Доступно планов: <strong>{processedPlans.length}</strong></>
          )}
        </div>
      </div>

      {processedPlans.length === 0 ? (
        <p className="empty-text">Планов не найдено.</p>
      ) : (
        <ul className="plans-list">
          {processedPlans.map((plan) => (
            <PlanCard 
              key={plan.id} 
              plan={plan} 
              onToggle={handleToggle} 
              onEdit={handleEdit} 
              onDelete={handleDelete} 
              isAdmin={isAdmin}
            />
          ))}
        </ul>
      )}

      {isFormOpen && isAdmin && (
        <PlanForm 
          onSave={handleSave} 
          editingPlan={editingPlan} 
          onCancel={() => { setIsFormOpen(false); setEditingPlan(null); }} 
        />
      )}
    </div>
  );
}