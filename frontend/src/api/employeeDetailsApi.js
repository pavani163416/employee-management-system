import axios from 'axios'
import { getAuthToken } from '../auth/tokenStorage.js'

function client() {
  const base = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'
  const token = getAuthToken()
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  return axios.create({ baseURL: base, withCredentials: true, headers })
}

export async function fetchEmployeesForDropdown() {
  const res = await client().get('/api/employees/')
  return Array.isArray(res.data) ? res.data : []
}

export async function saveBankDetails(payload) {
  const res = await client().post('/api/bankdetails/', payload)
  return res.data
}

export async function saveComplianceDetails(payload) {
  const res = await client().post('/api/compliancedetails/', payload)
  return res.data
}

export async function saveCTCDetails(payload) {
  const res = await client().post('/api/ctcdetails/', payload)
  return res.data
}
