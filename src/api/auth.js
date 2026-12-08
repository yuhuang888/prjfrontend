// 會員資料的API

import { request } from './http.js'

export function login(data) {
  return request('/api/Users/login', { method: 'POST', json: data })
}

export function register(data) {
  return request('/api/Users', { method: 'POST', json: data })
}

export function getProfile(id) {
  return request(`/api/Users/${id}`, { method: 'GET' })
}

export function updateProfile(id, data) {
  return request(`/api/Users/${id}`, {
    method: 'PUT',
    json: data,
  })
}

export function forgotPassword(email) {
  return request('/api/UserPwReset/forgot-password', {
    method: 'POST',
    json: { email },
  })
}

export function resetPassword(data) {
  return request('/api/UserPwReset/reset-password', {
    method: 'POST',
    json: data,
  })
}