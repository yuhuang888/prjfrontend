import { request } from './http.js'

export function getMyOffers() {
  return request('/api/offers/my')
}

export function createOffer(data) {
  return request('/api/offers', { method: 'POST', json: data })
}

export function cancelOffer(id) {
  return request(`/api/offers/${id}/cancel`, { method: 'POST' })
}
