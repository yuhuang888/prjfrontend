// 論壇 API（對應後端 Controllers/PostController.cs）
// 目前後端沒有登入機制，需要會員的動作由前端帶 userId；之後改 JWT 時把 userId 參數拿掉
import { request } from './http'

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
 * @param {{ userId: number, carId: number, title: string, content: string, category: string }} data
 * @returns {Promise<number>}
 */
export const createPost = (data) => request('/api/posts', { method: 'POST', json: data })

/** 編輯文章（userId 必須是作者） */
export const updatePost = (postId, data) => request(`/api/posts/${postId}`, { method: 'PUT', json: data })

/** 刪除文章，連同所有留言（userId 必須是作者） */
export const deletePost = (postId, userId) => request(`/api/posts/${postId}`, { method: 'DELETE', query: { userId } })

/**
 * 留言或回覆，回傳新留言的 Id
 * @param {{ userId: number, content: string, parentId?: number | null }} data
 * @returns {Promise<number>}
 */
export const createComment = (postId, data) => request(`/api/posts/${postId}/comments`, { method: 'POST', json: data })

/** 編輯留言，只能改內容（userId 必須是留言者） */
export const updateComment = (postId, commentId, data) =>
  request(`/api/posts/${postId}/comments/${commentId}`, { method: 'PUT', json: data })

/** 刪除留言，連同回覆（userId 必須是留言者） */
export const deleteComment = (postId, commentId, userId) =>
  request(`/api/posts/${postId}/comments/${commentId}`, { method: 'DELETE', query: { userId } })

/** CKEditor 上傳圖片的網址（表單欄位名稱固定是 upload） */
export const POST_IMAGE_UPLOAD_URL = '/api/posts/images'
