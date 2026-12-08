import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { fetchMyOrders, fetchProfile, saveProfile } from '../api';
import { useAuth } from '../context/AuthContext';
import useChatUnread from '../hooks/useChatUnread';
import UnreadBadge from './UnreadBadge';
import DeliveryAddressFields from './DeliveryAddressFields';
import './CustomerAccount.css';

function useAccountResource(load, initialData) {
  const [result, setResult] = useState({ data: initialData, status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal })
      .then(({ data }) => setResult({ data, status: 'ready' }))
      .catch(() => {
        if (!controller.signal.aborted) setResult(current => ({ ...current, status: 'error' }));
      });
    return () => controller.abort();
  }, [load, attempt]);

  return {
    ...result,
    retry() {
      setResult(current => ({ ...current, status: 'loading' }));
      setAttempt(current => current + 1);
    },
    setData(update) {
      setResult(current => ({ ...current, data: typeof update === 'function' ? update(current.data) : update }));
    },
  };
}

export function AccountStatus({ resource, loading, failure }) {
  if (resource.status === 'loading') return <p role="status">{loading}</p>;
  if (resource.status === 'error') return <div className="account-notice">
    <p role="alert">{failure}</p>
    <button className="account-button" onClick={resource.retry}>Повторить</button>
  </div>;
  return null;
}

function AccountLayout({ user, logout }) {
  const profile = useAccountResource(fetchProfile, null);
  const subscriptions = useAccountResource(fetchMyOrders, []);
  const token = localStorage.getItem('token');
  const unread = useChatUnread(token);
  const unreadTotal = subscriptions.data.reduce((total, order) => total + (unread[order.id] ?? 0), 0);
  const displayName = profile.data?.displayName || user.name;
  const initial = Array.from(displayName)[0]?.toLocaleUpperCase('ru') || 'F';

  return <div className="store account">
    <header className="store-width store-header">
      <Link to="/" className="store-wordmark" aria-label="FoodBox, к каталогу">food<span>box</span><i>.</i></Link>
      <nav aria-label="Основная навигация">
        <Link to="/">К каталогу</Link><button type="button" onClick={logout}>Выйти</button>
      </nav>
    </header>
    <main className="store-width account-main">
      <section className="account-banner" aria-labelledby="account-title">
        <div className="account-avatar" aria-hidden="true">{initial}</div>
        <div>
          <h1 id="account-title">Личный кабинет</h1>
          <p>{displayName} <span>·</span> {user.email}</p>
        </div>
      </section>
      <nav className="account-tabs" aria-label="Разделы личного кабинета">
        <NavLink to="/account" end>Профиль</NavLink>
        <NavLink to="/account/subscriptions">Подписки</NavLink>
        <NavLink to="/account/chat">Чат поддержки <UnreadBadge count={unreadTotal} /></NavLink>
      </nav>
      <Outlet context={{ user, profile, subscriptions, unread, token }} />
    </main>
  </div>;
}

export default function CustomerAccount() {
  const { user, logout } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ returnTo: location.pathname }} replace />;
  if (user.role === 'admin') return <Navigate to="/" replace />;
  return <AccountLayout user={user} logout={logout} />;
}

export function AccountOverview() {
  const { profile, subscriptions } = useOutletContext();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [editedAddress, setEditedAddress] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const { data } = profile;
  const delivery = editedAddress ?? {
    address: data?.defaultDeliveryAddress,
    point: data?.defaultDeliveryPoint,
    unit: data?.defaultDeliveryUnit,
  };
  const active = subscriptions.data.filter(order => !order.paused && !order.deliverySuspended).length;
  const suspended = subscriptions.data.filter(order => order.deliverySuspended).length;

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setFeedback(null);
    try {
      const { data: updated } = await saveProfile({
        displayName: fields.get('displayName'),
        defaultDeliveryAddress: delivery.address ?? '',
        defaultDeliveryUnit: delivery.unit,
        defaultDeliveryPoint: delivery.point,
      });
      profile.setData(updated);
      setEditedAddress(null);
      setFeedback({ text: 'Профиль сохранён.' });
    } catch (error) {
      setFeedback({ error: true, text: error.response?.data?.error || 'Не удалось сохранить профиль.' });
    } finally {
      setPending(false);
    }
  }

  return <div className="account-overview">
    <section className="account-panel" aria-labelledby="account-data">
      <h2 id="account-data">Личные данные</h2>
      <AccountStatus resource={profile} loading="Загружаем профиль…" failure="Не удалось загрузить профиль." />
      {data && <>
        <dl className="account-facts">
          <div><dt>Почта аккаунта</dt><dd>{data.email}</dd></div>
          <div><dt>В FoodBox с</dt><dd>{new Date(data.createdAt).toLocaleDateString('ru-BY', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
        </dl>
        <form className="account-form" onSubmit={submit}
          key={JSON.stringify([data.displayName, data.defaultDeliveryAddress])}>
          <label>Имя
            <input name="displayName" autoComplete="name" defaultValue={data.displayName ?? ''} maxLength={80}
              placeholder="Как к вам обращаться" readOnly={pending} />
          </label>
          <DeliveryAddressFields key={JSON.stringify([data.defaultDeliveryAddress, data.defaultDeliveryPoint])}
            idPrefix="profile" addressLabel="Адрес по умолчанию" addressRequired={false}
            value={delivery} onChange={setEditedAddress} onBusyChange={setMapOpen} disabled={pending} />
          <p className="account-help">Адрес подставляется при оформлении нового бокса. Доставку по действующей подписке можно изменить в разделе «Подписки».</p>
          <button type="submit" className="store-action" disabled={pending || mapOpen}>{pending ? 'Сохраняем…' : 'Сохранить профиль'}</button>
        </form>
        {feedback && <p className={feedback.error ? 'store-error' : 'account-feedback'}
          role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      </>}
    </section>
    <section className="account-panel account-summary" aria-labelledby="account-summary-title">
      <h2 id="account-summary-title">Ваши подписки</h2>
      <AccountStatus resource={subscriptions} loading="Загружаем сводку…" failure="Не удалось загрузить сводку." />
      {subscriptions.status === 'ready' && <dl className="account-totals">
        <div><dt>Активны</dt><dd>{active}</dd></div>
        <div><dt>На паузе</dt><dd>{subscriptions.data.length - active - suspended}</dd></div>
        {!!suspended && <div><dt>Доставка приостановлена</dt><dd>{suspended}</dd></div>}
      </dl>}
      <Link className="account-button" to="/account/subscriptions">Открыть подписки</Link>
    </section>
  </div>;
}
