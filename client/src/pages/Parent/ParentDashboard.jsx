import React, { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import '../../styles/app.scss'

export default function ParentDashboard() {
  const { API, token, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [rewardTitle, setRewardTitle] = useState('');
  const [taskReward, setTaskReward] = useState(10);
  const [cost, setCost] = useState(10);
  const [childUsername, setChildUsername] = useState('');
  const [taskType, setTaskType] = useState('one-time');
  const [rewardType, setRewardType] = useState('one-time');
  const [redemptions, setRedemptions] = useState([]);

  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };

  const load = async () => {
    try {
      const t = await fetch(API + '/api/tasks', { headers }).then(r => r.ok ? r.json() : []);
      const r = await fetch(API + '/api/rewards', { headers }).then(r => r.ok ? r.json() : []);
      const rd = await fetch(API + '/api/redemptions', { headers }).then(r => r.ok ? r.json() : []);
      setTasks(t || []);
      setRewards(r || []);
      setRedemptions(rd || []);
    } catch (e) {
      console.error('Load error', e);
    }
  };

  useEffect(() => { load(); }, []);

  const createTask = async (e) => {
    e.preventDefault();
    await fetch(API + '/api/tasks', { method: 'POST', headers, body: JSON.stringify({ title: taskTitle, reward: taskReward, childUsername, type: taskType }) });
    setTaskTitle(''); setTaskReward(10); setChildUsername('');
    load();
  };

  const createReward = async (e) => {
    e.preventDefault();
    await fetch(API + '/api/rewards', { method: 'POST', headers, body: JSON.stringify({ title: rewardTitle, cost, type: rewardType }) });
    setRewardTitle(''); setCost(10);
    load();
  };

  const confirmTask = async (id) => {
    await fetch(API + `/api/tasks/${id}/confirm`, { method: 'POST', headers });
    load();
  };

  const approveRedemption = async (id) => {
    await fetch(API + `/api/redemptions/${id}/approve`, { method: 'POST', headers });
    load();
  };

  return (
    <div className="container">
      <div className="top-row">
        <h2>Панель родителя</h2>
        <div><button onClick={logout}>Выйти</button></div>
      </div>

      <section>
        <h3>Создать задачу</h3>
        <form className="row" onSubmit={createTask}>
          <input placeholder="Название задачи" value={taskTitle} onChange={e => setTaskTitle(e.target.value)} />
          <input type="number" placeholder="Награда" value={taskReward} onChange={e => setTaskReward(Number(e.target.value))} />
          <input placeholder="Username ребёнка" value={childUsername} onChange={e => setChildUsername(e.target.value)} />
          <select value={taskType} onChange={e => setTaskType(e.target.value)}>
            <option value="one-time">Одноразовая</option>
            <option value="recurring">Постоянная</option>
          </select>
          <button type="submit">Добавить</button>
        </form>
      </section>

      <section>
        <h3>Мои задачи</h3>
        <ul>
          {tasks.map(t => (
            <li key={t.id}>
              <b>{t.title}</b> — {t.reward} монет — статус: {t.status} {t.type && <em>({t.type})</em>}
              {t.status === 'completed' && <button onClick={() => confirmTask(t.id)}>Подтвердить</button>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Создать награду</h3>
        <form className="row" onSubmit={createReward}>
          <input placeholder="Название награды" value={rewardTitle} onChange={e => setRewardTitle(e.target.value)} />
          <input type="number" placeholder="Стоимость" value={cost} onChange={e => setCost(Number(e.target.value))} />
          <select value={rewardType} onChange={e => setRewardType(e.target.value)}>
            <option value="one-time">Одноразовая</option>
            <option value="recurring">Постоянная</option>
          </select>
          <button type="submit">Добавить</button>
        </form>
      </section>

      <section>
        <h3>Награды</h3>
        <ul>
          {rewards.map(r => (
            <li key={r.id}>
              <b>{r.title}</b> — {r.cost} {r.status ? `— ${r.status}` : ''} {r.type && <em>({r.type})</em>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Запросы на поощрение</h3>
        <ul>
          {redemptions.map(rd => (
            <li key={rd.id}>
              <div><strong>Запрос</strong> — статус: {rd.status}</div>
              {rd.reward ? (
                <div>Награда: <b>{rd.reward.title}</b> — {rd.reward.cost} монет {rd.reward.type && <em>({rd.reward.type})</em>}</div>
              ) : (
                <div>Награда: <i>удалена или не найдена</i> (id: {rd.rewardId})</div>
              )}
              {rd.status === 'requested' && <button onClick={() => approveRedemption(rd.id)}>Одобрить</button>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
