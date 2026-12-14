import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCLP, validateCheckoutForm } from '../services/format.js';
import { api } from '../services/api.js';
import Alert from '../components/Alert.jsx';

const regions = ['Región Metropolitana', 'Valparaíso', 'Biobío', 'Coquimbo', 'La Araucanía', 'Los Lagos'];
const initialForm = { name: '', email: '', street: '', region: '', commune: '', delivery: 'Domicilio estándar', notes: '' };

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ ...initialForm, name: [user?.name, user?.surname].filter(Boolean).join(' ') || '', email: user?.email || '', street: user?.address || '' }));
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [payment, setPayment] = useState('success');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { if (user) setForm((current) => ({ ...current, name: current.name || [user.name, user.surname].filter(Boolean).join(' '), email: current.email || user.email || '', street: current.street || user.address || '' })); }, [user]);
  if (loading) return <main className="container section-space">Recuperando sesión...</main>;
  if (!user) return <Navigate to="/login" state={{ from: '/checkout' }} replace />;
  if (user.role !== 'Cliente') return <Navigate to={user.role === 'Administrador' ? '/admin' : '/vendedor'} replace />;
  if (!items.length) return <main className="container section-space empty-state"><span>🍦</span><h1>Primero llena tu carrito</h1><p>Agrega al menos un producto antes de comenzar el checkout.</p><Link className="btn btn-primary" to="/productos">Ver productos</Link></main>;
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = validateCheckoutForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) { setNotice('Revisa los campos marcados antes de continuar.'); return; }
    setSubmitting(true);
    try {
      const order = await api.createOrder({ customer: { ...form }, items: items.map((item) => ({ id: item.id, qty: item.qty })), payment: payment === 'success' ? 'APROBADO_SIMULADO' : 'RECHAZADO_SIMULADO' });
      const successful = order.status?.toLowerCase().includes('aprobado');
      if (successful) { clearCart(); window.dispatchEvent(new CustomEvent('unheladito:products-updated')); }
      navigate('/resultado-pago', { state: { order, successful } });
    } catch (requestError) { setNotice(requestError.message || 'No fue posible registrar el pedido.'); }
    finally { setSubmitting(false); }
  };
  return <main className="container section-space"><div className="page-heading page-heading-left"><span className="eyebrow">ÚLTIMO PASO</span><h1>Entrega y pago</h1><p>Completa tus datos para generar el resumen del pedido.</p></div><div className="checkout-layout"><form className="form-panel" onSubmit={submit} noValidate><Alert message={notice} type="warning" />
      <h2>Información del cliente</h2><div className="form-grid"><Field name="name" label="Nombre completo" value={form.name} onChange={update} error={errors.name} /><Field name="email" label="Correo electrónico" type="email" value={form.email} onChange={update} error={errors.email} /><Field name="street" label="Calle y número" value={form.street} onChange={update} error={errors.street} /><div className="form-group"><label htmlFor="region">Región</label><select id="region" name="region" value={form.region} onChange={update} className={`form-select ${errors.region ? 'is-invalid' : ''}`}><option value="">Selecciona región</option>{regions.map((region) => <option key={region}>{region}</option>)}</select>{errors.region && <small className="field-error">{errors.region}</small>}</div><Field name="commune" label="Comuna" value={form.commune} onChange={update} error={errors.commune} /><div className="form-group"><label htmlFor="delivery">Opción de entrega</label><select id="delivery" name="delivery" value={form.delivery} onChange={update} className="form-select"><option>Domicilio estándar</option><option>Retiro en tienda</option><option>Entrega prioritaria (simulada)</option></select></div><div className="form-group form-span"><label htmlFor="notes">Indicaciones (opcional)</label><textarea id="notes" name="notes" value={form.notes} onChange={update} className="form-control" rows="3" placeholder="Referencias para la entrega" /></div></div>
      <h2 className="mt-4">Resultado del pago de demostración</h2><p className="text-muted small">No se realizará ningún cobro real. Selecciona el escenario que deseas probar.</p><div className="payment-options"><label className={payment === 'success' ? 'payment-option selected' : 'payment-option'}><input type="radio" name="payment" value="success" checked={payment === 'success'} onChange={() => setPayment('success')} /><span>✅ Simular pago aprobado</span></label><label className={payment === 'failure' ? 'payment-option selected' : 'payment-option'}><input type="radio" name="payment" value="failure" checked={payment === 'failure'} onChange={() => setPayment('failure')} /><span>❌ Simular pago rechazado</span></label></div><button className="btn btn-primary btn-lg w-100 mt-4" type="submit" disabled={submitting}>{submitting ? 'Procesando pedido...' : `Confirmar pedido · ${formatCLP(total)}`}</button></form>
      <aside className="order-summary"><h2>Resumen del pedido</h2>{items.map((item) => <div className="checkout-product" key={item.id}><span>{item.qty} × {item.name}</span><strong>{formatCLP(item.qty * item.price)}</strong></div>)}<div className="summary-total"><span>Total</span><strong>{formatCLP(total)}</strong></div><Link className="back-link" to="/carrito">← Volver al carrito</Link></aside></div></main>;
}

function Field({ name, label, type = 'text', value, onChange, error }) {
  return <div className="form-group"><label htmlFor={name}>{label}</label><input id={name} name={name} type={type} value={value} onChange={onChange} className={`form-control ${error ? 'is-invalid' : ''}`} />{error && <small className="field-error">{error}</small>}</div>;
}
