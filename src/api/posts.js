// 論壇 API（對應後端 Controllers/PostController.cs）
// 瀏覽不需登入；發文、編輯、刪除、留言需登入，由 http.js 在請求中附上 JWT，
// 後端依 JWT 判斷目前會員，因此不傳送會員 Id。
import { request } from './http'

// 需登入的請求：後端回傳 401（未登入或 JWT 過期）時改為提示重新登入
async function authRequest(url, options) {
  try {
    return await request(url, options)
  } catch (e) {
    if (e.status === 401) e.message = '登入已過期，請重新登入'
    throw e
  }
}

/**
 * 文章列表
 * @param {{ keyword?: string, carId?: number, brand?: string, category?: string, sort?: 'newest' | 'comments', page?: number, pageSize?: number }} query
 * @returns {Promise<{ items: import('@/types').PostListItem[], page: number, pageSize: number, totalCount: number }>}
 */
export const getPosts = (query = {}) => request('/api/posts', { query })

/** 論壇品牌篩選的選項 @returns {Promise<string[]>} */
export const getPostBrands = () => request('/api/posts/brands')

/** 文章詳情＋兩層留言，找不到時丟出 status 404 的 ApiError @returns {Promise<import('@/types').PostDetail>} */
export const getPost = (postId) => request(`/api/posts/${postId}`)

/** 某位會員的文章（會員中心「我的文章」） */
export const getUserPosts = (userId, { page = 1, pageSize = 20 } = {}) =>
  request(`/api/users/${userId}/posts`, { query: { page, pageSize } })

/**
 * 發文，回傳新文章的 Id
 * @param {{ carId: number, title: string, content: string, category: string }} data
 * @returns {Promise<number>}
 */
export const createPost = (data) => authRequest('/api/posts', { method: 'POST', json: data })

/** 編輯文章（限作者本人） */
export const updatePost = (postId, data) => authRequest(`/api/posts/${postId}`, { method: 'PUT', json: data })

/** 刪除文章，連同所有留言（限作者本人） */
export const deletePost = (postId) => authRequest(`/api/posts/${postId}`, { method: 'DELETE' })

/**
 * 留言或回覆，回傳新留言的 Id
 * @param {{ content: string, parentId?: number | null }} data
 * @returns {Promise<number>}
 */
export const createComment = (postId, data) => authRequest(`/api/posts/${postId}/comments`, { method: 'POST', json: data })

/** 編輯留言，只能改內容（限留言者本人） */
export const updateComment = (postId, commentId, data) =>
  authRequest(`/api/posts/${postId}/comments/${commentId}`, { method: 'PUT', json: data })

/** 刪除留言，連同回覆（限留言者本人） */
export const deleteComment = (postId, commentId) =>
  authRequest(`/api/posts/${postId}/comments/${commentId}`, { method: 'DELETE' })

/** CKEditor 上傳圖片的網址（表單欄位名稱固定是 upload，需登入） */
export const POST_IMAGE_UPLOAD_URL = '/api/posts/images'
