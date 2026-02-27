import { Navigate, Route, Routes } from 'react-router-dom'
import AuthPage from './pages/auth.jsx'
import HomePage from './pages/home.jsx'
import RequireAuth from './auth/RequireAuth.jsx'
import EmployeeDashboard from "./employee/EmployeeDashboard";
import AddEmployee from './pages/AddEmployee'
import EmployeeProfile from './pages/EmployeeProfile.jsx'
import EmployeeDetailsForm from './pages/EmployeeDetailsForm.jsx'
import { EmployeeProvider } from './employee/EmployeeContext.jsx';

function App() {
  return (
    <EmployeeProvider>
      <Routes>
      <Route path="/" element={<Navigate to="/auth" replace />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/employees" element={<EmployeeDashboard/>}/>
      <Route path="/add-employee" element={<AddEmployee/>}/>
      <Route path="/add-employee/:empId" element={<AddEmployee/>}/>
      <Route
        path="/employee-details"
        element={
          <RequireAuth>
            <EmployeeDetailsForm />
          </RequireAuth>
        }
      />
      <Route
        path="/employee-profile/:empId"
        element={
          <RequireAuth>
            <EmployeeProfile />
          </RequireAuth>
        }
      />
      <Route
        path="/home"
        element={
          <RequireAuth>
            <HomePage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    </EmployeeProvider>
  )
}

export default App
