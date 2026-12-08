import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMyOrders, fetchPlans } from '../api';
import { useAuth } from '../context/AuthContext';
import { price, russianCount } from '../boxPresentation';
import BoxPhoto from './BoxPhoto';
import './Storefront.css';

export default function Storefront() {
  const { user, logout } = useAuth();
  const [catalog, setCatalog] = useState({ plans: [], state: 'loading' });
  const [retry, setRetry] = useState(0);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('default');

  useEffect(() => {
    const controller = new AbortController();
    fetchPlans({ signal: controller.signal })
      .then(({ data }) => setCatalog({ plans: data.filter(plan => plan.isActive), state: 'ready' }))
      .catch(() => {
        if (!controller.signal.aborted) setCatalog({ plans: [], state: 'error' });
      });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetchMyOrders({ signal: controller.signal })
      .then(({ data }) => setOrders(data))
      .catch(() => {});
    return () => controller.abort();
  }, [user]);

  const visible = catalog.plans.filter(plan => filter === 'all' || (filter === 'solo' ? plan.persons === 1 : plan.persons > 1));
  if (sort === 'asc') visible.sort((a, b) => a.pricePerWeek - b.pricePerWeek);
  if (sort === 'desc') visible.sort((a, b) => b.pricePerWeek - a.pricePerWeek);

  return (
    <div className="store">
      <header className="store-header store-width">
        <Link className="store-wordmark" to="/">food<span>box</span><i>.</i></Link>
        <nav aria-label="Основная навигация">
          <a href="#boxes">Боксы</a>
          {user ? <>
            <Link to="/account">Личный кабинет</Link>
            <button type="button" onClick={() => { logout(); setOrders([]); }}>Выйти</button>
          </> : <Link to="/login">Войти</Link>}
        </nav>
      </header>

      <main className="store-width">
        <section className="store-hero">
          <div className="store-hero-copy">
            <p className="store-kicker">Продуктовые наборы на неделю</p>
            <h1>Ужин<br />по плану<span>.</span></h1>
            <p>Ингредиенты и рецепты в одном боксе. Выберите набор и день, когда вам удобно его получать.</p>
            <a className="store-action" href="#boxes">Выбрать бокс</a>
          </div>
          <div className="store-hero-photo" aria-hidden="true" />
        </section>

        <section id="boxes" className="store-catalog" aria-labelledby="store-title">
          <div className="store-section-head">
            <h2 id="store-title">Боксы на неделю</h2>
            <label className="store-sort">Сортировка
              <select value={sort} onChange={event => setSort(event.target.value)}>
                <option value="default">По умолчанию</option>
                <option value="asc">Сначала дешевле</option>
                <option value="desc">Сначала дороже</option>
              </select>
            </label>
          </div>
          <div className="store-filters" aria-label="Количество человек">
            {[['all', 'Все боксы'], ['solo', 'На одного'], ['group', 'На двоих и больше']].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
          {catalog.state === 'loading' && <p role="status">Загружаем каталог…</p>}
          {catalog.state === 'error' && <div role="alert">
            <p>Не удалось загрузить каталог.</p>
            <button className="store-action" onClick={() => {
              setCatalog({ plans: [], state: 'loading' }); setRetry(current => current + 1);
            }}>Повторить</button>
          </div>}
          {catalog.state === 'ready' && !visible.length && <p>Здесь пока нет боксов.</p>}
          {!!visible.length && <div className="store-grid">
            {visible.map(plan => {
              const subscribed = orders.some(order => order.planId === plan.id);
              return <article className="store-box" key={plan.id}>
                <BoxPhoto plan={plan} className="store-box-photo" />
                <div className="store-box-copy">
                  <p className="store-box-facts">На {plan.persons} чел. <span>·</span> {plan.mealsPerWeek} {russianCount(plan.mealsPerWeek, ['приём пищи', 'приёма пищи', 'приёмов пищи'])} в базовом боксе</p>
                  <h3><Link to={`/boxes/${plan.id}`}>{plan.title}</Link></h3>
                  <p className="store-box-description">{plan.description}</p>
                  <div className="store-box-bottom">
                    <div className="store-box-price"><strong>{price.format(plan.pricePerWeek)} BYN</strong><small>в неделю</small></div>
                    {subscribed
                      ? <Link className="store-action store-outline" to="/account/subscriptions">В подписках</Link>
                      : <Link className="store-action" to={`/boxes/${plan.id}`}>Меню и выбор</Link>}
                  </div>
                </div>
              </article>;
            })}
          </div>}
        </section>
      </main>
      <footer className="store-footer store-width"><Link className="store-wordmark" to="/">food<span>box</span><i>.</i></Link><nav className="store-footer-links" aria-label="Социальные ссылки">
        <a href="https://github.com/begunpolina04/food-box-service" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="https://www.instagram.com/kricpic/" target="_blank" rel="noopener noreferrer">Instagram</a>
      </nav></footer>
    </div>
  );
}
