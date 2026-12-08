import { useState, useEffect, useRef } from 'react';
import { fetchPlans, createPlan, updatePlan, deletePlan } from '../api';
import PlanForm from './PlanForm';
import PlanCard from './PlanCard';
import AdminLayout from './AdminLayout';
import BoxPhoto from './BoxPhoto';
import { price } from '../boxPresentation';
import './PlanList.css';
import './CatalogDesk.css';

export default function PlanList() {
  const [visibilityPending, setVisibilityPending] = useState(null);
  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const panel = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [visibility, setVisibility] = useState('all');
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
      if (err.name === 'CanceledError' || err.name === 'AbortError') return; 
      const cachedData = localStorage.getItem('plans_cache');
      if (cachedData) {
        setPlans(JSON.parse(cachedData));
        setError('Сервер недоступен. Показаны данные из кэша.');
      } else {
        setError('Не удалось загрузить данные. Проверьте, запущен ли сервер.');
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadPlans(controller.signal);
    return () => controller.abort();
  }, []);

  const handleEdit = (plan) => { setEditingPlan(plan); setIsFormOpen(true); };

  const handleSave = async (formData) => {
    const { data } = editingPlan ? await updatePlan(editingPlan.id, formData) : await createPlan(formData);
    setPlans(current => editingPlan ? current.map(plan => plan.id === data.id ? data : plan) : [...current, data]);
    localStorage.removeItem('plans_cache');
    if (!editingPlan) {
      setSearchQuery('');
      setVisibility('all');
      setSelectedId(data.id);
    }
    setIsFormOpen(false);
    setEditingPlan(null);
  };

  const handleDelete = async (id) => {
    const deletedPlan = plans.find((p) => p.id === id);
    if (!window.confirm(`Удалить бокс «${deletedPlan.title}»?`)) return;
    setPlans(plans.filter((p) => p.id !== id));
    try {
      await deletePlan(id);
      localStorage.removeItem('plans_cache');
    } catch (err) {
      alert(err.response?.data?.error || 'Не удалось удалить бокс');
      setPlans((prev) => [...prev, deletedPlan]);
    }
  };

  const handleToggle = async (plan) => {
    const newStatus = !plan.isActive;
    if (!newStatus && !window.confirm('Скрыть бокс и приостановить доставку? Подписчики получат письмо.')) return;
    setVisibilityPending(plan.id);
    try {
      const { data } = await updatePlan(plan.id, { isActive: newStatus });
      setPlans(current => current.map(item => item.id === data.id ? data : item));
      localStorage.removeItem('plans_cache');
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка при изменении статуса.');
    } finally {
      setVisibilityPending(null);
    }
  };

  const processedPlans = [...plans]
    .filter((p) => {
      const matches = p.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matches && (visibility === 'all' || p.isActive === (visibility === 'published'));
    })
    .sort((a, b) => {
      if (sortBy === 'priceAsc') return a.pricePerWeek - b.pricePerWeek;
      if (sortBy === 'priceDesc') return b.pricePerWeek - a.pricePerWeek;
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return 0;
    });

  const visibleCount = plans.filter(plan => plan.isActive).length;
  const selected = processedPlans.find(plan => plan.id === selectedId) ?? processedPlans[0];

  function inspect(id) {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => {
        panel.current?.focus({ preventScroll: true });
        panel.current?.scrollIntoView({ block: 'start' });
      });
    }
  }

  return <AdminLayout title="Управление боксами" action={
    <button className="store-action" onClick={() => { setEditingPlan(null); setIsFormOpen(true); }}>Добавить бокс</button>
  }>
    {error && <div className="admin-notice" role="alert">
      <p>{error}</p><button className="admin-button" onClick={() => loadPlans()}>Повторить запрос</button>
    </div>}
    <div className="catalog-desk">
      <section className="catalog-index" aria-labelledby="catalog-index-title">
        <div className="catalog-index-tools">
          <h2 id="catalog-index-title">Каталог</h2>
          <div className="catalog-filters" role="group" aria-label="Видимость боксов">
            {[
              ['all', 'Все', plans.length],
              ['published', 'В каталоге', visibleCount],
              ['hidden', 'Скрыты', plans.length - visibleCount],
            ].map(([value, label, count]) => <button type="button" key={value} aria-pressed={visibility === value}
              onClick={() => setVisibility(value)}>{label} <small>{count}</small></button>)}
          </div>
          <div className="catalog-index-fields">
            <label>Поиск
              <input type="search" value={searchQuery} placeholder="Название бокса"
                onChange={event => setSearchQuery(event.target.value)} />
            </label>
            <label>Сортировка
              <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
                <option value="default">По умолчанию</option>
                <option value="priceAsc">Сначала дешевле</option>
                <option value="priceDesc">Сначала дороже</option>
                <option value="name">По алфавиту</option>
              </select>
            </label>
          </div>
        </div>
        {isLoading ? <p className="catalog-index-empty" role="status">Загружаем боксы…</p> :
          processedPlans.length === 0 ? <p className="catalog-index-empty">Боксов не найдено.</p> :
          <ul className="catalog-index-list">
            {processedPlans.map(plan => <li key={plan.id}>
              <button type="button" className="catalog-index-item" aria-pressed={plan.id === selected?.id}
                onClick={() => inspect(plan.id)}>
                <BoxPhoto plan={plan} className="catalog-index-thumb" />
                <span className="catalog-index-description">
                  <strong>{plan.title}</strong>
                  <small>{price.format(plan.pricePerWeek)} BYN{plan.isActive ? '' : ' · скрыт'}</small>
                </span>
              </button>
            </li>)}
          </ul>}
      </section>
      {!isLoading && (selected ?
        <PlanCard plan={selected} panelRef={panel} visibilityPending={visibilityPending !== null}
          onToggle={handleToggle} onEdit={handleEdit} onDelete={handleDelete} /> :
        <div className="catalog-desk-empty">Детали бокса появятся здесь.</div>)}
    </div>

    {isFormOpen && <PlanForm onSave={handleSave} editingPlan={editingPlan}
      onCancel={() => { setIsFormOpen(false); setEditingPlan(null); }} />}
  </AdminLayout>;
}
