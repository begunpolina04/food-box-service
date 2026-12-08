import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { fetchPlan, fetchMyOrders } from '../api';
import { useAuth } from '../context/AuthContext';
import { configuredPrice, price, russianCount } from '../boxPresentation';
import Checkout from './Checkout';
import BoxPhoto from './BoxPhoto';

function BoxConfiguration({ plan, subscription, user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const draft = location.state?.configuration;
  const menu = plan.menu;
  const preview = user?.role === 'admin';
  const baseDishIds = menu.slice(0, plan.mealsPerWeek).map(dish => dish.id);
  const [portions, setPortions] = useState(draft?.portions ?? plan.persons);
  const [dishIds, setDishIds] = useState(() => draft?.dishIds?.filter(id => menu.some(dish => dish.id === id)) ?? baseDishIds);
  const [open, setOpen] = useState(Boolean(user && draft?.checkout));
  const [completed, setCompleted] = useState(false);
  const dinnerCount = menu.length ? dishIds.length : plan.mealsPerWeek;
  const weeklyPrice = configuredPrice(plan, portions, dinnerCount);
  const meals = russianCount(dinnerCount, ['приём пищи', 'приёма пищи', 'приёмов пищи']);

  function configureCheckout() {
    if (!user) {
      navigate('/login', { state: {
        returnTo: location.pathname,
        configuration: { portions, dishIds, checkout: true },
      } });
      return;
    }
    setOpen(true);
  }

  return <>
    <section className="box-detail-hero">
      <BoxPhoto plan={plan} className="box-detail-photo store-box-photo" />
      <div className="box-detail-copy">
        <p className="store-kicker">Бокс на неделю</p>
        <h1>{plan.title}</h1>
        <p>{plan.description}</p>
      </div>
    </section>
    <div className="box-detail-layout">
      <section aria-labelledby="box-menu-title">
        <h2 id="box-menu-title">Меню и состав</h2>
        {!!menu.length && <p className="dish-allergens">КБЖУ указано ориентировочно на одну порцию.</p>}
        {menu.length === 0 && <p>Меню этого бокса пока не опубликовано.</p>}
        <div className="dish-list">
          {menu.map(dish => <article className="dish" key={dish.id}>
            <h3>{dish.name}</h3>
            <p>{dish.ingredients}</p>
            <p className="dish-allergens">{dish.allergens ? `Аллергены: ${dish.allergens}` : 'Информация об алергенах не указана'}</p>
            {dish.nutrition && <dl className="dish-nutrition">
              <div><dt>Калории</dt><dd>{dish.nutrition.kcal} ккал</dd></div>
              <div><dt>Белки</dt><dd>{dish.nutrition.protein} г</dd></div>
              <div><dt>Жиры</dt><dd>{dish.nutrition.fat} г</dd></div>
              <div><dt>Углеводы</dt><dd>{dish.nutrition.carbs} г</dd></div>
            </dl>}
            {!preview && <label>
              <input type="checkbox" checked={dishIds.includes(dish.id)} onChange={event => {
                const checked = event.target.checked;
                setDishIds(current => checked ? [...current, dish.id] : current.filter(id => id !== dish.id));
              }} /> Добавить как приём пищи
            </label>}
          </article>)}
        </div>
        {!preview && !!menu.length && <a className="box-menu-jump" href="#box-configuration">К составу бокса и цене</a>}
      </section>
      <aside className="box-config" id="box-configuration">
        {preview ? <>
          <h2>Предпросмотр</h2>
          <p>Базовый бокс на {plan.persons} чел. · {plan.mealsPerWeek} {russianCount(plan.mealsPerWeek, ['приём пищи', 'приёма пищи', 'приёмов пищи'])} в неделю</p>
          <p className="box-config-price"><strong>{price.format(plan.pricePerWeek)} BYN</strong> в неделю</p>
        </> : <>
          <h2>Ваш бокс</h2>
          <label>На сколько человек
            <select value={portions} onChange={event => setPortions(Number(event.target.value))}>
              {[...new Set([1, 2, 3, 4, 5, 6, plan.persons])].map(value => <option key={value} value={value}>{value} чел.</option>)}
            </select>
          </label>
          <p className="box-config-facts"><strong>{dinnerCount} {meals} на {portions} чел.</strong></p>
          <p className="dish-allergens">Каждое выбранное блюдо — один приём пищи.</p>
          <p className="box-config-price" aria-live="polite"><strong>{price.format(weeklyPrice)} BYN</strong> в неделю</p>
          {subscription || completed
            ? <Link className="store-action" to="/account/subscriptions">Открыть мою подписку</Link>
            : <button className="store-action" disabled={dinnerCount === 0}
              onClick={configureCheckout}>Перейти к оформлению</button>}
          {!!menu.length && <a className="box-menu-jump" href="#box-menu-title">Изменить выбор блюд</a>}
        </>}
      </aside>
    </div>
    {!preview && open && !subscription && <Checkout plan={plan} portions={portions} dishIds={dishIds}
      weeklyPrice={weeklyPrice} onClose={() => {
        setOpen(false);
        if (draft) navigate(location.pathname, { replace: true });
      }} onComplete={() => setCompleted(true)} />}
  </>;
}

export default function BoxDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [box, setBox] = useState({ id: null, plan: null, error: '' });
  const [orderData, setOrderData] = useState({ user: null, orders: [] });
  useEffect(() => {
    const controller = new AbortController();
    fetchPlan(id, { signal: controller.signal }).then(({ data }) => {
      const visible = data.isActive || user?.role === 'admin';
      setBox({ id, plan: visible ? data : null, error: visible ? '' : 'Бокс сейчас недоступен.' });
    }).catch(error => {
      if (!controller.signal.aborted) setBox({
        id, plan: null, error: error.response?.status === 404 ? 'Бокс не найден.' : 'Не удалось загрузить бокс.',
      });
    });
    return () => controller.abort();
  }, [id, user?.role]);

  useEffect(() => {
    if (!user || user.role === 'admin') return;
    const controller = new AbortController();
    fetchMyOrders({ signal: controller.signal }).then(({ data }) => setOrderData({ user, orders: data })).catch(() => {});
    return () => controller.abort();
  }, [user]);

  return <div className="store">
    <header className="store-width store-header">
      <Link className="store-wordmark" to="/">food<span>box</span><i>.</i></Link>
      <nav aria-label="Основная навигация"><Link to="/">К каталогу</Link>{user?.role === 'user' && <Link to="/account">Личный кабинет</Link>}</nav>
    </header>
    <main className="store-width">
      {box.id !== id ? <p role="status">Загружаем меню…</p> : box.error ? <p role="alert">{box.error}</p> :
        <BoxConfiguration key={id} plan={box.plan} user={user}
          subscription={orderData.user === user && orderData.orders.some(order => order.planId === box.plan.id)} />}
    </main>
  </div>;
}
