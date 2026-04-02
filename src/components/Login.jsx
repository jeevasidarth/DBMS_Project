import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    
    // Hardcoded Admin Logic
    if(email === 'admin@hostel.com' && password === 'admin123') {
      onLogin({ email, name: 'System Administrator' }, 'admin');
      return;
    }

    // Check Student table
    const { data: studentData, error: studentError } = await supabase
      .from('student')
      .select('*')
      .eq('email', email)
      .eq('password', password)
      .maybeSingle();
      
    if (studentData) {
      onLogin(studentData, 'student');
      return;
    }

    // Check Warden table
    const { data: wardenData, error: wardenError } = await supabase
      .from('warden')
      .select('*')
      .eq('email', email)
      .eq('password', password)
      .maybeSingle();

    if (wardenData) {
      onLogin(wardenData, 'warden');
      return;
    }

    // Check Mess Manager table
    const { data: managerData, error: managerError } = await supabase
      .from('mess_manager')
      .select('*')
      .eq('email', email)
      .eq('password', password)
      .maybeSingle();

    if (managerData) {
      onLogin(managerData, 'messManager');
      return;
    }

    alert("Invalid credentials or user not found. (Did you use correct case?)");
  };

  return (
    <div className="admin-container" style={{maxWidth: '450px', margin: '15vh auto', minHeight: '400px'}}>
      <div className="right-panel" style={{borderRadius: '12px', padding: '50px 40px'}}>
        <div className="form-container">
          <h2 className="form-title" style={{marginBottom: '40px'}}>Sign In to System</h2>
          <form onSubmit={handleLogin}>
             <div className="input-group">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="custom-input" placeholder=" " />
              <label className="floating-label">Registered Email</label>
            </div>
            
            <div className="input-group">
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="custom-input" placeholder=" " />
              <label className="floating-label">Password</label>
            </div>
            
            <button type="submit" className="submit-btn" style={{marginTop: '20px'}}>Access Dashboard</button>
            
            <div className="disclaimer" style={{marginTop: '25px', color: '#909090'}}>
              <b>Demo Access:</b><br/>
              Admin: admin@hostel.com / admin123<br/>
              Student/Warden: Use registered credentials
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
