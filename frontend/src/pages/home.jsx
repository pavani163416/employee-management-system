import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useEmployees } from '../employee/EmployeeContext.jsx'
import { fetchOnboardingChecklist } from '../api/employeeProfileApi.js'
import '../styles/Home.css'


function HomePage() {
  const navigate = useNavigate()
  const location = useLocation();
  const { member, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const { employees, total, active, exited, reload } = useEmployees();
  const menuRef = useRef(null)

  // local UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('');
  const [selectedOnboardingEmp, setSelectedOnboardingEmp] = useState(null)
  const [onboardingSnapshot, setOnboardingSnapshot] = useState(null)
  const [onboardingLoading, setOnboardingLoading] = useState(false)
  const [onboardingError, setOnboardingError] = useState('')

  // update filter based on query string (allows deep linking and button clicks)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const status = params.get('status');
    if (status === 'Active' || status === 'Exited') {
      setStatusFilter(status);
    } else {
      setStatusFilter('All');
    }
  }, [location.search]);

  function editEmployee(emp) {
    navigate(`/add-employee/${emp.emp_id}`);
  }

  function viewProfile(emp) {
    navigate(`/employee-profile/${emp.emp_id}`);
  }

  async function viewOnboarding(emp) {
    setSelectedOnboardingEmp(emp)
    setOnboardingLoading(true)
    setOnboardingError('')
    try {
      const data = await fetchOnboardingChecklist(emp.emp_id)
      setOnboardingSnapshot(data || null)
      if (data?._routeMissing) {
        setOnboardingError('Onboarding API route is not active on backend. Restart Django server to enable this action.')
      }
    } catch (e) {
      setOnboardingSnapshot(null)
      setOnboardingError(e?.message || 'Unable to load onboarding checklist')
    } finally {
      setOnboardingLoading(false)
    }
  }

  async function deleteEmployee(emp) {
    if(!window.confirm(`Delete ${emp.first_name} ${emp.last_name}?`)) return;
    const base = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
    try {
      const res = await fetch(`${base}/api/employees/${emp.emp_id}`,{
        method:'DELETE'
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        alert(payload?.error || 'Failed to delete employee');
        return;
      }
      reload();
    } catch(e) { console.error(e); }
  }

  useEffect(() => {
    function onDocMouseDown(e) {
      if (!menuRef.current) return
      if (!menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', onDocMouseDown)
    return () => document.removeEventListener('mousedown', onDocMouseDown)
  }, [])

  async function onLogout() {
    await signOut()
    navigate('/auth')
  }

  useEffect(() => {
    reload();
  }, [reload]);

  return (
    <div className="home-shell">
      <div className="home-topbar">
        <div className="dropdown" ref={menuRef}>
          <button
            className="home-userbtn"
            type="button"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <i className="bi bi-person-circle" />
          </button>

          <ul
            className={`dropdown-menu dropdown-menu-end home-dropdown${menuOpen ? ' show' : ''}`}
          >
            <li className="px-3 pt-2 pb-1">
              <div className="home-userline">
                <i className="bi bi-person-circle" />
                <div>
                  <div className="home-username">{member?.name || '--'}</div>
                  <div className="home-userdetail">{member?.email || '--'}</div>
                  <div className="home-userdetail">{member?.phone || '--'}</div>
                </div>
              </div>
            </li>
            <li>
              <hr className="dropdown-divider" />
            </li>
            <li className="px-3 pb-3">
              <button className="btn btn-danger w-100" type="button" onClick={onLogout}>
                Logout
              </button>
            </li>
          </ul>
        </div>
      </div>

      <main className="home-center container-fluid" aria-live="polite">

  <h1 className="home-title">Employee Management Dashboard</h1>

  {/* search/filter row */}
  <div className="dashboard-filters d-flex flex-wrap gap-2 justify-content-center mb-4">
    <input
      type="text"
      className="form-control form-control-sm"
      placeholder="Search by ID or name..."
      value={searchQuery}
      onChange={e => setSearchQuery(e.target.value)}
      style={{minWidth:200}}
    />
    <select
      className="form-select form-select-sm"
      value={statusFilter}
      onChange={e => {
        const val = e.target.value;
        if (val === 'All') {
          navigate('/home');
        } else {
          navigate(`/home?status=${val}`);
        }
      }}
      style={{minWidth:120}}
    >
      <option>All</option>
      <option>Active</option>
      <option>Exited</option>
    </select>
    <select className="form-select form-select-sm" value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{minWidth:120}}>
      <option value="">Sort By</option>
      <option value="id">ID</option>
      <option value="name">Name</option>
      <option value="start_date">Start Date</option>
    </select>
  </div>
  <div className="home-stats" style={{marginTop:"20px", marginBottom:"30px"}}>
    <div className="stat text-center">
      <div className="display-5 fw-bold">{total}</div>
      <div>Total</div>
    </div>
    <div className="stat text-center">
      <div className="display-5 fw-bold text-success">{active}</div>
      <div>Active</div>
    </div>
    <div className="stat text-center">
      <div className="display-5 fw-bold text-warning">{exited}</div>
      <div>Exited</div>
    </div>
  </div>

  <div className="d-flex flex-wrap justify-content-center my-4">
    <button className="btn btn-primary m-2" onClick={()=>navigate('/add-employee')}>Add Employee</button>
    <button className="btn btn-info m-2" onClick={()=>navigate('/employee-details')}>Add Employee Details</button>
    <button
      className={`btn btn-success m-2${statusFilter === 'Active' ? ' active' : ''}`}
      onClick={() => navigate('/home?status=Active')}
    >
      Active Employees
    </button>
    <button
      className={`btn btn-warning m-2${statusFilter === 'Exited' ? ' active' : ''}`}
      onClick={() => navigate('/home?status=Exited')}
    >
      Exited Employees
    </button>
  </div>

  {/* list employees under buttons (table view) */}
  <div className="table-responsive mt-4">
    <table className="table table-striped employee-table">
      <thead className="table-light">
        <tr>
          <th>Emp ID</th>
          <th>Name</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {employees
          .filter(emp => {
            const q = searchQuery.toLowerCase();
            if (q && !(emp.emp_id.toString().includes(q) || (`${emp.first_name} ${emp.last_name}`).toLowerCase().includes(q))) {
              return false;
            }
            if (statusFilter === 'Active' && emp.end_date) return false;
            if (statusFilter === 'Exited' && !emp.end_date) return false;
            return true;
          })
          .sort((a,b)=>{
            if(sortBy==='id') return a.emp_id - b.emp_id;
            if(sortBy==='name') return (`${a.first_name} ${a.last_name}`).localeCompare(`${b.first_name} ${b.last_name}`);
            if(sortBy==='start_date') return (a.start_date||'').localeCompare(b.start_date||'');
            return 0;
          })
          .map(emp => (
            <tr key={emp.emp_id}>
              <td>{emp.emp_id}</td>
              <td>{emp.first_name} {emp.last_name}</td>
              <td>{emp.start_date || 'N/A'}</td>
              <td>{emp.end_date || '-'}</td>
              <td>
                {emp.end_date ? <span className="badge bg-warning text-dark">Exited</span> : <span className="badge bg-success">Active</span>}
              </td>
              <td>
                <button className="btn btn-sm btn-outline-secondary me-1" onClick={()=>viewProfile(emp)}>Profile</button>
                <button className="btn btn-sm btn-outline-info me-1" onClick={()=>viewOnboarding(emp)}>Onboarding</button>
                <button className="btn btn-sm btn-primary me-1" onClick={()=>editEmployee(emp)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={()=>deleteEmployee(emp)}>Delete</button>
              </td>
            </tr>
          ))}
      </tbody>
    </table>
  </div>

  {selectedOnboardingEmp ? (
    <div className="onboarding-snapshot mt-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h5 className="mb-0">
          Onboarding Checklist - {selectedOnboardingEmp.first_name} {selectedOnboardingEmp.last_name} (ID: {selectedOnboardingEmp.emp_id})
        </h5>
        <button
          className="btn btn-sm btn-outline-secondary"
          onClick={() => {
            setSelectedOnboardingEmp(null)
            setOnboardingSnapshot(null)
            setOnboardingError('')
          }}
        >
          Close
        </button>
      </div>

      {onboardingLoading ? <div>Loading onboarding checklist...</div> : null}
      {onboardingError ? <div className="text-danger">{onboardingError}</div> : null}

      {!onboardingLoading && !onboardingError && onboardingSnapshot ? (
        <>
          <div className="small text-muted mb-2">
            Completion: <strong>{onboardingSnapshot.completion_percentage ?? 0}%</strong>
          </div>
          <div className="snapshot-progress mb-3">
            <div
              className="snapshot-progress-fill"
              style={{ width: `${onboardingSnapshot.completion_percentage ?? 0}%` }}
            />
          </div>
          <div className="snapshot-grid">
            {[
              ['pan_submitted', 'PAN Submitted'],
              ['aadhaar_submitted', 'Aadhaar Submitted'],
              ['bank_details_submitted', 'Bank Details Submitted'],
              ['offer_letter_signed', 'Offer Letter Signed'],
              ['certificates_submitted', 'Certificates Submitted'],
            ].map(([key, label]) => (
              <div className="snapshot-item" key={key}>
                <span>{label}</span>
                <span className={`badge ${onboardingSnapshot[key] ? 'bg-success' : 'bg-secondary'}`}>
                  {onboardingSnapshot[key] ? 'Done' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  ) : null}
</main>
    </div>
  )
}

export default HomePage
