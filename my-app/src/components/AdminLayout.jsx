import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Admin.css';

export default function AdminLayout({ title, children, action }) {
  const { user, logout } = useAuth();
  return <div className="store admin">
    <header className="admin-header">
      <div className="store-width admin-header-inner">
        <Link className="store-wordmark" to="/" aria-label="FoodBox, управление боксами">food<span>box</span><i>.</i></Link>
        <span className="admin-area-label">Управление</span>
        <nav aria-label="Разделы управления">
          <NavLink to="/" end>Боксы</NavLink>
          <NavLink to="/admin-orders">Подписки клиентов</NavLink>
        </nav>
        <div className="admin-account"><span>{user.name}</span><button onClick={logout}>Выйти</button></div>
      </div>
    </header>
    <main className="store-width admin-main">
      <div className="admin-title-row"><h1>{title}</h1>{action}</div>
      {children}
    </main>
  </div>;
}
