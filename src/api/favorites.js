import { request } from './http.js'

// 查詢
export function getFavorites() {
    return request('/api/UserFavorites')
}

// 刪除
export function removeFavorite(carId) {
    return request(`/api/UserFavorites/${carId}`, {
        method: 'DELETE',
    })
}

// 加入收藏
export function addFavorite(carId) {
    return request('/api/UserFavorites', {
        method: 'POST',
        json: { carId },
    })
}