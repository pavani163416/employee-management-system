import React, {useState} from "react";

function AddEmployee(){

const [firstName,setFirstName]=useState("");
const [middleName,setMiddleName]=useState("");
const [lastName,setLastName]=useState("");
const [joinDate,setJoinDate]=useState("");

const saveEmployee = async () => {

await fetch("http://localhost:3000/api/employees",{
method:"POST",
headers:{"Content-Type":"application/json"},
credentials:"include",
body:JSON.stringify({
first_name:firstName,
middle_name:middleName,
last_name:lastName,
join_date:joinDate
})
});

alert("Employee Added Successfully");
}

return(
<div style={{padding:"30px"}}>
<h2>Add Employee</h2>

<input placeholder="First Name" onChange={(e)=>setFirstName(e.target.value)} /><br/><br/>
<input placeholder="Middle Name" onChange={(e)=>setMiddleName(e.target.value)} /><br/><br/>
<input placeholder="Last Name" onChange={(e)=>setLastName(e.target.value)} /><br/><br/>
<input type="date" onChange={(e)=>setJoinDate(e.target.value)} /><br/><br/>

<button onClick={saveEmployee}>Save</button>

</div>
);
}

export default AddEmployee;