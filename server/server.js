import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const dataDir = path.join(__dirname, 'data');
const usersFile = path.join(dataDir, 'users.json');
const sessionsFile = path.join(dataDir, 'sessions.json');
const tasksFile = path.join(dataDir, 'tasks.json');
const rewardsFile = path.join(dataDir, 'rewards.json');
const redemptionsFile = path.join(dataDir, 'redemptions.json');

const ensure = (file, fallback) => { if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(fallback, null, 2)); };
ensure(usersFile, []);
ensure(sessionsFile, {});
ensure(tasksFile, []);
ensure(rewardsFile, []);
ensure(redemptionsFile, []);

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8') || 'null');
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

const genId = () => crypto.randomBytes(8).toString('hex');
const genToken = () => crypto.randomBytes(24).toString('hex');

const auth = (req, res, next) => {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : (header || null);
  if (!token) return res.status(401).json({ error: 'No token' });
  const sessions = read(sessionsFile);
  const session = sessions[token];
  if (!session) return res.status(401).json({ error: 'Invalid token' });
  const users = read(usersFile);
  const user = users.find(u => u.id === session.userId);
  if (!user) return res.status(401).json({ error: 'User not found' });
  req.user = user;
  req.token = token;
  next();
};

const findUserByUsername = (username) => {
  const users = read(usersFile);
  return users.find(u => u.username.toLowerCase() === String(username).toLowerCase());
};

// Register
app.post('/api/register', (req, res) => {
  const { username, password, role, parentUsername } = req.body || {};
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'username, password, role are required' });
  }
  const users = read(usersFile);
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(409).json({ error: 'Username already exists' });
  }
  let parentId = null;
  if (role === 'child') {
    if (!parentUsername) return res.status(400).json({ error: 'parentUsername required for child' });
    const parent = findUserByUsername(parentUsername);
    if (!parent || parent.role !== 'parent') return res.status(400).json({ error: 'Parent not found' });
    parentId = parent.id;
  }
  const user = { id: genId(), username, password, role, parentId, coins: 0 };
  users.push(user);
  write(usersFile, users);
  return res.json({ success: true, user: { id: user.id, username: user.username, role: user.role, parentId: user.parentId, coins: user.coins } });
});

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = findUserByUsername(username);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const sessions = read(sessionsFile);
  const token = genToken();
  sessions[token] = { userId: user.id, createdAt: Date.now() };
  write(sessionsFile, sessions);
  return res.json({ success: true, token, user: { id: user.id, username: user.username, role: user.role, parentId: user.parentId, coins: user.coins } });
});

app.post('/api/logout', auth, (req, res) => {
  const sessions = read(sessionsFile);
  delete sessions[req.token];
  write(sessionsFile, sessions);
  res.json({ success: true });
});

app.get('/api/me', auth, (req, res) => {
  const { id, username, role, parentId, coins } = req.user;
  res.json({ id, username, role, parentId, coins });
});

// --- Tasks ---
app.post('/api/tasks', auth, (req, res) => {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'Only parent' });
  const { title, reward, childUsername, type } = req.body || {};
  if (!title || reward == null || !childUsername) return res.status(400).json({ error: 'title, reward, childUsername required' });
  const child = findUserByUsername(childUsername);
  if (!child || child.role !== 'child' || child.parentId !== req.user.id) return res.status(400).json({ error: 'Child not found or not linked to you' });
  const tasks = read(tasksFile);
  const task = { id: genId(), title, reward: Number(reward), status: 'new', childId: child.id, parentId: req.user.id, type: type || 'one-time' };
  tasks.push(task);
  write(tasksFile, tasks);
  res.json({ success: true, task });
});

app.get('/api/tasks', auth, (req, res) => {
  const tasks = read(tasksFile);
  let list = [];
  if (req.user.role === 'parent') list = tasks.filter(t => t.parentId === req.user.id);
  else list = tasks.filter(t => t.childId === req.user.id);
  res.json(list);
});

app.post('/api/tasks/:id/complete', auth, (req, res) => {
  if (req.user.role !== 'child') return res.status(403).json({ error: 'Only child' });
  const tasks = read(tasksFile);
  const task = tasks.find(t => t.id === req.params.id && t.childId === req.user.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.status !== 'new') return res.status(400).json({ error: 'Task already completed/confirmed' });
  task.status = 'completed';
  write(tasksFile, tasks);
  res.json({ success: true, task });
});

app.post('/api/tasks/:id/confirm', auth, (req, res) => {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'Only parent' });
  const tasks = read(tasksFile);
  const task = tasks.find(t => t.id === req.params.id && t.parentId === req.user.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.status !== 'completed') return res.status(400).json({ error: 'Task not completed' });
  task.status = 'confirmed';
  write(tasksFile, tasks);
  const users = read(usersFile);
  const child = users.find(u => u.id === task.childId);
  child.coins = (child.coins || 0) + Number(task.reward || 0);
  write(usersFile, users);
  res.json({ success: true, task, child: { id: child.id, coins: child.coins } });
});

// --- Rewards ---
app.post('/api/rewards', auth, (req, res) => {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'Only parent' });
  const { title, cost, type } = req.body || {};
  if (!title || cost == null) return res.status(400).json({ error: 'title, cost required' });
  const rewards = read(rewardsFile);
  const reward = { id: genId(), title, cost: Number(cost), parentId: req.user.id, type: type || 'one-time', status: 'new' };
  rewards.push(reward);
  write(rewardsFile, rewards);
  res.json({ success: true, reward });
});

app.get('/api/rewards', auth, (req, res) => {
  const rewards = read(rewardsFile);
  if (req.user.role === 'parent') {
    return res.json(rewards.filter(r => r.parentId === req.user.id));
  } else {
    const parentId = req.user.parentId;
    return res.json(rewards.filter(r => r.parentId === parentId));
  }
});

app.post('/api/redeem', auth, (req, res) => {
  if (req.user.role !== 'child') return res.status(403).json({ error: 'Only child' });
  const { rewardId } = req.body || {};
  const rewards = read(rewardsFile);
  const reward = rewards.find(r => r.id === rewardId && r.parentId === req.user.parentId);
  if (!reward) return res.status(404).json({ error: 'Reward not found' });
  const users = read(usersFile);
  const child = users.find(u => u.id === req.user.id);
  if ((child.coins || 0) < reward.cost) return res.status(400).json({ error: 'Not enough coins' });
  child.coins -= reward.cost;
  write(usersFile, users);
  const redemptions = read(redemptionsFile);
  const redemption = { id: genId(), rewardId, childId: child.id, parentId: child.parentId, status: 'requested', createdAt: Date.now() };
  redemptions.push(redemption);
  write(redemptionsFile, redemptions);
  res.json({ success: true, redemption, balance: child.coins });
});

// Parent: list redemptions (enriched with reward info)
app.get('/api/redemptions', auth, (req, res) => {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'Only parent' });
  const allRedemptions = read(redemptionsFile) || [];
  const redemptions = allRedemptions.filter(r => r.parentId === req.user.id);
  const rewards = read(rewardsFile) || [];
  const enriched = redemptions.map(rd => {
    const reward = rewards.find(rv => rv.id === rd.rewardId) || null;
    return {
      ...rd,
      reward: reward
        ? { id: reward.id, title: reward.title, cost: reward.cost, type: reward.type, status: reward.status }
        : null
    };
  });

  res.json(enriched);
});


app.post('/api/redemptions/:id/approve', auth, (req, res) => {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'Only parent' });
  const redemptions = read(redemptionsFile);
  const redemption = redemptions.find(r => r.id === req.params.id && r.parentId === req.user.id);
  if (!redemption) return res.status(404).json({ error: 'Redemption not found' });
  redemption.status = 'approved';
  write(redemptionsFile, redemptions);
  const rewards = read(rewardsFile);
  const reward = rewards.find(r => r.id === redemption.rewardId);
  if (reward) {
    reward.status = 'received';
    write(rewardsFile, rewards);
  }
  res.json({ success: true, redemption, reward });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
