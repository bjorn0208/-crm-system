import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const supabase = supabaseUrl ? createClient(supabaseUrl, supabaseAnonKey) : null

function App() {
  const [tab, setTab] = useState('dashboard')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (supabase) {
      loadData()
    } else {
      setLoading(false)
    }
  }, [])

  const loadData = async () => {
    setLoading(false)
  }

  return (
    <div>
      <div className="header">
        <h1>CRM System</h1>
      </div>
      <div className="container">
        {loading ? (
          <div className="container">Carregando...</div>
        ) : (
          <>
            <div className="tabs">
              <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>Dashboard</button>
              <button className={tab === 'customers' ? 'active' : ''} onClick={() => setTab('customers')}>Clientes</button>
              <button className={tab === 'deals' ? 'active' : ''} onClick={() => setTab('deals')}>Negócios</button>
              <button className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>Tarefas</button>
            </div>
            {tab === 'dashboard' && <Dashboard />}
            {tab === 'customers' && <Customers />}
            {tab === 'deals' && <Deals />}
            {tab === 'tasks' && <Tasks />}
          </>
        )}
      </div>
    </div>
  )
}

function Dashboard() {
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    if (!supabase) {
      setStats({ totalCustomers: 0, totalDeals: 0, totalDealsValue: 0, totalTasks: 0, pendingTasks: 0 })
      setLoading(false)
      return
    }

    const [{ count: totalCustomers }, { count: totalDeals }, { data: deals }, { count: totalTasks }, { count: pendingTasks }] = await Promise.all([
      supabase.from('customers').select('*', { count: 'exact', head: true }),
      supabase.from('deals').select('*', { count: 'exact', head: true }),
      supabase.from('deals').select('value'),
      supabase.from('tasks').select('*', { count: 'exact', head: true }),
      supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'pending')
    ])

    setStats({
      totalCustomers: totalCustomers || 0,
      totalDeals: totalDeals || 0,
      totalDealsValue: deals?.reduce((sum, d) => sum + (d.value || 0), 0) || 0,
      totalTasks: totalTasks || 0,
      pendingTasks: pendingTasks || 0
    })
    setLoading(false)
  }

  if (loading) return <div className="container">Carregando...</div>

  return (
    <div className="dashboard">
      <div className="stat-card">
        <h3>Clientes</h3>
        <div className="value">{stats.totalCustomers || 0}</div>
      </div>
      <div className="stat-card">
        <h3>Negócios</h3>
        <div className="value">{stats.totalDeals || 0}</div>
      </div>
      <div className="stat-card">
        <h3>Valor Total</h3>
        <div className="value">R$ {Number(stats.totalDealsValue || 0).toLocaleString('pt-BR')}</div>
      </div>
      <div className="stat-card">
        <h3>Tarefas Pendentes</h3>
        <div className="value">{stats.pendingTasks || 0}</div>
      </div>
    </div>
  )
}

function Customers() {
  const [customers, setCustomers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editCustomer, setEditCustomer] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', address: '', notes: '' })

  useEffect(() => {
    loadCustomers()
  }, [])

  const loadCustomers = async () => {
    if (!supabase) {
      setCustomers([])
      return
    }
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false })
    setCustomers(data || [])
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!supabase) return

    if (editCustomer) {
      await supabase.from('customers').update(form).eq('id', editCustomer.id)
    } else {
      await supabase.from('customers').insert([{ ...form, id: crypto.randomUUID() }])
    }
    setShowModal(false)
    setEditCustomer(null)
    setForm({ name: '', email: '', phone: '', company: '', address: '', notes: '' })
    loadCustomers()
  }

  const handleEdit = (customer) => {
    setEditCustomer(customer)
    setForm(customer)
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!supabase) return
    if (confirm('Deletar cliente?')) {
      await supabase.from('customers').delete().eq('id', id)
      loadCustomers()
    }
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <h2>Clientes</h2>
          <button onClick={() => setShowModal(true)}>Novo Cliente</button>
        </div>
        {customers.length === 0 ? (
          <div className="empty">Nenhum cliente ainda</div>
        ) : (
          <table>
            <thead>
              <tr><th>Nome</th><th>Email</th><th>Telefone</th><th>Empresa</th><th>Ações</th></tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>{c.company}</td>
                  <td>
                    <button onClick={() => handleEdit(c)} style={{ marginRight: 5 }}>Editar</button>
                    <button className="danger" onClick={() => handleDelete(c.id)}>Deletar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showModal && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editCustomer ? 'Editar Cliente' : 'Novo Cliente'}</h2>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Nome *</label>
                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Telefone</label>
                <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Empresa</label>
                <input value={form.company} onChange={e => setForm({...form, company: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Endereço</label>
                <input value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Notas</label>
                <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
              </div>
              <button type="submit">Salvar</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function Deals() {
  const [deals, setDeals] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editDeal, setEditDeal] = useState(null)
  const [form, setForm] = useState({ title: '', value: '', stage: 'lead', customer_id: '', assigned_to: '' })
  const [customers, setCustomers] = useState([])

  useEffect(() => {
    loadDeals()
    loadCustomers()
  }, [])

  const loadDeals = async () => {
    if (!supabase) { setDeals([]); return }
    const { data } = await supabase.from('deals').select('*').order('created_at', { ascending: false })
    setDeals(data || [])
  }

  const loadCustomers = async () => {
    if (!supabase) { setCustomers([]); return }
    const { data } = await supabase.from('customers').select('id, name')
    setCustomers(data || [])
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!supabase) return

    const payload = { ...form, value: Number(form.value) || 0 }
    if (editDeal) {
      await supabase.from('deals').update(payload).eq('id', editDeal.id)
    } else {
      await supabase.from('deals').insert([{ ...payload, id: crypto.randomUUID() }])
    }
    setShowModal(false)
    setEditDeal(null)
    setForm({ title: '', value: '', stage: 'lead', customer_id: '', assigned_to: '' })
    loadDeals()
  }

  const handleEdit = (deal) => {
    setEditDeal(deal)
    setForm({ ...deal, value: deal.value || '' })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!supabase) return
    if (confirm('Deletar negócio?')) {
      await supabase.from('deals').delete().eq('id', id)
      loadDeals()
    }
  }

  const getStageBadge = (stage) => {
    const stages = { lead: 'lead', proposal: 'proposal', won: 'won', lost: 'lost' }
    return <span className={`badge ${stages[stage]}`}>{stage}</span>
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <h2>Negócios</h2>
          <button onClick={() => setShowModal(true)}>Novo Negócio</button>
        </div>
        {deals.length === 0 ? (
          <div className="empty">Nenhum negócio ainda</div>
        ) : (
          <table>
            <thead>
              <tr><th>Título</th><th>Valor</th><th>Stage</th><th>Ações</th></tr>
            </thead>
            <tbody>
              {deals.map(d => (
                <tr key={d.id}>
                  <td>{d.title}</td>
                  <td>R$ {Number(d.value || 0).toLocaleString('pt-BR')}</td>
                  <td>{getStageBadge(d.stage)}</td>
                  <td>
                    <button onClick={() => handleEdit(d)} style={{ marginRight: 5 }}>Editar</button>
                    <button className="danger" onClick={() => handleDelete(d.id)}>Deletar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showModal && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editDeal ? 'Editar Negócio' : 'Novo Negócio'}</h2>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Título *</label>
                <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Valor</label>
                <input type="number" value={form.value} onChange={e => setForm({...form, value: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Stage</label>
                <select value={form.stage} onChange={e => setForm({...form, stage: e.target.value})}>
                  <option value="lead">Lead</option>
                  <option value="proposal">Proposta</option>
                  <option value="won">Ganho</option>
                  <option value="lost">Perdido</option>
                </select>
              </div>
              <div className="form-group">
                <label>Cliente</label>
                <select value={form.customer_id} onChange={e => setForm({...form, customer_id: e.target.value})}>
                  <option value="">Selecione</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <button type="submit">Salvar</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function Tasks() {
  const [tasks, setTasks] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editTask, setEditTask] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', status: 'pending', priority: 'medium', due_date: '', customer_id: '' })
  const [customers, setCustomers] = useState([])

  useEffect(() => {
    loadTasks()
    loadCustomers()
  }, [])

  const loadTasks = async () => {
    if (!supabase) { setTasks([]); return }
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false })
    setTasks(data || [])
  }

  const loadCustomers = async () => {
    if (!supabase) { setCustomers([]); return }
    const { data } = await supabase.from('customers').select('id, name')
    setCustomers(data || [])
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!supabase) return

    if (editTask) {
      await supabase.from('tasks').update(form).eq('id', editTask.id)
    } else {
      await supabase.from('tasks').insert([{ ...form, id: crypto.randomUUID() }])
    }
    setShowModal(false)
    setEditTask(null)
    setForm({ title: '', description: '', status: 'pending', priority: 'medium', due_date: '', customer_id: '' })
    loadTasks()
  }

  const handleEdit = (task) => {
    setEditTask(task)
    setForm(task)
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!supabase) return
    if (confirm('Deletar tarefa?')) {
      await supabase.from('tasks').delete().eq('id', id)
      loadTasks()
    }
  }

  const getStatusBadge = (status) => {
    const statuses = { pending: 'pending', 'in-progress': 'in-progress', completed: 'completed' }
    return <span className={`badge ${statuses[status]}`}>{status}</span>
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <h2>Tarefas</h2>
          <button onClick={() => setShowModal(true)}>Nova Tarefa</button>
        </div>
        {tasks.length === 0 ? (
          <div className="empty">Nenhuma tarefa ainda</div>
        ) : (
          <table>
            <thead>
              <tr><th>Título</th><th>Status</th><th>Prioridade</th><th>Data</th><th>Ações</th></tr>
            </thead>
            <tbody>
              {tasks.map(t => (
                <tr key={t.id}>
                  <td>{t.title}</td>
                  <td>{getStatusBadge(t.status)}</td>
                  <td>{t.priority}</td>
                  <td>{t.due_date ? new Date(t.due_date).toLocaleDateString('pt-BR') : '-'}</td>
                  <td>
                    <button onClick={() => handleEdit(t)} style={{ marginRight: 5 }}>Editar</button>
                    <button className="danger" onClick={() => handleDelete(t.id)}>Deletar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showModal && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editTask ? 'Editar Tarefa' : 'Nova Tarefa'}</h2>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Título *</label>
                <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Descrição</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                  <option value="pending">Pendente</option>
                  <option value="in-progress">Em Progresso</option>
                  <option value="completed">Concluída</option>
                </select>
              </div>
              <div className="form-group">
                <label>Prioridade</label>
                <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                  <option value="low">Baixa</option>
                  <option value="medium">Média</option>
                  <option value="high">Alta</option>
                </select>
              </div>
              <div className="form-group">
                <label>Data Limite</label>
                <input type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Cliente</label>
                <select value={form.customer_id} onChange={e => setForm({...form, customer_id: e.target.value})}>
                  <option value="">Selecione</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <button type="submit">Salvar</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App