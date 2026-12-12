import { request } from './http.js'

export function getMyOffers() {
  return request('/api/offers/my')
}

export function createOffer(data) {
  return request('/api/offers', { method: 'POST', json: data })
}
