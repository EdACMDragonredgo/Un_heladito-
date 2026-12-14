import { useEffect, useState } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useProducts } from '../../data/useProducts.js';
import { api } from '../../services/api.js';
import { useCategories } from '../../data/useCategories.js';
import { formatCLP } from '../../services/format.js';
import Alert from '../../components/Alert.jsx';

const emptyForm = { id: '', name: '', category: 'Helados tradicionales', price: '', format: '500 g', stock: '', allergens: '', description: '', image: '', offer: false, discountPercentage: 0 };

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === 'Administrador';
  const isSeller = user?.role === 'Vendedor';
  const products = useProducts();
  const categories = useCategories();
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  useEffect(() => {
    if (loading || !user || (!isAdmin && !isSeller)) return;
    let active = true;
    if (isAdmin) api.getUsers().then((rows) => { if (active) setUsers(rows); }).catch((error) => { if (active) setNotice(error.message); });
    api.getAllOrders().then((rows) => { if (active) setOrders(rows); }).catch(() => { if (active) setOrders([]); });
    return () => { active = false; };
  }, [loading, user, isAdmin, isSeller]);
  if (loading) return <main className="container section-space">Recuperando sesión...</main>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin && !isSeller) return <Navigate to="/mi-cuenta" replace />;
  if (isSeller && location.pathname === '/admin') return <Navigate to="/vendedor" replace />;
  if (isAdmin && location.pathname === '/vendedor') return <Navigate to="/admin" replace />;

  const reset = () => { setForm(emptyForm); setEditing(false); };
  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    try {
      const item = { id: form.id.trim() || undefined, name: form.name.trim(), category: form.category, price: Number(form.price), format: form.format.trim(), stock: Number(form.stock), allergens: form.allergens, description: form.description.trim(), image: form.image.trim() || '/images/hero.jpg', offer: Boolean(form.offer), discountPercentage: Number(form.discountPercentage) || 0 };
      if (!item.name || item.price <= 0 || item.stock < 0 || !Number.isFinite(item.price) || !Number.isFinite(item.stock) || item.discountPercentage < 0 || item.discountPercentage > 90 || (item.offer && item.discountPercentage === 0)) throw new Error('Revisa el nombre, precio, stock y descuento (una oferta debe tener descuento entre 1% y 90%).');
      if (editing) await api.updateProduct(form.id, item);
      else await api.createProduct(item);
      window.dispatchEvent(new CustomEvent('unheladito:products-updated'));
      api.getAllOrders().then(setOrders).catch(() => {});
      setNotice(editing ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.');
      setNoticeType('success');
      reset();
    } catch (error) { setNotice(error.message || 'No fue posible guardar el producto.'); setNoticeType('danger'); }
  };
  const edit = (product) => { setForm({ ...product, price: String(product.originalPrice ?? product.price), stock: String(product.stock), discountPercentage: Number(product.discountPercentage) || 0 }); setEditing(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const remove = async (product) => {
    if (!window.confirm(`¿Eliminar ${product.name}?`)) return;
    try { await api.deleteProduct(product.id); window.dispatchEvent(new CustomEvent('unheladito:products-updated')); setNotice('Producto eliminado.'); setNoticeType('success'); if (form.id === product.id) reset(); }
    catch (error) { setNotice(error.message); setNoticeType('danger'); }
  };
  return <main className="container section-space admin-page"><div className="admin-heading"><div><span className="eyebrow">PANEL DE CONTROL</span><h1>{isAdmin ? 'Administración' : 'Panel de vendedor'}</h1><p>Hola, {user.name}. {isAdmin ? 'Gestiona productos, categorías, usuarios y pedidos.' : 'Gestiona el inventario y consulta los pedidos de la tienda.'}</p></div><Link className="btn btn-quiet" to="/productos">Ver tienda ↗</Link></div>
    <div className="admin-metrics"><Metric label="Productos" value={products.length} icon="🍦" /><Metric label="Stock crítico" value={products.filter((product) => Number(product.stock) <= 10).length} icon="⚠️" /><Metric label="Pedidos" value={orders.length} icon="📦" /><Metric label="Ingresos simulados" value={formatCLP(orders.filter((order) => order.status.startsWith('Aprobado')).reduce((sum, order) => sum + order.total, 0))} icon="💗" /></div>
    <section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">CATÁLOGO</span><h2>{editing ? 'Editar producto' : 'Agregar producto'}</h2></div></div><Alert message={notice} type={noticeType} onClose={() => setNotice('')} />
      <form onSubmit={submit} className="form-grid admin-form"><div className="form-group"><label htmlFor="product-id">Código (opcional al crear)</label><input id="product-id" name="id" className="form-control" value={form.id} onChange={updateField} disabled={editing} placeholder="HT005" /></div><div className="form-group"><label htmlFor="product-name">Nombre</label><input id="product-name" name="name" className="form-control" value={form.name} onChange={updateField} required /></div><div className="form-group"><label htmlFor="product-category">Categoría</label><select id="product-category" name="category" className="form-select" value={form.category} onChange={updateField}>{categories.map((item) => <option key={item}>{item}</option>)}</select></div><div className="form-group"><label htmlFor="product-price">Precio (CLP)</label><input id="product-price" name="price" type="number" min="0" className="form-control" value={form.price} onChange={updateField} required /></div><div className="form-group"><label htmlFor="product-format">Formato</label><input id="product-format" name="format" className="form-control" value={form.format} onChange={updateField} required /></div><div className="form-group"><label htmlFor="product-stock">Stock</label><input id="product-stock" name="stock" type="number" min="0" className="form-control" value={form.stock} onChange={updateField} required /></div><div className="form-group"><label htmlFor="product-allergens">Alérgenos</label><input id="product-allergens" name="allergens" className="form-control" value={form.allergens} onChange={updateField} /></div><div className="form-group form-span"><label htmlFor="product-description">Descripción</label><textarea id="product-description" name="description" className="form-control" rows="2" value={form.description} onChange={updateField} required /></div><div className="form-group form-span"><label htmlFor="product-image">Ruta de imagen o URL</label><input id="product-image" name="image" className="form-control" value={form.image} onChange={updateField} placeholder="/images/hero.jpg" /></div><div className="form-group"><label htmlFor="product-discount">Descuento (%)</label><input id="product-discount" name="discountPercentage" type="number" min="0" max="90" className="form-control" value={form.discountPercentage} onChange={updateField} /></div><label className="check-field"><input type="checkbox" name="offer" checked={Boolean(form.offer)} onChange={updateField} /> Mostrar como oferta</label><div className="form-span form-actions"><button className="btn btn-primary" type="submit">{editing ? 'Guardar cambios' : 'Crear producto'}</button>{editing && <button type="button" className="btn btn-outline-secondary" onClick={reset}>Cancelar edición</button>}</div></form>
    </section>
    <section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">INVENTARIO</span><h2>Productos registrados</h2></div><span className="result-count">{products.length} productos</span></div><div className="table-responsive"><table className="table align-middle admin-table"><thead><tr><th>Código</th><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Acciones</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><code>{product.id}</code></td><td><div className="table-product"><img src={product.image || '/images/hero.jpg'} alt="" onError={(event) => { event.currentTarget.src = '/images/hero.jpg'; }} /><span>{product.name}<small>{product.format}</small></span></div></td><td>{product.category}</td><td>{formatCLP(product.price)}</td><td><span className={`stock-pill ${product.stock <= 10 ? 'stock-low' : ''}`}>{product.stock}</span></td><td><div className="d-flex gap-2"><button className="btn btn-sm btn-outline-primary" onClick={() => edit(product)}>Editar</button><button className="btn btn-sm btn-outline-danger" onClick={() => remove(product)}>Eliminar</button></div></td></tr>)}</tbody></table></div></section>
    {isAdmin && <>
    <section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">ORGANIZACIÓN</span><h2>Categorías</h2></div></div><form className="category-admin-form" onSubmit={async (event) => { event.preventDefault(); try { await api.createCategory(newCategory); setNewCategory(''); setNotice('Categoría creada.'); setNoticeType('success'); window.dispatchEvent(new CustomEvent('unheladito:categories-updated')); } catch (error) { setNotice(error.message); setNoticeType('danger'); } }}><input aria-label="Nombre de nueva categoría" className="form-control" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Nombre de la nueva categoría" required /><button className="btn btn-primary" type="submit">Agregar categoría</button></form><div className="category-admin-list">{categories.map((category) => <div className="category-admin-row" key={category}><span>{category}</span><div className="d-flex gap-2"><button className="btn btn-sm btn-outline-primary" onClick={async () => { const next = window.prompt('Nuevo nombre de categoría:', category); if (!next) return; try { await api.updateCategory(category, next); setNotice('Categoría actualizada.'); setNoticeType('success'); window.dispatchEvent(new CustomEvent('unheladito:categories-updated')); window.dispatchEvent(new CustomEvent('unheladito:products-updated')); } catch (error) { setNotice(error.message); setNoticeType('danger'); } }}>Renombrar</button><button className="btn btn-sm btn-outline-danger" onClick={async () => { try { await api.deleteCategory(category); setNotice('Categoría eliminada.'); setNoticeType('success'); window.dispatchEvent(new CustomEvent('unheladito:categories-updated')); } catch (error) { setNotice(error.message); setNoticeType('warning'); } }}>Eliminar</button></div></div>)}</div></section>
    <section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">CUENTAS</span><h2>Usuarios registrados</h2></div></div>{users.length === 0 ? <p className="text-muted">Todavía no hay usuarios registrados.</p> : <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Nombre</th><th>RUN</th><th>Dirección</th><th>Correo</th><th>Rol</th><th>Acciones</th></tr></thead><tbody>{users.map((account) => <tr key={account.id}><td>{account.name} {account.surname}</td><td>{account.run || '—'}</td><td>{account.address || '—'}</td><td>{account.email}</td><td><span className="status-pill">{account.role}{account.active ? '' : ' · Inactivo'}</span></td><td><div className="d-flex gap-2"><select className="form-select form-select-sm" aria-label={`Rol de ${account.name}`} value={account.role} disabled={account.id === user.id} onChange={async (event) => { try { const updated = await api.updateUserRole(account.id, event.target.value); setUsers((current) => current.map((entry) => entry.id === account.id ? updated : entry)); setNotice('Rol actualizado.'); setNoticeType('success'); } catch (error) { setNotice(error.message); setNoticeType('danger'); } }}><option>Cliente</option><option>Vendedor</option><option>Administrador</option></select><button className="btn btn-sm btn-outline-danger" disabled={account.id === user.id} onClick={async () => { try { const updated = await api.updateUserActive(account.id, !account.active); setUsers((current) => current.map((entry) => entry.id === account.id ? updated : entry)); setNotice(updated.active ? 'Cuenta activada.' : 'Cuenta desactivada.'); setNoticeType('success'); } catch (error) { setNotice(error.message); setNoticeType('danger'); } }}>{account.active ? 'Desactivar' : 'Activar'}</button></div></td></tr>)}</tbody></table></div>}</section>
    </>}
    <section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">VENTAS</span><h2>Pedidos registrados</h2></div></div>{orders.length === 0 ? <p className="text-muted mb-0">Todavía no hay pedidos. Completa una compra simulada desde el checkout para verla aquí.</p> : <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Pedido</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th>Total</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td>{order.id}</td><td>{order.customer?.name}<small className="d-block text-muted">{order.customer?.email}</small></td><td>{new Date(order.createdAt).toLocaleDateString('es-CL')}</td><td><span className="status-pill">{order.status}</span></td><td>{formatCLP(order.total)}</td></tr>)}</tbody></table></div>}</section>
    <p className="demo-warning">Este panel administra los datos persistidos en el backend y aplica permisos según el rol autenticado.</p>
  </main>;
}
function Metric({ label, value, icon }) { return <article className="metric-box"><span>{icon}</span><small>{label}</small><strong>{value}</strong></article>; }
