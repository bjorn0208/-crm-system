const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'crm-secret-key-change-in-production';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

const supabase = supabaseUrl 
  ? createClient(supabaseUrl, supabaseKey)
  : null;

app.use(cors());
app.use(express.json());

if (!supabase) {
  console.log('Modo demo - sem Supabase configurado');
}

async function db(table) {
  if (!supabase) return [];
  const { data } = await supabase.from(table).select('*');
  return data || [];
}

async function dbInsert(table, row) {
  if (!supabase) return { id: uuidv4() };
  const { data } = await supabase.from(table).insert(row).select().single();
  return data;
}

async function dbUpdate(table, id, row) {
  if (!supabase) return { ...row, id };
  const { data } = await supabase.from(table).update(row).eq('id', id).select().single();
  return data;
}

async function dbDelete(table, id) {
  if (!supabase) return { message: 'OK' };
  await supabase.from(table).delete().eq('id', id);
  return { message: 'OK' };
}

const hashPassword = (password) => bcrypt.hashSync(password, 10);
const verifyPassword = (password, hash) => bcrypt.compareSync(password, hash);
const generateToken = (user) => jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido' });
  }
};

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
  }
  try {
    const id = uuidv4();
    const hashedPassword = hashPassword(password);
    
    if (supabase) {
      await supabase.from('users').insert([{ id, name, email, password: hashedPassword }]);
    }
    
    res.status(201).json({ message: 'Usuário criado com sucesso' });
  } catch (err) {
    if (err.message?.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Email já cadastrado' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios' });
  }
  
  let user = null;
  if (supabase) {
    const { data } = await supabase.from('users').select('*').eq('email', email).single();
    user = data;
  }
  
  if (!user || !verifyPassword(password, user?.password)) {
    return res.status(401).json({ error: 'Email ou senha incorretos' });
  }
  
  const token = generateToken(user);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('users').select('id, name, email, role').eq('id', req.user.id).single();
    res.json(data);
  } else {
    res.json({ id: 'demo', name: 'Demo', email: 'demo@test.com', role: 'admin' });
  }
});

app.get('/api/customers', authenticate, async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
    res.json(data || []);
  } else {
    res.json([]);
  }
});

app.post('/api/customers', authenticate, async (req, res) => {
  const { name, email, phone, company, address, notes } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Nome é obrigatório' });
  }
  const id = uuidv4();
  
  if (supabase) {
    const { data } = await supabase.from('customers').insert([{ id, name, email, phone, company, address, notes, created_by: req.user.id }]).select().single();
    res.status(201).json(data);
  } else {
    res.status(201).json({ id, name, email, phone, company, address, notes, created_by: req.user.id });
  }
});

app.put('/api/customers/:id', authenticate, async (req, res) => {
  const { name, email, phone, company, address, notes } = req.body;
  
  if (supabase) {
    const { data } = await supabase.from('customers').update({ name, email, phone, company, address, notes }).eq('id', req.params.id).select().single();
    res.json(data);
  } else {
    res.json({ id: req.params.id, name, email, phone, company, address, notes });
  }
});

app.delete('/api/customers/:id', authenticate, async (req, res) => {
  if (supabase) {
    await supabase.from('customers').delete().eq('id', req.params.id);
  }
  res.json({ message: 'Cliente deletado com sucesso' });
});

app.get('/api/deals', authenticate, async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('deals').select('*').order('created_at', { ascending: false });
    res.json(data || []);
  } else {
    res.json([]);
  }
});

app.post('/api/deals', authenticate, async (req, res) => {
  const { title, value, stage, customer_id, assigned_to } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Título é obrigatório' });
  }
  const id = uuidv4();
  
  if (supabase) {
    const { data } = await supabase.from('deals').insert([{ id, title, value: value || 0, stage: stage || 'lead', customer_id, assigned_to }]).select().single();
    res.status(201).json(data);
  } else {
    res.status(201).json({ id, title, value, stage, customer_id, assigned_to });
  }
});

app.put('/api/deals/:id', authenticate, async (req, res) => {
  const { title, value, stage, customer_id, assigned_to } = req.body;
  
  if (supabase) {
    const { data } = await supabase.from('deals').update({ title, value, stage, customer_id, assigned_to }).eq('id', req.params.id).select().single();
    res.json(data);
  } else {
    res.json({ id: req.params.id, title, value, stage, customer_id, assigned_to });
  }
});

app.delete('/api/deals/:id', authenticate, async (req, res) => {
  if (supabase) {
    await supabase.from('deals').delete().eq('id', req.params.id);
  }
  res.json({ message: 'Negócio deletado com sucesso' });
});

app.get('/api/tasks', authenticate, async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    res.json(data || []);
  } else {
    res.json([]);
  }
});

app.post('/api/tasks', authenticate, async (req, res) => {
  const { title, description, status, priority, due_date, assigned_to, customer_id } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Título é obrigatório' });
  }
  const id = uuidv4();
  
  if (supabase) {
    const { data } = await supabase.from('tasks').insert([{ id, title, description, status: status || 'pending', priority: priority || 'medium', due_date, assigned_to, customer_id }]).select().single();
    res.status(201).json(data);
  } else {
    res.status(201).json({ id, title, description, status, priority, due_date, assigned_to, customer_id });
  }
});

app.put('/api/tasks/:id', authenticate, async (req, res) => {
  const { title, description, status, priority, due_date, assigned_to, customer_id } = req.body;
  
  if (supabase) {
    const { data } = await supabase.from('tasks').update({ title, description, status, priority, due_date, assigned_to, customer_id }).eq('id', req.params.id).select().single();
    res.json(data);
  } else {
    res.json({ id: req.params.id, title, description, status, priority, due_date, assigned_to, customer_id });
  }
});

app.delete('/api/tasks/:id', authenticate, async (req, res) => {
  if (supabase) {
    await supabase.from('tasks').delete().eq('id', req.params.id);
  }
  res.json({ message: 'Tarefa deletada com sucesso' });
});

app.get('/api/dashboard', authenticate, async (req, res) => {
  let totalCustomers = 0, totalDeals = 0, totalDealsValue = 0, totalTasks = 0, pendingTasks = 0;
  
  if (supabase) {
    const { count: c } = await supabase.from('customers').select('*', { count: 'exact', head: true });
    totalCustomers = c || 0;
    
    const { count: d } = await supabase.from('deals').select('*', { count: 'exact', head: true });
    totalDeals = d || 0;
    
    const { data: deals } = await supabase.from('deals').select('value');
    totalDealsValue = deals?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
    
    const { count: t } = await supabase.from('tasks').select('*', { count: 'exact', head: true });
    totalTasks = t || 0;
    
    const { count: p } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'pending');
    pendingTasks = p || 0;
  }
  
  res.json({ totalCustomers, totalDeals, totalDealsValue, totalTasks, pendingTasks });
});

app.listen(PORT, () => {
  console.log(`CRM Backend rodando na porta ${PORT}`);
});