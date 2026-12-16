import { request } from './http.js'

export function getMyTradeIns() {
  return request('/api/tradeinrequests/my')
}

export async function uploadTradeInImage(file) {
  const formData = new FormData()
  formData.append('upload', file)
  const result = await request('/api/posts/images', { method: 'POST', body: formData })
  if (!result?.url) throw new Error('圖片上傳成功，但後端未回傳圖片網址。')
  return result.url
}

export async function createTradeIn(data, files = []) {
  const imageUrls = []
  for (const file of files) {
    imageUrls.push(await uploadTradeInImage(file))
  }
  return request('/api/tradeinrequests', {
    method: 'POST',
    json: { ...data, imageUrls },
  })
}

export async function updateTradeIn(id, data, files = []) {
  const uploadedUrls = []
  for (const file of files) {
    uploadedUrls.push(await uploadTradeInImage(file))
  }
  const { imageUrls: existingUrls = [], ...payload } = data
  return request(`/api/tradeinrequests/${id}`, {
    method: 'PUT',
    json: { ...payload, imageUrls: [...existingUrls, ...uploadedUrls] },
  })
}

export function cancelTradeIn(id) {
  return request(`/api/tradeinrequests/${id}`, { method: 'DELETE' })
}
