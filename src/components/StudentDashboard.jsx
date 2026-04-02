import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import '../index.css';

export default function StudentDashboard({ user, onLogout }) {
  const [currentMessId, setCurrentMessId] = useState(user.mess_id || null);
  const [availableMesses, setAvailableMesses] = useState([]);
  const [selectedMessId, setSelectedMessId] = useState('');
  
  const [menus, setMenus] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(false);

  // Leave Form State
  const [leaveForm, setLeaveForm] = useState({ start_date: '', end_date: '' });
  const [leaveRequests, setLeaveRequests] = useState([]);
  
  // Pass Form State
  const [passForm, setPassForm] = useState({ reason: '', place: '', out_date: '', out_time: '', in_date: '', in_time: '' });
  const [outPasses, setOutPasses] = useState([]);
  const [homePasses, setHomePasses] = useState([]);

  // Password state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const checkCurrentMess = async () => {
      const { data } = await supabase.from('student').select('mess_id').eq('roll_no', user.roll_no).single();
      if (data && data.mess_id) {
        setCurrentMessId(data.mess_id);
      }
    };
    
    const fetchAvailableMesses = async () => {
      const { data } = await supabase.from('mess_management').select('mess_id, mess_fee');
      if (data) setAvailableMesses(data);
    };
    
    checkCurrentMess();
    fetchAvailableMesses();
    fetchPassHistory();
  }, [user.roll_no]);

  useEffect(() => {
    if (currentMessId) {
      fetchMenus(currentMessId);
      fetchLeaves();
    }
  }, [currentMessId]);

  const fetchMenus = async (messId) => {
    setLoadingMenus(true);
    const { data, error } = await supabase.from('mess_menu').select('*').eq('mess_id', messId);
    if (!error && data) {
      setMenus(data);
    }
    setLoadingMenus(false);
  };

  const fetchLeaves = async () => {
    const { data, error } = await supabase.from('mess_leave').select('*').eq('roll_no', user.roll_no).order('leave_id', { ascending: false });
    if (!error && data) {
      setLeaveRequests(data);
    }
  };

  const fetchPassHistory = async () => {
    const { data: opData } = await supabase.from('out_pass').select('*').eq('roll_no', user.roll_no).order('pass_id', { ascending: false });
    const { data: hpData } = await supabase.from('home_pass').select('*').eq('roll_no', user.roll_no).order('pass_id', { ascending: false });
    if (opData) setOutPasses(opData);
    if (hpData) setHomePasses(hpData);
  };

  const handleJoinMess = async (e) => {
    e.preventDefault();
    if (!selectedMessId) return;
    try {
      const { error } = await supabase.from('student').update({ mess_id: parseInt(selectedMessId) }).eq('roll_no', user.roll_no);
      if (error) throw error;
      setCurrentMessId(parseInt(selectedMessId));
      alert(`Mess preference saved! You are now enrolled in Mess #${selectedMessId}.`);
    } catch (err) {
      alert("Error saving mess preference. (Have you added the 'mess_id' column to the student table?): " + err.message);
    }
  };

  const handleRating = async (menuId, newRating) => {
    try {
      const { error } = await supabase.from('mess_menu').update({ rating: parseFloat(newRating) }).eq('menu_id', menuId); 
      if (error) throw error;
      alert(`Thank you! A ${newRating}-Star rating has been submitted for this menu.`);
      fetchMenus(currentMessId);
    } catch (err) {
      alert("Error submitting rating: " + err.message);
    }
  };

  const handleChangeMess = () => {
    if (window.confirm("Students can change messes at the end of the billing month. Do you want to deregister from your current mess right now?")) {
      setCurrentMessId(null);
      supabase.from('student').update({ mess_id: null }).eq('roll_no', user.roll_no).then();
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('student').update({ password: newPassword }).eq('roll_no', user.roll_no);
      if (error) throw error;
      alert("Password updated successfully! Please use this new password next time you login.");
      setNewPassword('');
      setShowPasswordForm(false);
    } catch (err) {
      alert("Error updating password: " + err.message);
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!currentMessId) return alert("You must enroll in a mess first!");
    try {
      const { error } = await supabase.from('mess_leave').insert([{
        roll_no: user.roll_no,
        mess_id: currentMessId,
        start_date: leaveForm.start_date,
        end_date: leaveForm.end_date,
        status: 'Pending'
      }]);
      if(error) throw error;
      alert("Mess Leave request submitted to your Mess Manager successfully!");
      setLeaveForm({ start_date: '', end_date: '' });
      fetchLeaves();
    } catch (err) {
      alert("Database Error: " + err.message);
    }
  };

  const handlePassSubmit = async (e, type) => {
    e.preventDefault();
    const tableName = type === 'Outpass' ? 'out_pass' : 'home_pass';
    try {
      const { error } = await supabase.from(tableName).insert([{
        roll_no: user.roll_no,
        reason: passForm.reason,
        place: passForm.place,
        out_date: passForm.out_date,
        out_time: passForm.out_time,
        in_date: passForm.in_date,
        in_time: passForm.in_time,
        status: 'Pending'
      }]);
      if (error) throw error;
      alert(`${type} request submitted to Warden successfully!`);
      setPassForm({ reason: '', place: '', out_date: '', out_time: '', in_date: '', in_time: '' });
      fetchPassHistory();
    } catch (err) {
      alert("Error submitting pass: " + err.message);
    }
  };

  const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const sortedMenus = [...menus].sort((a, b) => daysOrder.indexOf(a.menu_day) - daysOrder.indexOf(b.menu_day));

  return (
    <div className="admin-container" style={{maxWidth: '1200px', margin: '40px auto', display: 'flex', flexDirection: 'column', padding: '40px', color: 'white', minHeight: '600px'}}>
      
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h1 style={{margin: 0, color: '#00b4ed'}}>Student Portal</h1>
        <button onClick={onLogout} className="submit-btn" style={{width: 'auto', padding: '10px 20px', margin: 0, marginTop: '0', backgroundColor: '#313233', border: '1px solid #5a5a5a'}}>Logout</button>
      </div>
      
      <div style={{display: 'flex', gap: '30px', flexWrap: 'wrap'}}>
        
        {/* Left Column: Student Detail & Mess Status */}
        <div style={{flex: '1', minWidth: '350px'}}>
          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px', marginBottom: '20px'}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Profile Details</h2>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', color: '#d0d0d0', marginBottom: '20px'}}>
              <div><strong style={{color: '#fff'}}>Name:</strong> {user.name}</div>
              <div><strong style={{color: '#fff'}}>Roll No:</strong> {user.roll_no}</div>
              <div><strong style={{color: '#fff'}}>Hostel No:</strong> {user.hostel_no}</div>
              <div><strong style={{color: '#fff'}}>Room No:</strong> {user.room_no}</div>
            </div>
            
            {/* Change Password Widget */}
            <div style={{borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '15px'}}>
              {!showPasswordForm ? (
                <button onClick={() => setShowPasswordForm(true)} className="submit-btn" style={{padding: '8px 12px', fontSize: '12px', width: 'auto', background: 'transparent', border: '1px solid #00b4ed', color: '#00b4ed'}}>Change Password 🔑</button>
              ) : (
                <form onSubmit={handleChangePassword} style={{display: 'flex', gap: '10px'}}>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="Enter New Password" style={{background: '#313233', border: '1px solid #5a5a5a', color: 'white', padding: '8px', borderRadius: '4px', flex: 1}} />
                  <button type="submit" className="submit-btn" style={{padding: '8px 15px', margin: 0, width: 'auto', fontSize: '13px'}}>Save</button>
                  <button type="button" onClick={() => setShowPasswordForm(false)} className="submit-btn" style={{padding: '8px 10px', margin: 0, width: 'auto', background: 'transparent', border: '1px solid #5a5a5a', fontSize: '13px'}}>Cancel</button>
                </form>
              )}
            </div>
          </div>
          
          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px', marginBottom: '20px'}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Mess Enrollment</h2>
            
            {!currentMessId ? (
              <div>
                <p style={{color: '#ffcc00', marginBottom: '20px'}}>You are not enrolled in a mess for this month.</p>
                <form onSubmit={handleJoinMess} style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
                  <div className="input-group" style={{margin: 0}}>
                    <select value={selectedMessId} onChange={e => setSelectedMessId(e.target.value)} required className="custom-input" style={{paddingTop: '16px'}}>
                      <option value="" disabled>Select a Mess</option>
                      {availableMesses.map(mess => (
                        <option key={mess.mess_id} value={mess.mess_id}>Mess ID #{mess.mess_id} (Fee: ₹{mess.mess_fee}/mo)</option>
                      ))}
                    </select>
                    <label className="floating-label" style={{top: '-10px', left: '10px', fontSize: '13px', color: '#aaaaaa'}}>Available Messes</label>
                  </div>
                  <button type="submit" className="submit-btn" style={{backgroundColor: '#00b4ed', border: 'none'}}>Confirm Enrollment</button>
                </form>
              </div>
            ) : (
              <div>
                <p style={{color: '#ccfd99', marginBottom: '15px', fontSize: '16px'}}>✅ Enrolled in <strong>Mess #{currentMessId}</strong></p>
                <button onClick={handleChangeMess} className="submit-btn" style={{padding: '10px', backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid #5a5a5a', fontSize: '14px', width: '100%', marginBottom: '20px'}}>Switch Mess Configuration</button>
                
                <hr style={{borderColor: 'rgba(255,255,255,0.1)', margin: '20px 0'}} />
                <h3 style={{fontSize: '18px', margin: '0 0 15px 0', color: '#00b4ed'}}>Request Mess Leave</h3>
                <form onSubmit={handleLeaveSubmit} style={{display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '20px'}}>
                   <div style={{display: 'flex', gap: '10px'}}>
                     <div className="input-group" style={{margin: 0}}>
                       <input type="date" value={leaveForm.start_date} onChange={e=>setLeaveForm({...leaveForm, start_date: e.target.value})} required className="custom-input"/>
                       <label className="floating-label" style={{top: '-10px', left: '10px', fontSize: '13px'}}>Start Date</label>
                     </div>
                     <div className="input-group" style={{margin: 0}}>
                       <input type="date" value={leaveForm.end_date} onChange={e=>setLeaveForm({...leaveForm, end_date: e.target.value})} required className="custom-input"/>
                       <label className="floating-label" style={{top: '-10px', left: '10px', fontSize: '13px'}}>End Date</label>
                     </div>
                   </div>
                   <button type="submit" className="submit-btn" style={{backgroundColor: '#5a5a5a', padding: '10px'}}>Submit Request</button>
                </form>

                {leaveRequests.length > 0 && (
                  <div style={{maxHeight: '150px', overflowY: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '10px'}}>
                     {leaveRequests.map(req => (
                        <div key={req.leave_id} style={{background: '#313233', padding: '10px', borderRadius: '6px', marginBottom: '8px', fontSize: '13px'}}>
                           <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '5px'}}>
                             <strong>Leave #{req.leave_id}</strong>
                             <span style={{
                                color: req.status === 'Approved' ? '#ccfd99' : req.status === 'Rejected' ? '#ff6b6b' : '#ffb800'
                             }}>{req.status}</span>
                           </div>
                           <div style={{color: '#d0d0d0'}}>{req.start_date} to {req.end_date}</div>
                           {req.manager_comment && <div style={{marginTop: '5px', fontStyle: 'italic', color: '#909090'}}>Manager: "{req.manager_comment}"</div>}
                        </div>
                     ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px'}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Pass Management</h2>
            <form style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
              <div className="input-group" style={{margin: 0}}>
                <input type="text" placeholder="Place" value={passForm.place} onChange={e => setPassForm({...passForm, place: e.target.value})} className="custom-input" />
              </div>
              <div className="input-group" style={{margin: 0}}>
                <textarea placeholder="Reason" value={passForm.reason} onChange={e => setPassForm({...passForm, reason: e.target.value})} className="custom-input" style={{minHeight: '60px', paddingTop: '12px'}} />
              </div>
              <div style={{display: 'flex', gap: '10px'}}>
                <div className="input-group" style={{margin: 0}}>
                  <input type="date" value={passForm.out_date} onChange={e => setPassForm({...passForm, out_date: e.target.value})} className="custom-input" />
                  <label className="floating-label" style={{top: '-10px', fontSize: '12px'}}>Out Date</label>
                </div>
                <div className="input-group" style={{margin: 0}}>
                  <input type="time" value={passForm.out_time} onChange={e => setPassForm({...passForm, out_time: e.target.value})} className="custom-input" />
                  <label className="floating-label" style={{top: '-10px', fontSize: '12px'}}>Out Time</label>
                </div>
              </div>
              <div style={{display: 'flex', gap: '10px'}}>
                <div className="input-group" style={{margin: 0}}>
                  <input type="date" value={passForm.in_date} onChange={e => setPassForm({...passForm, in_date: e.target.value})} className="custom-input" />
                  <label className="floating-label" style={{top: '-10px', fontSize: '12px'}}>In Date</label>
                </div>
                <div className="input-group" style={{margin: 0}}>
                  <input type="time" value={passForm.in_time} onChange={e => setPassForm({...passForm, in_time: e.target.value})} className="custom-input" />
                  <label className="floating-label" style={{top: '-10px', fontSize: '12px'}}>In Time</label>
                </div>
              </div>
              <div style={{display: 'flex', gap: '10px'}}>
                <button onClick={(e) => handlePassSubmit(e, 'Outpass')} className="submit-btn" style={{flex: 1, fontSize: '14px', background: '#00b4ed'}}>Out Pass</button>
                <button onClick={(e) => handlePassSubmit(e, 'Homepass')} className="submit-btn" style={{flex: 1, fontSize: '14px', background: '#ccfd99', color: '#000'}}>Home Pass</button>
              </div>
            </form>

            <div style={{marginTop: '20px', maxHeight: '200px', overflowY: 'auto'}}>
               <h3 style={{fontSize: '16px', margin: '0 0 10px 0', color: '#00b4ed'}}>Request History</h3>
               {[...outPasses, ...homePasses].sort((a,b) => b.pass_id - a.pass_id).map(p => (
                 <div key={p.pass_id} style={{background: '#313233', padding: '12px', borderRadius: '8px', marginBottom: '10px', borderLeft: `4px solid ${outPasses.find(op=>op.pass_id===p.pass_id)?'#00b4ed':'#ccfd99'}`}}>
                   <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '5px'}}>
                     <span style={{fontSize: '12px', fontWeight: 'bold'}}>{outPasses.find(op=>op.pass_id===p.pass_id)?'OUT PASS':'HOME PASS'}</span>
                     <span style={{fontSize: '12px', color: p.status==='Approved'?'#ccfd99':p.status==='Rejected'?'#ff6b6b':'#ffb800'}}>{p.status}</span>
                   </div>
                   <div style={{fontSize: '13px', color: '#d0d0d0'}}>{p.place} ({p.out_date} to {p.in_date})</div>
                   {p.warden_comment && <div style={{fontSize: '11px', color: '#909090', fontStyle: 'italic', marginTop: '5px'}}>Warden: "{p.warden_comment}"</div>}
                 </div>
               ))}
            </div>
          </div>
        </div>

        {/* Right Column: Weekly Menu View & Rating */}
        <div style={{flex: '1.5', minWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px'}}>
          <div style={{background: '#313233', padding: '30px', borderRadius: '12px', border: '1px solid #403e39', flexGrow: 1}}>
            <h2 className="form-title" style={{textAlign: 'left', marginBottom: '25px', color: '#00b4ed', marginTop: 0}}>Weekly Mess Menu</h2>
            
            {!currentMessId ? (
              <div style={{textAlign: 'center', color: '#909090', marginTop: '50px'}}>
                 <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{marginBottom: '10px'}}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                 <p>Please select a mess on the left to view the menu available to you.</p>
              </div>
            ) : loadingMenus ? (
              <p style={{color: '#a0a0a0'}}>Looking up weekly schedule...</p>
            ) : sortedMenus.length === 0 ? (
              <p style={{color: '#a0a0a0'}}>Your selected mess has no menu published yet.</p>
            ) : (
              <div style={{display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '500px', overflowY: 'auto', paddingRight: '5px'}}>
                {sortedMenus.map((menu, idx) => (
                  <div key={idx} style={{background: '#242424', padding: '20px', borderRadius: '8px', borderLeft: '4px solid #00b4ed'}}>
                     <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
                        <h3 style={{margin: '0', fontSize: '18px', color: '#00b4ed'}}>{menu.menu_day}</h3>
                        <div style={{background: '#313233', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', color: '#ffb800', display: 'flex', alignItems: 'center', gap: '4px'}}>
                           ★ {menu.rating ? menu.rating : 'No Rating'} 
                        </div>
                     </div>
                     <div style={{fontSize: '14px', color: '#d0d0d0', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px'}}>
                       <div><strong style={{color: '#fff'}}>🍳 Breakfast:</strong> {menu.breakfast}</div>
                       <div><strong style={{color: '#fff'}}>🍛 Lunch:</strong> {menu.lunch}</div>
                       <div><strong style={{color: '#fff'}}>🥨 Snacks:</strong> {menu.snacks}</div>
                       <div><strong style={{color: '#fff'}}>🍽️ Dinner:</strong> {menu.dinner}</div>
                     </div>
                     
                     {/* Rating UI */}
                     <div style={{borderTop: '1px solid #313233', paddingTop: '15px', display: 'flex', alignItems: 'center', gap: '15px'}}>
                        <span style={{fontSize: '13px', color: '#909090'}}>Rate today's food:</span>
                        <div style={{display: 'flex', gap: '5px'}}>
                           {[1, 2, 3, 4, 5].map((star) => (
                             <button 
                               key={star} 
                               onClick={() => handleRating(menu.menu_id, star)}
                               style={{background: 'transparent', border: '1px solid #5a5a5a', color: '#ffb800', cursor: 'pointer', borderRadius: '4px', padding: '4px 8px'}}
                               title={`Rate ${star} Stars`}
                             >
                               {star}
                             </button>
                           ))}
                        </div>
                     </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
