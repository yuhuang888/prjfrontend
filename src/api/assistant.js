// 小助手 API（對應後端 Controllers/AssistantController.cs）
// 不需登入；後端限制每個 IP 每分鐘 10 次，超過回 429
import { request } from './http'

/**
 * 問小助手
 * @param {string} question 最多 200 字
 * @returns {Promise<{ answer: string, sources: { number: number, title: string, url: string | null, sourceType: string }[] }>}
 */
export const askAssistant = (question) =>
  request('/api/assistant/ask', { method: 'POST', json: { question } })
