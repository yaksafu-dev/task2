const pool = require('../config/db');

async function createTask(req, res) {
  const { title, description, status } = req.body;
  const userId = req.user.id;
  if (!title) return res.status(400).json({ message: 'title is required' });

  try {
    const [result] = await pool.query(
      'INSERT INTO tasks (user_id, title, description, status) VALUES (?, ?, ?, ?)',
      [userId, title, description || null, status || 'pending']
    );
    const insertedId = result.insertId;
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [insertedId]);
    return res.status(201).json({ task: rows[0] });
  } catch (err) {
    console.error('createTask error', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function getMyTasks(req, res) {
  const userId = req.user.id;
  const { status, q, limit = 50, offset = 0 } = req.query;

  let sql = 'SELECT * FROM tasks WHERE user_id = ?';
  const params = [userId];

  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (q) {
    sql += ' AND (title LIKE ? OR description LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit, 10), parseInt(offset, 10));

  try {
    const [rows] = await pool.query(sql, params);
    res.json({ tasks: rows });
  } catch (err) {
    console.error('getMyTasks error', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getTaskById(req, res) {
  const taskId = req.params.id;
  const user = req.user;

  try {
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (rows.length === 0) return res.status(404).json({ message: 'Task not found' });
    const task = rows[0];

    if (user.role !== 'admin' && task.user_id !== user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    return res.json({ task });
  } catch (err) {
    console.error('getTaskById error', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function updateTask(req, res) {
  const taskId = req.params.id;
  const user = req.user;
  const { title, description, status } = req.body;

  try {
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (rows.length === 0) return res.status(404).json({ message: 'Task not found' });

    const task = rows[0];
    if (user.role !== 'admin' && task.user_id !== user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const newTitle = title !== undefined ? title : task.title;
    const newDescription = description !== undefined ? description : task.description;
    const newStatus = status !== undefined ? status : task.status;

    await pool.query(
      'UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ?',
      [newTitle, newDescription, newStatus, taskId]
    );

    const [updatedRows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
    return res.json({ task: updatedRows[0] });
  } catch (err) {
    console.error('updateTask error', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function deleteTask(req, res) {
  const taskId = req.params.id;
  const user = req.user;

  try {
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (rows.length === 0) return res.status(404).json({ message: 'Task not found' });

    const task = rows[0];
    if (user.role !== 'admin' && task.user_id !== user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.query('DELETE FROM tasks WHERE id = ?', [taskId]);
    return res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error('deleteTask error', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getAllTasks(req, res) {
  const { status, user_id, limit = 50, offset = 0, q } = req.query;

  let sql = 'SELECT t.*, u.username, u.email FROM tasks t JOIN users u ON t.user_id = u.id WHERE 1=1';
  const params = [];

  if (status) {
    sql += ' AND t.status = ?';
    params.push(status);
  }
  if (user_id) {
    sql += ' AND t.user_id = ?';
    params.push(user_id);
  }
  if (q) {
    sql += ' AND (t.title LIKE ? OR t.description LIKE ? OR u.username LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  sql += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit, 10), parseInt(offset, 10));

  try {
    const [rows] = await pool.query(sql, params);
    res.json({ tasks: rows });
  } catch (err) {
    console.error('getAllTasks error', err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { createTask, getMyTasks, getTaskById, updateTask, deleteTask, getAllTasks };
