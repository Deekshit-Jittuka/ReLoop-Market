import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardService } from '../../services/dashboardService.js';
import { formatDateTime } from '../../utils/formatters.js';
import Loader from '../ui/Loader.jsx';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState(null);
  const ref = useRef(null);
  const navigate = useNavigate();

  const refreshCount = useCallback(() => {
    dashboardService.unreadCount().then(setCount).catch(() => {});
  }, []);

  useEffect(() => {
    refreshCount();
    const timer = setInterval(refreshCount, 30000);
    return () => clearInterval(timer);
  }, [refreshCount]);

  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setItems(null);
      try {
        setItems(await dashboardService.notifications());
      } catch {
        setItems([]);
      }
    }
  };

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) {
      await dashboardService.markRead(n.id).catch(() => {});
      refreshCount();
    }
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    await dashboardService.markAllRead().catch(() => {});
    setItems((list) => (list || []).map((n) => ({ ...n, read: true })));
    setCount(0);
  };

  return (
    <div className="position-relative" ref={ref}>
      <button className="btn btn-outline-secondary position-relative" onClick={toggle} aria-label="Notifications">
        <i className="bi bi-bell" />
        {count > 0 && <span className="badge rounded-pill bg-danger bell-badge">{count > 9 ? '9+' : count}</span>}
      </button>
      {open && (
        <div className="notif-menu position-absolute end-0 mt-2 bg-white" style={{ zIndex: 1050 }}>
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <strong>Notifications</strong>
            <button className="btn btn-link btn-sm p-0" onClick={readAll}>Mark all read</button>
          </div>
          {items === null && <Loader small />}
          {items && items.length === 0 && <div className="p-4 text-center text-muted small">You have no notifications yet.</div>}
          {items && items.map((n) => (
            <button key={n.id} className={`notif-item w-100 text-start border-0 ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
              <div>{n.message}</div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>{formatDateTime(n.createdAt)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
