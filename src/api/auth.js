// 會員資料的API

import { request } from './http.js'

const usersApi = '/api/UsersJwt'

export function login(data) {
  return request(`${usersApi}/login`, { method: 'POST', json: data })
}

export function verifyGoogleCredential(credential) {
  return request(`${usersApi}/google`, {
    method: 'POST',
    json: { credential },
  })
}

export function register(data) {
  return request(usersApi, { method: 'POST', json: data })
}

export function getProfile() {
  return request(`${usersApi}/me`, { method: 'GET' })
}

export function completeProfile(data) {
  return request(`${usersApi}/complete-profile`, { method: 'PUT', json: data })
}

export function updateProfile(data) {
  return request(`${usersApi}/Edit`, {
    method: 'PUT',
    json: data,
  })
}

export function forgotPassword(email) {
  return request(`/api/UserPwReset/forgot-password`, {
    method: 'POST',
    json: { email },
  })
}

export function resetPassword(data) {
  return request(`/api/UserPwReset/reset-password`, {
    method: 'POST',
    json: data,
  })
}