import { check } from 'k6';
import { api, jsonSeguro } from '../helpers/http.js';
import { usuariosCadastrados } from '../helpers/metricas.js';

export function cadastrarUsuario(usuario) {
  const res = api.post('/auth/register', usuario, 'POST /auth/register');
  const ok = check(res, {
    'cadastro: status 201': (r) => r.status === 201,
    'cadastro: retorna o e-mail cadastrado': (r) => jsonSeguro(r, 'user.email') === usuario.email,
  });
  if (ok) usuariosCadastrados.add(1);
  return res;
}

// Faz login e devolve o token JWT, que será reaproveitado nas próximas requests
export function login(email, password) {
  const res = api.post('/auth/login', { email, password }, 'POST /auth/login');
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: retorna token': (r) => !!jsonSeguro(r, 'token'),
  });
  return jsonSeguro(res, 'token');
}

export function usuarioAutenticado(token) {
  const res = api.get('/auth/me', 'GET /auth/me', token);
  check(res, { 'auth/me: status 200': (r) => r.status === 200 });
  return res;
}
