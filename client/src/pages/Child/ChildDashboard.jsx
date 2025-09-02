import React, { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import './styles.scss'
import '../../styles/app.scss'

export default function ChildDashboard() {
  const { API, token, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [me, setMe] = useState(null);

  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };

  const load = async () => {
    const t = await fetch(API + '/api/tasks', { headers }).then(r => r.json());
    const r = await fetch(API + '/api/rewards', { headers }).then(r => r.json());
    const u = await fetch(API + '/api/me', { headers }).then(r => r.json());
    setTasks(t || []); setRewards(r || []); setMe(u || null);
  };

  useEffect(() => { load(); }, []);

  const completeTask = async (id) => {
    await fetch(API + `/api/tasks/${id}/complete`, { method: 'POST', headers });
    load();
  };

  const redeem = async (rewardId) => {
    const res = await fetch(API + '/api/redeem', { method: 'POST', headers, body: JSON.stringify({ rewardId }) });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Ошибка');
      return;
    }
    load();
  };

  const activeTasks = tasks.filter(t => t.status === 'new')
  const completedTasks = tasks.filter(t => t.status === 'completed')

  return (
    <div className="container">
      <div className="title">
        <h2>Панель ребёнка</h2>
        <div><button onClick={logout}>Выйти</button></div>
      </div>

      <div className="balance">Баланс: {me?.coins ?? 0} </div>

      <section>
        <h3 className="section-title tasks">Мои задачи</h3>
        <ul className="no-list">
          {activeTasks.length === 0 && <li className="task"><p>Нет активных задач</p></li>}
          {activeTasks.map(t => (
            <li className="task" key={t.id}>
              <div className="task-content">
                <h4>{t.title}</h4> {t.reward} монет
              </div>
              {t.status === 'new' && <div className="button-container"><button onClick={() => completeTask(t.id)}>Отметить выполненной</button></div> }
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="section-title completed-tasks">Выполненые задачи</h3>
        <ul className="no-list">
          {completedTasks.map(t => (
            <li className="task completed-task" key={t.id}>
              <div className="task-content">
                <h4>{t.title}</h4> {t.reward} монет
              </div>
              {t.status !== 'new' && <div className="message-container"><p className="message-content">Задание выполнено</p></div> }
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="section-title rewards">Награды</h3>
        <ul className="no-list">
          {rewards.filter(r => r.status !== 'received').map(r => (
            <li key={r.id}>
              <div className="task-content rewards-content">
                <h4>{r.title}</h4> {r.cost} монет
              </div>

              {r.status === 'new' && <button className="reward-button" onClick={() => redeem(r.id)}>Получить</button>}
            </li>
          ))}

          {rewards.filter(r => r.status === 'received').map(r => (
            <li key={r.id}>
              <div className="task-content rewards-content">
                <h4>{r.title}</h4> {r.cost} монет
              </div>

              {r.status !== 'new' && <div className="reward-message">Ожидает подтверждения</div>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
