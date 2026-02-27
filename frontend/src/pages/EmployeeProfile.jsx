import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CTCTimeline from '../components/CTCTimeline.jsx'
import {
  fetchEmployeeProfile,
  fetchOnboardingChecklist,
  updateOnboardingChecklist,
} from '../api/employeeProfileApi.js'
import '../styles/EmployeeProfile.css'

function FieldRow({ label, value }) {
  return (
    <div className="profile-field-row">
      <span className="profile-field-label">{label}</span>
      <span className={`profile-field-value${value ? '' : ' is-missing'}`}>{value || 'Data not available'}</span>
    </div>
  )
}

function EmployeeProfile() {
  const { empId } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState(null)
  const [onboarding, setOnboarding] = useState(null)
  const [onboardingLoading, setOnboardingLoading] = useState(true)
  const [onboardingSavingKey, setOnboardingSavingKey] = useState('')
  const [onboardingError, setOnboardingError] = useState('')

  async function loadProfile() {
    setLoading(true)
    setError('')
    setOnboardingLoading(true)
    setOnboardingError('')
    try {
      const data = await fetchEmployeeProfile(empId)
      const sortedHistory = [...(data.ctcHistory || [])].sort((a, b) => {
        const left = a?.date || ''
        const right = b?.date || ''
        return left.localeCompare(right)
      })
      setProfile({ ...data, ctcHistory: sortedHistory })
    } catch (err) {
      if (err?.status === 404) {
        setError('Employee not found')
      } else if (err?.status === 401) {
        setError('Session expired. Please login again.')
      } else {
        setError(err.message || 'Unable to load employee profile')
      }
    } finally {
      setLoading(false)
    }

    try {
      const onboardingData = await fetchOnboardingChecklist(empId)
      setOnboarding(onboardingData)
      if (onboardingData?._routeMissing) {
        setOnboardingError('Onboarding API route is not active on backend. Restart Django server to enable save.')
      }
    } catch (err) {
      setOnboarding(null)
      setOnboardingError(err?.message || 'Unable to load onboarding checklist')
    } finally {
      setOnboardingLoading(false)
    }
  }

  async function handleOnboardingToggle(fieldKey, checked) {
    if (!onboarding) {
      return
    }
    setOnboardingError('')
    setOnboardingSavingKey(fieldKey)

    const previous = onboarding
    const optimistic = { ...onboarding, [fieldKey]: checked }
    setOnboarding(optimistic)
    try {
      const updated = await updateOnboardingChecklist(empId, { [fieldKey]: checked })
      setOnboarding(updated)
    } catch (err) {
      setOnboarding(previous)
      if (err?.status === 404) {
        setOnboardingError('Onboarding API route is not active on backend. Restart Django server and try again.')
      } else {
        setOnboardingError(err?.message || 'Unable to update onboarding checklist')
      }
    } finally {
      setOnboardingSavingKey('')
    }
  }

  useEffect(() => {
    loadProfile()
  }, [empId])

  if (loading) {
    return (
      <div className="employee-profile-shell">
        <div className="profile-loader">
          <div className="spinner-border text-primary" role="status" />
          <span>Loading employee profile...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="employee-profile-shell">
        <div className="profile-error-box">
          <div>{error}</div>
          <div className="d-flex gap-2 mt-3">
            <button className="btn btn-outline-danger" onClick={loadProfile}>Retry</button>
            <button className="btn btn-secondary" onClick={() => navigate('/home')}>Back to Dashboard</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="employee-profile-shell">
      <div className="profile-header">
        <div>
          <h1>{profile.personal?.fullName || `Employee #${empId}`}</h1>
          <p>Unified Employee Profile - Employee ID: {profile.personal?.empId || empId}</p>
        </div>
        <button className="btn btn-outline-primary" onClick={() => navigate('/home')}>Back</button>
      </div>

      <div className="profile-grid">
        <section className="profile-card">
          <h2>Personal Details</h2>
          <FieldRow label="Full Name" value={profile.personal?.fullName} />
          <FieldRow label="Employee ID" value={profile.personal?.empId} />
          <FieldRow label="Join Date" value={profile.personal?.joinDate} />
          <FieldRow label="Exit Date" value={profile.personal?.endDate} />
          <div className="profile-field-row">
            <span className="profile-field-label">Status</span>
            <span>
              {profile.personal?.status ? (
                <span className={`badge ${String(profile.personal.status).toLowerCase() === 'active' ? 'bg-success' : 'bg-danger'}`}>
                  {profile.personal.status}
                </span>
              ) : (
                <span className="profile-field-value is-missing">Data not available</span>
              )}
            </span>
          </div>
        </section>

        <section className="profile-card">
          <h2>Bank Details</h2>
          <FieldRow label="Bank Name" value={profile.bank?.bankName} />
          <FieldRow label="Account Number" value={profile.bank?.accountNumber} />
          <FieldRow label="IFSC" value={profile.bank?.ifsc} />
          <FieldRow label="Branch" value={profile.bank?.branch} />
        </section>

        <section className="profile-card">
          <h2>Compliance IDs</h2>
          <FieldRow label="PAN" value={profile.compliance?.pan} />
          <FieldRow label="Aadhaar" value={profile.compliance?.aadhaar} />
          <FieldRow label="UAN" value={profile.compliance?.uan} />
          <FieldRow label="PF Number" value={profile.compliance?.pf} />
        </section>
      </div>

      <section className="profile-card profile-timeline-card">
        <h2>CTC Timeline</h2>
        <CTCTimeline items={profile.ctcHistory} />
      </section>

      <section className="profile-card profile-onboarding-card">
        <h2>Onboarding Checklist</h2>
        {onboardingLoading ? (
          <p className="profile-empty-timeline">Loading onboarding checklist...</p>
        ) : (
          <>
            <div className="onboarding-progress-line">
              Onboarding Progress: <strong>{onboarding?.completion_percentage ?? 0}%</strong>
            </div>
            <div className="onboarding-progress-track" role="progressbar" aria-valuenow={onboarding?.completion_percentage ?? 0} aria-valuemin="0" aria-valuemax="100">
              <div
                className="onboarding-progress-fill"
                style={{ width: `${onboarding?.completion_percentage ?? 0}%` }}
              />
            </div>
            <div className="onboarding-grid">
              {[
                ['pan_submitted', 'PAN Submitted'],
                ['aadhaar_submitted', 'Aadhaar Submitted'],
                ['bank_details_submitted', 'Bank Details Submitted'],
                ['offer_letter_signed', 'Offer Letter Signed'],
                ['certificates_submitted', 'Certificates Submitted'],
              ].map(([key, label]) => (
                <label className="onboarding-item" key={key}>
                  <input
                    type="checkbox"
                    checked={Boolean(onboarding?.[key])}
                    onChange={(event) => handleOnboardingToggle(key, event.target.checked)}
                    disabled={onboardingSavingKey === key || Boolean(onboarding?._routeMissing)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {onboardingError ? <div className="onboarding-error">{onboardingError}</div> : null}
          </>
        )}
      </section>
    </div>
  )
}

export default EmployeeProfile
