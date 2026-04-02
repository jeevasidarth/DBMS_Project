import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import '../index.css';

export default function AdminDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('register'); // 'register' or 'manage'
  
  // Registration State
  const [role, setRole] = useState('student');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    rollNo: '',
    dept: '',
    hostelNo: ''
  });

  // Directory Management State
  const [students, setStudents] = useState([]);
  const [wardens, setWardens] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loadingDir, setLoadingDir] = useState(false);

  useEffect(() => {
    if (activeTab === 'manage') {
      fetchDirectory();
    }
  }, [activeTab]);

  const fetchDirectory = async () => {
    setLoadingDir(true);
    try {
      const [stRes, waRes, mmRes] = await Promise.all([
        supabase.from('student').select('*'),
        supabase.from('warden').select('*'),
        supabase.from('mess_manager').select('*')
      ]);
      if (stRes.data) setStudents(stRes.data);
      if (waRes.data) setWardens(waRes.data);
      if (mmRes.data) setManagers(mmRes.data);
    } catch (err) {
      console.error("Error fetching directory:", err);
    } finally {
      setLoadingDir(false);
    }
  };

  const handleDelete = async (table, identifierColumn, identifierValue) => {
    if (!window.confirm(`WARNING: Are you sure you want to permanently remove this user?`)) return;
    try {
      const { error } = await supabase.from(table).delete().eq(identifierColumn, identifierValue);
      if (error) throw error;
      alert(`User successfully removed from ${table}!`);
      fetchDirectory(); // Refresh the lists
    } catch (err) {
      alert(`Cannot remove user. They likely have tied records (such as menus, leaves, or rooms). Error: ` + err.message);
    }
  };

  const handleChange = (e) => {
    setFormData({...formData, [e.target.name]: e.target.value});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (role === 'student') {
        const { error } = await supabase.from('student').insert([{ 
          roll_no: formData.rollNo, 
          name: formData.name, 
          email: formData.email, 
          dept: formData.dept, 
          password: formData.password, 
          phone_no: formData.phone, 
          address: formData.address
        }]);
        if (error) throw error;
      } else if (role === 'warden') {
        const { error } = await supabase.from('warden').insert([{ 
          warden_id: Math.floor(Math.random() * 1000000), // Temporary random ID assignment
          name: formData.name, 
          address: formData.address, 
          contact_number: formData.phone, 
          email: formData.email,
          password: formData.password,
          hostel_no: parseInt(formData.hostelNo) || null
        }]);
        if (error) throw error;
      } else if (role === 'messManager') {
        const { error } = await supabase.from('mess_manager').insert([{ 
          name: formData.name, 
          address: formData.address, 
          contact_number: formData.phone, 
          email: formData.email,
          password: formData.password 
        }]);
        if (error) throw error;
      }
      
      alert(`${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully!`);
      // Reset form
      setFormData({
        name: '', email: '', password: '', phone: '', address: '', rollNo: '', dept: '', hostelNo: ''
      });
    } catch (err) {
      alert("Error adding user: " + err.message);
      console.error(err);
    }
  };

  return (
    <div className="admin-container" style={{maxWidth: '1200px', width: '100%', margin: '40px auto', display: 'flex', flexDirection: 'column', padding: '40px', minHeight: '600px', color: 'white'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h1 style={{margin: 0, color: '#f3f3f3'}}>System Administrator</h1>
        <div style={{display: 'flex', gap: '15px'}}>
           <button 
              onClick={() => setActiveTab('register')} 
              className="submit-btn" 
              style={{width: 'auto', padding: '10px 20px', margin: 0, background: activeTab === 'register' ? '#007bff' : '#313233', border: '1px solid #5a5a5a'}}
           >
              Register Users
           </button>
           <button 
              onClick={() => setActiveTab('manage')} 
              className="submit-btn" 
              style={{width: 'auto', padding: '10px 20px', margin: 0, background: activeTab === 'manage' ? '#e34c26' : '#313233', border: '1px solid #5a5a5a'}}
           >
              Manage Directory
           </button>
           <button onClick={onLogout} className="submit-btn" style={{width: 'auto', padding: '10px 20px', margin: 0, backgroundColor: '#212222', border: '1px solid #ff4444', color: '#ff4444'}}>Logout</button>
        </div>
      </div>

      {activeTab === 'register' && (
        <div style={{display: 'flex', gap: '30px', flexWrap: 'wrap'}}>
          {/* Left Side: Role Selection */}
          <div style={{flex: '1', background: '#313233', padding: '30px', borderRadius: '12px', minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '20px', border: '1px solid #403e39'}}>
            <h2 style={{margin: 0, color: '#e8e8e8'}}>Select Role to Register</h2>
            <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
              <label style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '18px', cursor: 'pointer', padding: '15px', background: role === 'student' ? 'rgba(0,123,255,0.2)' : '#242424', borderRadius: '8px', border: role === 'student' ? '1px solid #007bff' : '1px solid transparent'}}>
                <input type="radio" name="role" value="student" checked={role === 'student'} onChange={() => setRole('student')} />
                Student
              </label>
              <label style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '18px', cursor: 'pointer', padding: '15px', background: role === 'warden' ? 'rgba(0,123,255,0.2)' : '#242424', borderRadius: '8px', border: role === 'warden' ? '1px solid #007bff' : '1px solid transparent'}}>
                <input type="radio" name="role" value="warden" checked={role === 'warden'} onChange={() => setRole('warden')} />
                Warden
              </label>
              <label style={{display: 'flex', alignItems: 'center', gap: '10px', fontSize: '18px', cursor: 'pointer', padding: '15px', background: role === 'messManager' ? 'rgba(0,123,255,0.2)' : '#242424', borderRadius: '8px', border: role === 'messManager' ? '1px solid #007bff' : '1px solid transparent'}}>
                <input type="radio" name="role" value="messManager" checked={role === 'messManager'} onChange={() => setRole('messManager')} />
                Mess Manager
              </label>
            </div>
          </div>

          {/* Right Side: Form */}
          <div style={{flex: '2', background: '#313233', padding: '40px', borderRadius: '12px', border: '1px solid #403e39', minWidth: '400px'}}>
            <h2 className="form-title" style={{textAlign: 'left', marginBottom: '30px', color: '#007bff'}}>{role.charAt(0).toUpperCase() + role.slice(1)} Details</h2>
            <form onSubmit={handleSubmit}>
              
              <div className="form-row" style={{display: 'flex', gap: '20px'}}>
                <div className="input-group" style={{flex: 1}}>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required className="custom-input" placeholder=" " />
                  <label className="floating-label">Full Name</label>
                </div>
                <div className="input-group" style={{flex: 1}}>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required className="custom-input" placeholder=" " />
                  <label className="floating-label">Email Address</label>
                </div>
              </div>

              <div className="form-row" style={{display: 'flex', gap: '20px'}}>
                <div className="input-group" style={{flex: 1}}>
                  <input type="password" name="password" value={formData.password} onChange={handleChange} required className="custom-input" placeholder=" " />
                  <label className="floating-label">Assign Password</label>
                </div>
                <div className="input-group" style={{flex: 1}}>
                  <input type="text" name="phone" value={formData.phone} onChange={handleChange} className="custom-input" placeholder=" " />
                  <label className="floating-label">Phone Number (Optional)</label>
                </div>
              </div>

              {role === 'student' && (
                <>
                  <div className="form-row" style={{display: 'flex', gap: '20px'}}>
                    <div className="input-group" style={{flex: 1}}>
                      <input type="text" name="rollNo" value={formData.rollNo} onChange={handleChange} required className="custom-input" placeholder=" " />
                      <label className="floating-label">Roll No</label>
                    </div>
                    <div className="input-group" style={{flex: 1}}>
                      <input type="text" name="dept" value={formData.dept} onChange={handleChange} className="custom-input" placeholder=" " />
                      <label className="floating-label">Department</label>
                    </div>
                  </div>
                </>
              )}

              {role === 'warden' && (
                <div className="input-group">
                  <input type="number" name="hostelNo" value={formData.hostelNo} onChange={handleChange} required className="custom-input" placeholder=" " />
                  <label className="floating-label">Assign Hostel Number</label>
                </div>
              )}

              <div className="input-group">
                <input type="text" name="address" value={formData.address} onChange={handleChange} className="custom-input" placeholder=" " />
                <label className="floating-label">Address (Optional)</label>
              </div>

              <button type="submit" className="submit-btn" style={{marginTop: '20px'}}>Register to Database</button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'manage' && (
        <div style={{display: 'flex', flexDirection: 'column', gap: '30px'}}>
           {loadingDir ? (
             <h2 style={{color: '#a0a0a0', textAlign: 'center'}}>Looking up users...</h2>
           ) : (
             <div style={{display: 'flex', gap: '20px', flexWrap: 'wrap'}}>
                
                {/* Students List */}
                <div style={{flex: 1, minWidth: '300px', background: '#313233', padding: '20px', borderRadius: '12px', border: '1px solid #403e39'}}>
                   <h3 style={{color: '#00b4ed', marginTop: 0, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px'}}>Students ({students.length})</h3>
                   <div style={{display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '500px', overflowY: 'auto'}}>
                      {students.map(s => (
                         <div key={s.roll_no} style={{background: '#242424', padding: '12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                            <div>
                               <div style={{fontWeight: 'bold', fontSize: '14px', color: '#fff'}}>{s.name}</div>
                               <div style={{fontSize: '12px', color: '#a0a0a0'}}>[{s.roll_no}] {s.email}</div>
                            </div>
                            <button onClick={() => handleDelete('student', 'roll_no', s.roll_no)} style={{background: 'transparent', border: '1px solid #ff4444', color: '#ff4444', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Remove</button>
                         </div>
                      ))}
                   </div>
                </div>

                {/* Wardens List */}
                <div style={{flex: 1, minWidth: '300px', background: '#313233', padding: '20px', borderRadius: '12px', border: '1px solid #403e39'}}>
                   <h3 style={{color: '#ccfd99', marginTop: 0, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px'}}>Wardens ({wardens.length})</h3>
                   <div style={{display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '500px', overflowY: 'auto'}}>
                      {wardens.map(w => (
                         <div key={w.email} style={{background: '#242424', padding: '12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                            <div>
                               <div style={{fontWeight: 'bold', fontSize: '14px', color: '#fff'}}>{w.name} {w.hostel_no ? <span style={{color: '#ccfd99'}}> (Hostel {w.hostel_no})</span> : <span style={{color: '#ff6b6b'}}> (Unassigned)</span>}</div>
                               <div style={{fontSize: '12px', color: '#a0a0a0'}}>{w.email}</div>
                            </div>
                            <button onClick={() => handleDelete('warden', 'email', w.email)} style={{background: 'transparent', border: '1px solid #ff4444', color: '#ff4444', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Remove</button>
                         </div>
                      ))}
                   </div>
                </div>

                {/* Managers List */}
                <div style={{flex: 1, minWidth: '300px', background: '#313233', padding: '20px', borderRadius: '12px', border: '1px solid #403e39'}}>
                   <h3 style={{color: '#ffb800', marginTop: 0, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px'}}>Mess Managers ({managers.length})</h3>
                   <div style={{display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '500px', overflowY: 'auto'}}>
                      {managers.map(m => (
                         <div key={m.email} style={{background: '#242424', padding: '12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                            <div>
                               <div style={{fontWeight: 'bold', fontSize: '14px', color: '#fff'}}>{m.name}</div>
                               <div style={{fontSize: '12px', color: '#a0a0a0'}}>{m.email}</div>
                            </div>
                            <button onClick={() => handleDelete('mess_manager', 'email', m.email)} style={{background: 'transparent', border: '1px solid #ff4444', color: '#ff4444', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Remove</button>
                         </div>
                      ))}
                   </div>
                </div>

             </div>
           )}
        </div>
      )}

    </div>
  )
}
