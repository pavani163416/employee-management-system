import axios from 'axios'
import { getAuthToken } from '../auth/tokenStorage.js'

function getBaseAndHeaders() {
  const base = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'
  const token = getAuthToken()
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  return { base, headers }
}

function getCandidateBases() {
  const primary = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'
  const secondary = import.meta.env.VITE_API_BASE || ''
  return [primary, secondary].filter(Boolean)
}

export async function fetchEmployeeProfile(empId) {
  const { base, headers } = getBaseAndHeaders()

  try {
    const res = await axios.get(`${base}/api/employee/profile/${empId}/`, {
      withCredentials: true,
      headers,
    })
    return res.data
  } catch (err) {
    const status = err?.response?.status
    const message = err?.response?.data?.error || err?.message || 'Unable to load employee profile'
    const wrapped = new Error(message)
    wrapped.status = status
    throw wrapped
  }
}

export async function fetchOnboardingChecklist(empId) {
  const { headers } = getBaseAndHeaders()
  const endpoints = [
    (base) => `${base}/api/employees/${empId}/onboarding/`,
    (base) => `${base}/api/employees/${empId}/onboarding`,
    (base) => `${base}/api/employee/profile/${empId}/onboarding/`,
    (base) => `${base}/api/employee/profile/${empId}/onboarding`,
  ]

  let lastError
  for (const base of getCandidateBases()) {
    for (const endpointBuilder of endpoints) {
      try {
        const res = await axios.get(endpointBuilder(base), {
          withCredentials: true,
          headers,
        })
        return res.data
      } catch (err) {
        const status = err?.response?.status
        if (status && status !== 404) {
          const message = err?.response?.data?.error || err?.message || 'Unable to load onboarding checklist'
          const wrapped = new Error(message)
          wrapped.status = status
          throw wrapped
        }
        lastError = err
      }
    }
  }

  const status = lastError?.response?.status
  if (status === 404) {
    // Graceful fallback when backend route is temporarily unavailable.
    return {
      employee: Number(empId),
      pan_submitted: false,
      aadhaar_submitted: false,
      bank_details_submitted: false,
      offer_letter_signed: false,
      certificates_submitted: false,
      completion_percentage: 0,
      _routeMissing: true,
    }
  }
  const message = lastError?.response?.data?.error || lastError?.message || 'Unable to load onboarding checklist'
  const wrapped = new Error(message)
  wrapped.status = status
  throw wrapped
}

export async function updateOnboardingChecklist(empId, payload) {
  const { headers } = getBaseAndHeaders()
  const endpoints = [
    (base) => `${base}/api/employees/${empId}/onboarding/`,
    (base) => `${base}/api/employees/${empId}/onboarding`,
    (base) => `${base}/api/employee/profile/${empId}/onboarding/`,
    (base) => `${base}/api/employee/profile/${empId}/onboarding`,
  ]

  let lastError
  for (const base of getCandidateBases()) {
    for (const endpointBuilder of endpoints) {
      try {
        const res = await axios.put(endpointBuilder(base), payload, {
          withCredentials: true,
          headers,
        })
        return res.data
      } catch (err) {
        const status = err?.response?.status
        if (status && status !== 404) {
          const message = err?.response?.data?.error || err?.message || 'Unable to update onboarding checklist'
          const wrapped = new Error(message)
          wrapped.status = status
          throw wrapped
        }
        lastError = err
      }
    }
  }

  const status = lastError?.response?.status
  const message = lastError?.response?.data?.error || lastError?.message || 'Unable to update onboarding checklist'
  const wrapped = new Error(message)
  wrapped.status = status
  throw wrapped
}
