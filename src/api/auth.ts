import axios from 'axios'

const API_BASE = 'http://localhost:3001'

export interface AdminAuthResponse {
	token: string
	admin: { id: number; email: string; name: string; role: string }
}

export async function adminRegister(email: string, name: string, password: string) {
	const res = await axios.post(`${API_BASE}/api/admin/register`, { email, name, password })
	return res.data
}

export async function adminLogin(email: string, password: string): Promise<AdminAuthResponse> {
	const res = await axios.post(`${API_BASE}/api/admin/login`, { email, password })
	return res.data as AdminAuthResponse
}



