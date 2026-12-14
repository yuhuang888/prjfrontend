import { request } from './http'

export const getBranches = () => request('/api/branches')