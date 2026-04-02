import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import '../index.css';

export default function WardenDashboard({ user, onLogout }) {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  // Allocation State
  const [students, setStudents] = useState([]);
  const [allocateForm, setAllocateForm] = useState({ roll_no: '', room_no: '' });

  // Pass Approval State
  const [outPassRequests, setOutPassRequests] = useState([]);
  const [homePassRequests, setHomePassRequests] = useState([]);
  const [passComments, setPassComments] = useState({});
  const [loadingPasses, setLoadingPasses] = useState(false);

  useEffect(() => {
    fetchStudents();
    if (user.hostel_no) {
      fetchPassRequests();
    }
  }, [user.hostel_no]);

  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from('student')
      .select('roll_no, name, hostel_no, room_no')
      .or(`hostel_no.is.null,hostel_no.eq.${user.hostel_no}`); 
    if (!error && data) {
      setStudents(data);
    }
  };

  const fetchPassRequests = async () => {
    setLoadingPasses(true);
    try {
      // Fetch Outpass requests for this hostel
      const { data: opData } = await supabase
        .from('out_pass')
        .select('*, student!inner(name, room_no, hostel_no)')
        .eq('student.hostel_no', user.hostel_no)
        .eq('status', 'Pending');
      
      // Fetch Homepass requests for this hostel
      const { data: hpData } = await supabase
        .from('home_pass')
        .select('*, student!inner(name, room_no, hostel_no)')
        .eq('student.hostel_no', user.hostel_no)
        .eq('status', 'Pending');

      if (opData) setOutPassRequests(opData);
      if (hpData) setHomePassRequests(hpData);
    } catch (err) {
      console.error("Error fetching passes:", err);
    } finally {
      setLoadingPasses(false);
    }
  };

  const handlePassAction = async (passId, type, actionStatus) => {
    const tableName = type === 'Outpass' ? 'out_pass' : 'home_pass';
    const comment = passComments[passId] || '';
    
    try {
      const { error } = await supabase
        .from(tableName)
        .update({ status: actionStatus, warden_comment: comment })
        .eq('pass_id', passId);
      
      if (error) throw error;
      alert(`Pass request marked as ${actionStatus}!`);
      fetchPassRequests();
    } catch (err) {
      alert("Error updating pass status: " + err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('warden').update({ password: newPassword }).eq('email', user.email);
      if (error) throw error;
      alert("Password updated successfully! Please use this new password next time you login.");
      setNewPassword('');
      setShowPasswordForm(false);
    } catch (err) {
      alert("Error updating password: " + err.message);
    }
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    if (!user.hostel_no) return alert("You must be officially assigned to a Hostel by an Admin first!");
    if (!allocateForm.roll_no) return alert("Please select a student!");
    
    try {
      const { error } = await supabase.from('student').update({
        hostel_no: user.hostel_no, 
        room_no: parseInt(allocateForm.room_no) || null
      }).eq('roll_no', allocateForm.roll_no);
      
      if (error) throw error;
      alert(`Room successfully assigned for Student ${allocateForm.roll_no} in Hostel ${user.hostel_no}!`);
      setAllocateForm({ roll_no: '', room_no: '' });
      fetchStudents(); 
    } catch (err) {
      alert("Error allocating room: " + err.message);
    }
  };

  return (
    <div className="admin-container" style={{maxWidth: '1200px', margin: '40px auto', display: 'flex', flexDirection: 'column', padding: '40px', color: 'white', minHeight: '600px'}}>
      
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h1 style={{margin: 0, color: '#ccfd99'}}>Warden Dashboard</h1>
        <button onClick={onLogout} className="submit-btn" style={{width: 'auto', padding: '10px 20px', margin: 0, marginTop: '0', backgroundColor: '#313233', border: '1px solid #5a5a5a'}}>Logout</button>
      </div>
      
      <div style={{display: 'flex', gap: '30px', flexWrap: 'wrap'}}>
        
        {/* Left Column: Manager Info & Permissions */}
        <div style={{flex: '1', minWidth: '350px'}}>
          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px', marginBottom: '20px'}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Warden Administrator Details</h2>
            <div style={{display: 'grid', gridTemplateColumns: '1fr', gap: '10px', color: '#d0d0d0', marginBottom: '20px'}}>
              <div><strong style={{color: '#fff'}}>Name:</strong> {user.name} {user.hostel_no && <span style={{color: '#ccfd99', fontSize: '12px'}}>[Hostel {user.hostel_no} Manager]</span>}</div>
              <div><strong style={{color: '#fff'}}>Email:</strong> {user.email}</div>
              <div><strong style={{color: '#fff'}}>Contact:</strong> {user.contact_number}</div>
            </div>

            {/* Change Password Widget */}
            <div style={{borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '15px'}}>
              {!showPasswordForm ? (
                <button onClick={() => setShowPasswordForm(true)} className="submit-btn" style={{padding: '8px 12px', fontSize: '12px', width: 'auto', background: 'transparent', border: '1px solid #ccfd99', color: '#ccfd99'}}>Change Password 🔑</button>
              ) : (
                <form onSubmit={handleChangePassword} style={{display: 'flex', gap: '10px'}}>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="Enter New Pwd" style={{background: '#313233', border: '1px solid #5a5a5a', color: 'white', padding: '8px', borderRadius: '4px', flex: 1}} />
                  <button type="submit" className="submit-btn" style={{padding: '8px 15px', margin: 0, width: 'auto', fontSize: '13px', background: '#4a752c'}}>Save</button>
                  <button type="button" onClick={() => setShowPasswordForm(false)} className="submit-btn" style={{padding: '8px 10px', margin: 0, width: 'auto', background: 'transparent', border: '1px solid #5a5a5a', fontSize: '13px'}}>Cancel</button>
                </form>
              )}
            </div>
          </div>
          
          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px'}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Pass Approvals</h2>
            
            <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
               {/* Outpass List */}
               <div>
                  <h3 style={{fontSize: '16px', color: '#00b4ed', borderBottom: '1px solid #5a5a5a', paddingBottom: '5px'}}>Outpass Requests ({outPassRequests.length})</h3>
                  <div style={{maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px'}}>
                     {outPassRequests.map(req => (
                        <div key={req.pass_id} style={{background: '#242424', padding: '12px', borderRadius: '8px', borderLeft: '4px solid #00b4ed'}}>
                           <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '5px'}}>
                              <strong>{req.student?.name}</strong>
                              <span>Room {req.student?.room_no}</span>
                           </div>
                           <div style={{fontSize: '12px', color: '#a0a0a0', marginBottom: '8px'}}>{req.place} ({req.out_date} to {req.in_date})</div>
                           <p style={{fontSize: '13px', margin: '0 0 10px 0'}}>Reason: {req.reason}</p>
                           <input 
                              type="text" 
                              placeholder="Add remarks..." 
                              className="custom-input" 
                              style={{padding: '8px', fontSize: '12px', marginBottom: '10px'}}
                              value={passComments[req.pass_id] || ''}
                              onChange={e => setPassComments({...passComments, [req.pass_id]: e.target.value})}
                           />
                           <div style={{display: 'flex', gap: '10px'}}>
                              <button onClick={() => handlePassAction(req.pass_id, 'Outpass', 'Approved')} className="submit-btn" style={{padding: '8px', fontSize: '12px', background: '#ccfd99', color: '#000'}}>Approve</button>
                              <button onClick={() => handlePassAction(req.pass_id, 'Outpass', 'Rejected')} className="submit-btn" style={{padding: '8px', fontSize: '12px', background: 'transparent', border: '1px solid #ff6b6b', color: '#ff6b6b'}}>Reject</button>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>

               {/* Homepass List */}
               <div>
                  <h3 style={{fontSize: '16px', color: '#ccfd99', borderBottom: '1px solid #5a5a5a', paddingBottom: '5px'}}>Homepass Requests ({homePassRequests.length})</h3>
                  <div style={{maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px'}}>
                     {homePassRequests.map(req => (
                        <div key={req.pass_id} style={{background: '#242424', padding: '12px', borderRadius: '8px', borderLeft: '4px solid #ccfd99'}}>
                           <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '5px'}}>
                              <strong>{req.student?.name}</strong>
                              <span>Room {req.student?.room_no}</span>
                           </div>
                           <div style={{fontSize: '12px', color: '#a0a0a0', marginBottom: '8px'}}>{req.place} ({req.out_date} to {req.in_date})</div>
                           <p style={{fontSize: '13px', margin: '0 0 10px 0'}}>Reason: {req.reason}</p>
                           <input 
                              type="text" 
                              placeholder="Add remarks..." 
                              className="custom-input" 
                              style={{padding: '8px', fontSize: '12px', marginBottom: '10px'}}
                              value={passComments[req.pass_id] || ''}
                              onChange={e => setPassComments({...passComments, [req.pass_id]: e.target.value})}
                           />
                           <div style={{display: 'flex', gap: '10px'}}>
                              <button onClick={() => handlePassAction(req.pass_id, 'Homepass', 'Approved')} className="submit-btn" style={{padding: '8px', fontSize: '12px', background: '#ccfd99', color: '#000'}}>Approve</button>
                              <button onClick={() => handlePassAction(req.pass_id, 'Homepass', 'Rejected')} className="submit-btn" style={{padding: '8px', fontSize: '12px', background: 'transparent', border: '1px solid #ff6b6b', color: '#ff6b6b'}}>Reject</button>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        </div>

        {/* Right Column: Allocation & Directory */}
        <div style={{flex: '1.5', minWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px'}}>
          
          {/* Allocation Form */}
          <div style={{background: '#313233', padding: '30px', borderRadius: '12px', border: '1px solid #403e39'}}>
            <h2 className="form-title" style={{textAlign: 'left', marginBottom: '20px', color: '#ccfd99', marginTop: 0}}>Assign Student Rooms</h2>
            <form onSubmit={handleAllocate} style={{display: 'flex', flexWrap: 'wrap', gap: '15px', alignItems: 'flex-start'}}>
              {!user.hostel_no ? (
                 <p style={{color: '#ff6b6b'}}>You are not currently assigned to manage any hostel. An Administrator must update your profile first.</p>
              ) : (
                <>
                  <div className="input-group" style={{flex: '1 1 100%', margin: 0}}>
                    <select 
                      value={allocateForm.roll_no} 
                      onChange={(e) => setAllocateForm({...allocateForm, roll_no: e.target.value})} 
                      required 
                      className="custom-input" 
                      style={{paddingTop: '16px'}}
                    >
                      <option value="" disabled>Select Student (Unassigned or from Hostel {user.hostel_no})...</option>
                      {students.map(s => (
                        <option key={s.roll_no} value={s.roll_no}>[{s.roll_no}] {s.name} (H-{s.hostel_no || 'None'} R-{s.room_no || 'None'})</option>
                      ))}
                    </select>
                    <label className="floating-label" style={{top: '-10px', left: '10px', fontSize: '13px', color: '#aaaaaa'}}>Student Registration</label>
                  </div>

                  <div className="input-group" style={{flex: 1, margin: 0}}>
                    <input type="number" value={allocateForm.room_no} onChange={e => setAllocateForm({...allocateForm, room_no: e.target.value})} required className="custom-input" placeholder=" " min="1" />
                    <label className="floating-label">Assign Room Number</label>
                  </div>

                  <button type="submit" className="submit-btn" style={{backgroundColor: '#ccfd99', color: '#000', fontWeight: 'bold', border: 'none', margin: 0, width: '100%', marginTop: '10px'}}>Confirm Allocation into Hostel {user.hostel_no}</button>
                </>
              )}
            </form>
          </div>

           {/* Real-time Hostel Roster */}
          <div style={{background: '#313233', padding: '30px', borderRadius: '12px', border: '1px solid #403e39', flexGrow: 1}}>
             <h2 className="form-title" style={{textAlign: 'left', marginBottom: '20px', color: '#b0b0b0', marginTop: 0, fontSize: '18px'}}>Official Roster for Hostel {user.hostel_no || 'N/A'}</h2>
             
             <div style={{display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto'}}>
                {students.filter(s => s.hostel_no === user.hostel_no).length === 0 ? (
                  <p style={{color: '#a0a0a0', fontSize: '14px'}}>No students are currently residing in your hostel.</p>
                ) : (
                  students.filter(s => s.hostel_no === user.hostel_no).sort((a,b) => a.room_no - b.room_no).map(s => (
                    <div key={s.roll_no} style={{background: '#242424', padding: '12px', borderRadius: '6px', borderLeft: '3px solid #ccfd99', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                       <div>
                          <div style={{color: '#fff', fontSize: '14px'}}><strong>{s.name}</strong> <span style={{color: '#909090'}}>({s.roll_no})</span></div>
                       </div>
                       <div style={{background: 'rgba(204, 253, 153, 0.1)', color: '#ccfd99', padding: '4px 10px', borderRadius: '4px', fontSize: '13px', fontWeight: 'bold'}}>
                          Room {s.room_no}
                       </div>
                    </div>
                  ))
                )}
             </div>
          </div>

        </div>
      </div>
    </div>
  )
}
