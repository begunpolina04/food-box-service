import { Link, NavLink, useOutletContext, useParams } from 'react-router-dom';
import { AccountStatus } from './CustomerAccount';
import Chat from './Chat';
import UnreadBadge from './UnreadBadge';

export default function AccountChat() {
  const { orderId } = useParams();
  const { subscriptions, token, unread } = useOutletContext();
  const selected = subscriptions.data.find(order => String(order.id) === orderId);

  return <section aria-labelledby="account-chat-title">
    <h2 className="account-heading" id="account-chat-title">Чат поддержки</h2>
    <AccountStatus resource={subscriptions} loading="Загружаем чаты…" failure="Не удалось загрузить чаты." />
    {subscriptions.status === 'ready' && (
      subscriptions.data.length ? <div className="account-chat-layout">
        <nav className="account-chat-list" aria-label="Чаты по подпискам">
          {subscriptions.data.map(order => <NavLink key={order.id} to={`/account/chat/${order.id}`}>
            <span>{order.plan?.title || 'Бокс'}<small>Подписка №{order.id}</small></span>
            <UnreadBadge count={unread[order.id]} />
          </NavLink>)}
        </nav>
        <div className="account-panel account-chat-panel">
          {selected ? <Chat key={selected.id} orderId={selected.id} token={token} viewerRole="user" /> :
            <p>{orderId ? 'Чат этой подписки недоступен. Выберите другой из списка.' : 'Выберите подписку, чтобы написать в поддержку.'}</p>}
        </div>
      </div> : <div className="account-panel">
        <p>Чат с поддержкой появится после оформления подписки.</p>
        <Link className="store-action" to="/">К каталогу</Link>
      </div>
    )}
  </section>;
}
