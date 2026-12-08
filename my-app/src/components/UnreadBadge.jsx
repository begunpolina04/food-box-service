export default function UnreadBadge({ count }) {
  if (!count) return null;
  return <span className="chat-unread-badge" aria-label={`Непрочитанных сообщений: ${count}`}>
    {count > 99 ? '99+' : count}
  </span>;
}
