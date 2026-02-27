import React from "react";
import { useNavigate } from "react-router-dom";
import '../styles/Home.css'; // reuse same font and spacing
import { useEmployees } from './EmployeeContext.jsx';

function EmployeeDashboard() {
  const navigate = useNavigate();
  const { employees, total, active, exited, reload } = useEmployees();

  async function updateEmployee(emp) {
    const first = window.prompt('First name', emp.first_name);
    if (first === null) return; // cancelled
    const last = window.prompt('Last name', emp.last_name);
    if (last === null) return;
    const middle = window.prompt('Middle name', emp.middle_name||'');
    if (middle === null) return;
    const start = window.prompt('Start date (YYYY-MM-DD)', emp.start_date||'');
    if (start === null) return;
    const end = window.prompt('End date (YYYY-MM-DD or blank)', emp.end_date||'');
    if (end === null) return;
    const base = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
    await fetch(`${base}/api/employees/${emp.emp_id}`,{
      method:'PUT',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        firstName:first,
        lastName:last,
        middleName:middle,
        joiningDate:start,
        endDate:end || null,
      })
    });
    reload();
  }

  async function deleteEmployee(emp) {
    if(!window.confirm(`Delete ${emp.first_name} ${emp.last_name}?`)) return;
    const base = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
    await fetch(`${base}/api/employees/${emp.emp_id}`,{
      method:'DELETE'
    });
    reload();
  }

  return (
    <div className="home-center container-fluid" style={{padding:"40px"}}>
      <div className="home-stats" style={{marginBottom:30}}>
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
      <div className="d-flex flex-column align-items-center mb-4">
        <button className="btn btn-primary w-75 my-2" onClick={()=>navigate("/add-employee")}>Add Employee</button>
        <button className="btn btn-success w-75 my-2" onClick={()=>navigate("/active-employees")}>Active Employees</button>
        <button className="btn btn-warning w-75 my-2" onClick={()=>navigate("/exited-employees")}>Exited Employees</button>
      </div>
      <div className="row g-3 w-100 justify-content-center">
        {employees.map(emp => (
          <div className="col-12 col-sm-6 col-md-4" key={emp.emp_id}>
            <div className="card h-100">
              <div className="card-body">
                <h5 className="card-title">{emp.first_name} {emp.last_name}</h5>
                {emp.middle_name && <p className="card-text">{emp.middle_name}</p>}
                <p className="card-text"><small className="text-muted">Joined: {emp.start_date || 'N/A'}</small></p>
                {emp.end_date && <p className="card-text"><small className="text-warning">Exited: {emp.end_date}</small></p>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default EmployeeDashboard;