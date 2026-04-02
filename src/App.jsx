import { useState } from 'react'
import Login from './components/Login'
import AdminDashboard from './components/AdminDashboard'
import StudentDashboard from './components/StudentDashboard'
import WardenDashboard from './components/WardenDashboard'
import MessManagerDashboard from './components/MessManagerDashboard'
import './index.css'

export default function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);

  const handleLogin = (userData, userRole) => {
    setUser(userData);
    setRole(userRole);
  };

  const handleLogout = () => {
    setUser(null);
    setRole(null);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  if (role === 'admin') {
    return <AdminDashboard onLogout={handleLogout} />
  }

  if (role === 'student') {
    return <StudentDashboard user={user} onLogout={handleLogout} />
  }

  if (role === 'warden') {
    return <WardenDashboard user={user} onLogout={handleLogout} />
  }

  if (role === 'messManager') {
    return <MessManagerDashboard user={user} onLogout={handleLogout} />
  }

  return (
    <div className="admin-container" style={{padding: '50px', textAlign: 'center', margin: '15vh auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      <h2 style={{color: 'white', marginBottom: '20px'}}>Identity Access Error</h2>
      <p style={{color: '#909090', marginBottom: '30px'}}>Your role is not recognized by the system.</p>
      <button onClick={handleLogout} className="submit-btn" style={{width: '200px'}}>Return Home</button>
    </div>
  );
}
