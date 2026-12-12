import { request } from './http.js'

export function getMyReservations() {
  return request('/api/reservations/my')
}

export function createReservation(data) {
  return request('/api/reservations', { method: 'POST', json: data })
}

export function cancelReservation(id) {
  return request(`/api/reservations/${id}/cancel`, { method: 'PUT' })
}
