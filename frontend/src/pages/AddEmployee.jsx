import React, {useState, useEffect} from "react";
import {useParams, useNavigate} from 'react-router-dom';
import '../styles/AddEmployee.css';
import { useEmployees } from '../employee/EmployeeContext.jsx';

function AddEmployee(){

const {empId} = useParams();
const navigate = useNavigate();
const isEditing = !!empId;

const [firstName,setFirstName]=useState("");
const [middleName,setMiddleName]=useState("");
const [lastName,setLastName]=useState("");
const [joinDate,setJoinDate]=useState("");
const [exitDate,setExitDate]=useState("");

// no stats on this page (displayed on home dashboard)

const { reload, employees } = useEmployees();

// Pre-fill form if editing
useEffect(() => {
  if(isEditing && employees.length > 0) {
    const emp = employees.find(e => e.emp_id === parseInt(empId));
    if(emp) {
      setFirstName(emp.first_name || "");
      setMiddleName(emp.middle_name || "");
      setLastName(emp.last_name || "");
      setJoinDate(emp.start_date || "");
      setExitDate(emp.end_date || "");
    }
  }
}, [isEditing, empId, employees]);

const saveEmployee = async () => {
    // use Vite env variable for backend base URL if provided; fall back to localhost:8000
    const base = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
    const url = isEditing ? `${base}/api/employees/${empId}` : `${base}/api/employees`;
    const method = isEditing ? "PUT" : "POST";
    
    const res = await fetch(url,{
        method:method,
        headers:{"Content-Type":"application/json"},
        credentials:"include",
        body:JSON.stringify({
            firstName:firstName,
            middleName:middleName,
            lastName:lastName,
            joiningDate:joinDate,
            endDate:exitDate,
            status:"Active",
        })
    });

if(res.ok){
  alert(isEditing ? "Employee Updated Successfully" : "Employee Added Successfully");
  // refresh global list immediately
  reload();
  // navigate back to home
  navigate('/home');
}else{
  alert(isEditing ? "Failed to update employee" : "Failed to add employee");
}

}

// no stats helper needed on this page


return(
<div className="add-employee-shell" style={{padding:"40px 0"}}>
  <div className="add-employee-card">

<h2 className="add-employee-header">{isEditing ? 'Edit Employee' : 'Add Employee'}</h2>

<input className="form-control mb-3"
placeholder="First Name"
value={firstName}
onChange={(e)=>setFirstName(e.target.value)} />

<input className="form-control mb-3"
placeholder="Middle Name"
value={middleName}
onChange={(e)=>setMiddleName(e.target.value)} />

<input className="form-control mb-3"
placeholder="Last Name"
value={lastName}
onChange={(e)=>setLastName(e.target.value)} />

<input className="form-control mb-3"
type="date"
value={joinDate}
onChange={(e)=>setJoinDate(e.target.value)} />

<input className="form-control mb-3"
type="date"
placeholder="Exit Date"
value={exitDate}
onChange={(e)=>setExitDate(e.target.value)}
/>
<button className="btn btn-primary w-100" onClick={saveEmployee}>
{isEditing ? 'Update Employee' : 'Save Employee'}
</button>

  </div>
</div>
);
}

export default AddEmployee;