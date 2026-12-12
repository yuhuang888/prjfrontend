import { request } from './http.js'

export function getMyOrders() {
  return request('/api/orders/my')
}
