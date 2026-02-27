import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  fetchEmployeesForDropdown,
  saveBankDetails,
  saveComplianceDetails,
  saveCTCDetails,
} from '../api/employeeDetailsApi.js'
import '../styles/AddEmployee.css'

function EmployeeDetailsForm() {
  const navigate = useNavigate()
  const [employees, setEmployees] = useState([])
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [loading, setLoading] = useState(true)

  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifsc, setIfsc] = useState('')

  const [pan, setPan] = useState('')
  const [aadhaar, setAadhaar] = useState('')
  const [uan, setUan] = useState('')
  const [pf, setPf] = useState('')

  const [ctcAmount, setCtcAmount] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    async function loadEmployees() {
      setLoading(true)
      try {
        const list = await fetchEmployeesForDropdown()
        setEmployees(list)
      } catch (err) {
        console.error(err)
        alert('Unable to load employees')
      } finally {
        setLoading(false)
      }
    }
    loadEmployees()
  }, [])

  function requireEmployee() {
    if (!selectedEmployeeId) {
      alert('Please select employee')
      return false
    }
    return true
  }

  async function onSaveBank() {
    if (!requireEmployee()) return
    try {
      await saveBankDetails({
        employee: Number(selectedEmployeeId),
        bank_name: bankName,
        account_number: accountNumber,
        ifsc,
      })
      alert('Bank details saved')
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to save bank details')
    }
  }

  async function onSaveCompliance() {
    if (!requireEmployee()) return
    try {
      await saveComplianceDetails({
        employee: Number(selectedEmployeeId),
        pan,
        aadhaar,
        uan,
        pf,
      })
      alert('Compliance details saved')
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to save compliance details')
    }
  }

  async function onSaveCTC() {
    if (!requireEmployee()) return
    try {
      await saveCTCDetails({
        employee: Number(selectedEmployeeId),
        ctc_amount: ctcAmount,
        effective_from: effectiveFrom,
        note,
      })
      alert('CTC details saved')
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to save CTC details')
    }
  }

  return (
    <div className="add-employee-shell" style={{ padding: '40px 0' }}>
      <div className="add-employee-card">
        <h2 className="add-employee-header">Employee Details Entry</h2>

        {loading ? (
          <div>Loading employees...</div>
        ) : (
          <select
            className="form-select mb-3"
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
          >
            <option value="">Select Employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.id} - {emp.first_name} {emp.last_name}
              </option>
            ))}
          </select>
        )}

        <h5>Bank Details</h5>
        <input className="form-control mb-2" placeholder="Bank Name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
        <input className="form-control mb-2" placeholder="Account Number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
        <input className="form-control mb-3" placeholder="IFSC" value={ifsc} onChange={(e) => setIfsc(e.target.value)} />
        <button className="btn btn-primary w-100 mb-3" onClick={onSaveBank}>Save Bank Details</button>

        <h5>Compliance Details</h5>
        <input className="form-control mb-2" placeholder="PAN" value={pan} onChange={(e) => setPan(e.target.value)} />
        <input className="form-control mb-2" placeholder="Aadhaar" value={aadhaar} onChange={(e) => setAadhaar(e.target.value)} />
        <input className="form-control mb-2" placeholder="UAN" value={uan} onChange={(e) => setUan(e.target.value)} />
        <input className="form-control mb-3" placeholder="PF Number" value={pf} onChange={(e) => setPf(e.target.value)} />
        <button className="btn btn-primary w-100 mb-3" onClick={onSaveCompliance}>Save Compliance Details</button>

        <h5>CTC Details</h5>
        <input className="form-control mb-2" placeholder="CTC Amount" value={ctcAmount} onChange={(e) => setCtcAmount(e.target.value)} />
        <input className="form-control mb-2" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
        <textarea className="form-control mb-3" placeholder="Note" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn btn-primary w-100 mb-3" onClick={onSaveCTC}>Save CTC Details</button>

        <button className="btn btn-secondary w-100" onClick={() => navigate('/home')}>Back</button>
      </div>
    </div>
  )
}

export default EmployeeDetailsForm
