import React, { createContext, useContext, useState, useEffect } from 'react';

const EmployeeContext = createContext(null);

export function useEmployees() {
  const ctx = useContext(EmployeeContext);
  if (!ctx) throw new Error('useEmployees must be used within EmployeeProvider');
  return ctx;
}

export function EmployeeProvider({ children }) {
  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);
  const [active, setActive] = useState(0);
  const [exited, setExited] = useState(0);

  async function loadEmployees() {
    try {
      const base = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
      const r = await fetch(`${base}/api/employees`);
      if (!r.ok) return;
      const data = await r.json();
      const list = data.employees || [];
      setEmployees(list);
      setTotal(list.length);
      const act = list.filter(e => !e.end_date).length;
      setActive(act);
      setExited(list.length - act);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadEmployees();
    const id = setInterval(loadEmployees, 5000);
    return () => clearInterval(id);
  }, []);

  const value = {
    employees,
    total,
    active,
    exited,
    reload: loadEmployees,
  };

  return <EmployeeContext.Provider value={value}>{children}</EmployeeContext.Provider>;
}
