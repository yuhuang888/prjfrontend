import { request } from './http'

export const getMyOrders = () => request('/api/orders/my-orders')
export const getOrder = (id) => request(`/api/orders/${id}`)

export const createOrder = (carId, expectedAmount) =>
  request('/api/orders', { method: 'POST', json: { carId, expectedAmount, requireSandbox: true } })

export const resumePayment = (id) =>
  request(`/api/orders/${id}/checkout`, { method: 'POST' })

export const refreshPayment = (id) =>
  request(`/api/orders/${id}/refresh`, { method: 'POST' })

// 僅限管理員
export const updatePaymentStatus = (id, paymentStatus) =>
  request(`/api/orders/${id}/payment-status`, {
    method: 'PUT',
    json: { paymentStatus },
  })
