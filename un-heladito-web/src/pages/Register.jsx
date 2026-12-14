import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import { validateRut } from '../services/validation.js';

export default function Register() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', surname: '', run: '', address: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  if (loading) return <main className="container section-space">Recuperando sesión...</main>;
  if (user) return <Navigate to={user.role === 'Administrador' ? '/admin' : user.role === 'Vendedor' ? '/vendedor' : '/mi-cuenta'} replace />;
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirm) { setError('Las contraseñas no coinciden.'); return; }
    if (!validateRut(form.run)) { setError('El RUN no es válido. Revisa el número y dígito verificador.'); return; }
    const result = await register({ name: form.name.trim(), surname: form.surname.trim(), run: form.run.trim(), address: form.address.trim(), email: form.email.trim(), password: form.password });
    if (!result.ok) { setError(result.message); return; }
    navigate('/mi-cuenta', { replace: true });
  };
  return <main className="auth-page"><section className="auth-card"><div className="auth-icon">🍓</div><span className="eyebrow">ÚNETE A LA FAMILIA</span><h1>Crear cuenta</h1><p>Completa tus datos para registrarte en Un Heladito.</p><Alert message={error} type="danger" onClose={() => setError('')} /><form onSubmit={submit} className="form-stack">
    <div className="form-group"><label htmlFor="name">Nombres</label><input id="name" name="name" className="form-control" minLength="2" maxLength="100" required value={form.name} onChange={update} autoComplete="given-name" /></div>
    <div className="form-group"><label htmlFor="surname">Apellidos</label><input id="surname" name="surname" className="form-control" minLength="2" maxLength="100" required value={form.surname} onChange={update} autoComplete="family-name" /></div>
    <div className="form-group"><label htmlFor="run">RUN</label><input id="run" name="run" className="form-control" placeholder="12.345.678-5" maxLength="12" required value={form.run} onChange={update} /></div>
    <div className="form-group"><label htmlFor="address">Dirección</label><input id="address" name="address" className="form-control" maxLength="200" required value={form.address} onChange={update} autoComplete="street-address" /></div>
    <div className="form-group"><label htmlFor="email">Correo electrónico</label><input id="email" name="email" type="email" className="form-control" required value={form.email} onChange={update} autoComplete="email" /></div>
    <div className="form-group"><label htmlFor="password">Contraseña</label><input id="password" name="password" type="password" className="form-control" minLength="8" maxLength="72" required value={form.password} onChange={update} autoComplete="new-password" /></div>
    <div className="form-group"><label htmlFor="confirm">Confirmar contraseña</label><input id="confirm" name="confirm" type="password" className="form-control" minLength="8" required value={form.confirm} onChange={update} autoComplete="new-password" /></div>
    <button type="submit" className="btn btn-primary btn-lg w-100">Crear mi cuenta</button></form><p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link></p><small className="muted-note">Tus datos se almacenan en la base de datos de la tienda.</small></section></main>;
}
