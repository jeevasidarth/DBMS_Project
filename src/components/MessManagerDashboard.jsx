import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import '../index.css';

export default function MessManagerDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' or 'requests'

  const [formData, setFormData] = useState({
    mess_id: '',
    menu_day: 'Monday',
    breakfast: '',
    lunch: '',
    snacks: '',
    dinner: ''
  });

  const [newMessData, setNewMessData] = useState({
    mess_id: '',
    mess_fee: ''
  });

  // State
  const [myMesses, setMyMesses] = useState([]); // Added to track assigned messes
  const [viewMessId, setViewMessId] = useState('');
  const [menus, setMenus] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(false);
  
  const [leaves, setLeaves] = useState([]); // for specific mess view
  const [allLeaves, setAllLeaves] = useState([]); // for centralized requests tab
  const [leaveComments, setLeaveComments] = useState({});
  const [totalPending, setTotalPending] = useState(0); // Notification counter

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  // Fetch only the messes that this specific manager manages
  useEffect(() => {
    fetchMyMesses();
  }, [user.manager_id]);

  const fetchMyMesses = async () => {
    try {
      const { data, error } = await supabase
        .from('mess_management')
        .select('mess_id, mess_fee')
        // Using manager_id as per schema.
        .eq('manager_id', user.manager_id);
      
      if (data) {
        setMyMesses(data);

        // Fetch pending notification count across all their assigned messes
        const messIds = data.map(m => m.mess_id);
        if (messIds.length > 0) {
           const { count, error } = await supabase
             .from('mess_leave')
             .select('*', { count: 'exact', head: true })
             .in('mess_id', messIds)
             .eq('status', 'Pending');
           
           if (!error) setTotalPending(count || 0);
        }
      }
    } catch (err) {
      console.error("Error fetching assignments:", err);
    }
  };

  const handleOpenRequests = async () => {
    setActiveTab('requests');
    const messIds = myMesses.map(m => m.mess_id);
    if (messIds.length === 0) return;
    
    setLoadingMenus(true);
    try {
       const { data, error } = await supabase
         .from('mess_leave')
         .select('*')
         .in('mess_id', messIds)
         .order('status', { ascending: false }) // Show Pending first visually if possible, or handle in render
         .order('leave_id', { ascending: false });
         
       if (!error && data) {
         setAllLeaves(data);
         let initialComments = {...leaveComments};
         data.forEach(l => { initialComments[l.leave_id] = l.manager_comment || ''; });
         setLeaveComments(initialComments);
       }
    } catch(err) {
       alert("Error fetching global requests: " + err.message);
    } finally {
       setLoadingMenus(false);
    }
  };

  const handleChange = (e) => {
    setFormData({...formData, [e.target.name]: e.target.value});
  };

  const handleNewMessChange = (e) => {
    setNewMessData({...newMessData, [e.target.name]: e.target.value});
  };

  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('mess_menu').insert([{
        mess_id: parseInt(formData.mess_id),
        menu_day: formData.menu_day,
        breakfast: formData.breakfast,
        lunch: formData.lunch,
        snacks: formData.snacks,
        dinner: formData.dinner
      }]);
      if (error) throw error;
      
      alert("Menu created successfully!");
      setFormData({
        ...formData, breakfast: '', lunch: '', snacks: '', dinner: ''
      });
      if (parseInt(viewMessId) === parseInt(formData.mess_id)) {
         fetchMenusAndLeaves(viewMessId);
      }
    } catch (err) {
      alert("Error adding menu: " + err.message);
      console.error(err);
    }
  };

  const handleMessRegisterSubmit = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('mess_management').insert([{
        mess_id: parseInt(newMessData.mess_id),
        mess_fee: parseFloat(newMessData.mess_fee),
        manager_id: user.manager_id // IMPORTANT: Lock this mess to this specific manager!
      }]);
      if (error) throw error;
      
      alert(`Mess ID #${newMessData.mess_id} registered successfully! You are now the official manager for this mess.`);
      setNewMessData({ mess_id: '', mess_fee: '' });
      fetchMyMesses(); // Refresh their dropdown
    } catch (err) {
      alert("Database constraints blocked registration (is that Mess ID already taken?): " + err.message);
      console.error(err);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('mess_manager').update({ password: newPassword }).eq('email', user.email);
      if (error) throw error;
      alert("Password updated successfully! Please use this new password next time you login.");
      setNewPassword('');
      setShowPasswordForm(false);
    } catch (err) {
      alert("Error updating password: " + err.message);
    }
  };

  const fetchMenusAndLeaves = async (idToFetch) => {
    if (!idToFetch) return;
    setLoadingMenus(true);
    setMenus([]);
    setLeaves([]);
    
    try {
      const { data: menuData, error: menuErr } = await supabase.from('mess_menu').select('*').eq('mess_id', parseInt(idToFetch));
      if (menuErr) throw menuErr;
      setMenus(menuData || []);

      const { data: leaveData, error: leaveErr } = await supabase.from('mess_leave').select('*').eq('mess_id', parseInt(idToFetch)).order('leave_id', { ascending: false });
      if (leaveErr) throw leaveErr;
      if (leaveData) {
         setLeaves(leaveData);
         let initialComments = {...leaveComments};
         leaveData.forEach(l => { initialComments[l.leave_id] = l.manager_comment || ''; });
         setLeaveComments(initialComments);
      }
      
      fetchMyMesses(); // Top badge refresh
    } catch (err) {
      alert("Error parsing database: " + err.message);
    } finally {
      setLoadingMenus(false);
    }
  };

  const handleFetchClick = () => {
    fetchMenusAndLeaves(viewMessId);
  };

  const handleLeaveAction = async (leaveId, actionStatus) => {
    const comment = leaveComments[leaveId] || '';
    try {
      const { error } = await supabase.from('mess_leave').update({
         status: actionStatus,
         manager_comment: comment
      }).eq('leave_id', leaveId);
      if (error) throw error;

      alert(`Leave request marked as ${actionStatus}!`); // Provides instant feedback
      
      // Smart refresh based on view
      fetchMyMesses(); // Updates the top badge
      if (activeTab === 'requests') {
         handleOpenRequests();
      } else {
         fetchMenusAndLeaves(viewMessId);
      }
    } catch (err) {
      alert("Error updating leave request: " + err.message);
    }
  };

  const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const sortedMenus = [...menus].sort((a, b) => daysOrder.indexOf(a.menu_day) - daysOrder.indexOf(b.menu_day));

  return (
    <div className="admin-container" style={{maxWidth: '1200px', margin: '40px auto', display: 'flex', flexDirection: 'column', padding: '40px', color: 'white', minHeight: '600px'}}>
      
      {/* Header Panel */}
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h1 style={{margin: 0, color: '#ffb800'}}>Mess Manager Portal</h1>
        <div style={{display: 'flex', gap: '15px', alignItems: 'center'}}>
           {activeTab === 'requests' && (
             <button onClick={() => setActiveTab('dashboard')} className="submit-btn" style={{width: 'auto', padding: '10px 20px', margin: 0, backgroundColor: '#313233', border: '1px solid #5a5a5a', color: '#fff'}}>Back to Dashboard</button>
           )}
           <button onClick={handleOpenRequests} className="submit-btn" style={{width: 'auto', padding: '10px 20px', margin: 0, backgroundColor: totalPending > 0 ? '#ff4444' : '#313233', border: '1px solid #5a5a5a', color: '#fff', boxShadow: totalPending > 0 ? '0 4px 6px rgba(0,0,0,0.3)' : 'none'}}>
              🔔 {totalPending} Pending Requests
           </button>
           <button onClick={onLogout} className="submit-btn" style={{width: 'auto', padding: '10px 20px', margin: 0, backgroundColor: '#313233', border: '1px solid #5a5a5a', color: '#fff'}}>Logout</button>
        </div>
      </div>
      
      {/* Main Dashboard View */}
      {activeTab === 'dashboard' && (
      <div style={{display: 'flex', gap: '30px', flexWrap: 'wrap'}}>
        
        {/* Left Column: Manager Info & View Dashboard */}
        <div style={{flex: '1', minWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px'}}>
          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px'}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Manager Profile</h2>
            <div style={{display: 'flex', flexDirection: 'column', gap: '10px', color: '#d0d0d0', marginBottom: '20px'}}>
              <div><strong style={{color: '#fff'}}>Name:</strong> {user.name} <span style={{fontSize: '11px', color: '#a0a0a0'}}>(ID: {user.manager_id})</span></div>
              <div><strong style={{color: '#fff'}}>Email:</strong> {user.email}</div>
              <div><strong style={{color: '#fff'}}>Contact:</strong> {user.contact_number}</div>
            </div>

            <div style={{borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '15px'}}>
              {!showPasswordForm ? (
                <button onClick={() => setShowPasswordForm(true)} className="submit-btn" style={{padding: '8px 12px', fontSize: '12px', width: 'auto', background: 'transparent', border: '1px solid #ffb800', color: '#ffb800'}}>Change Password 🔑</button>
              ) : (
                <form onSubmit={handleChangePassword} style={{display: 'flex', gap: '10px'}}>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="Enter New Password" style={{background: '#313233', border: '1px solid #5a5a5a', color: 'white', padding: '8px', borderRadius: '4px', flex: 1, maxWidth: '200px'}} />
                  <button type="submit" className="submit-btn" style={{padding: '8px 15px', margin: 0, width: 'auto', fontSize: '13px', background: '#e6b800', color: 'black'}}>Save</button>
                  <button type="button" onClick={() => setShowPasswordForm(false)} className="submit-btn" style={{padding: '8px 10px', margin: 0, width: 'auto', background: 'transparent', border: '1px solid #5a5a5a', fontSize: '13px'}}>Cancel</button>
                </form>
              )}
            </div>
          </div>
          
          <div style={{background: '#403e39', padding: '24px', borderRadius: '12px', flexGrow: 1}}>
            <h2 style={{margin: '0 0 15px 0', fontSize: '20px', color: '#e8e8e8'}}>Mess Operations Viewer</h2>
            
            <div style={{display: 'flex', gap: '10px', marginBottom: '20px'}}>
               <div style={{flex: 1, position: 'relative'}}>
                 <select 
                   value={viewMessId} 
                   onChange={(e) => setViewMessId(e.target.value)} 
                   className="custom-input" 
                   style={{padding: '12px', height: '100%', borderRadius: '6px', background: 'rgba(255,255,255,0.1)', border: '1px solid #5a5a5a', color: 'white'}}
                 >
                   <option value="" disabled>Select your managed Mess...</option>
                   {myMesses.map(m => (
                     <option key={m.mess_id} value={m.mess_id}>Manage Mess #{m.mess_id}</option>
                   ))}
                 </select>
               </div>
               <button onClick={handleFetchClick} className="submit-btn" style={{margin: 0, padding: '12px 20px', width: 'auto', background: '#e6b800', color: 'black', fontWeight: 'bold'}}>Fetch DB</button>
            </div>

            {myMesses.length === 0 && (
              <p style={{color: '#ffb800', fontSize: '14px', fontStyle: 'italic'}}>You have not registered any messes yet. Use the right panel to establish a mess first.</p>
            )}
            
            {loadingMenus ? <p style={{color: '#a0a0a0'}}>Fetching database...</p> : viewMessId !== '' ? (
              <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
                {/* Menus Section */}
                <div>
                   <h3 style={{color: '#ffb800', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px'}}>Active Menus</h3>
                   <div style={{display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '200px', overflowY: 'auto', paddingRight: '5px'}}>
                     {sortedMenus.length === 0 ? <p style={{color: '#a0a0a0', fontSize: '13px'}}>No menus found.</p> : 
                       sortedMenus.map((menu, idx) => (
                         <div key={idx} style={{background: '#313233', padding: '12px', borderRadius: '6px', borderLeft: '3px solid #ffb800', fontSize: '13px'}}>
                            <div style={{color: '#ffb800', fontWeight: 'bold', marginBottom: '8px'}}>{menu.menu_day} (★ {menu.rating || 'N/A'})</div>
                            <div style={{color: '#d0d0d0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px'}}>
                               <span>B: {menu.breakfast}</span>
                               <span>L: {menu.lunch}</span>
                               <span>S: {menu.snacks}</span>
                               <span>D: {menu.dinner}</span>
                            </div>
                         </div>
                       ))
                     }
                   </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Column: Manage Mess Details */}
        <div style={{flex: '1.5', minWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px'}}>
          
          {/* New Mess Form */}
          <div style={{background: '#313233', padding: '30px', borderRadius: '12px', border: '1px solid #403e39'}}>
            <h2 className="form-title" style={{textAlign: 'left', marginBottom: '20px', color: '#ffcc00', marginTop: 0}}>1. Establish New Mess Facility</h2>
            <form onSubmit={handleMessRegisterSubmit} style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
              <div className="input-group" style={{margin: 0, flex: 1}}>
                <input type="number" name="mess_id" value={newMessData.mess_id} onChange={handleNewMessChange} required className="custom-input" placeholder=" " />
                <label className="floating-label">Assign Mess ID</label>
              </div>
              <div className="input-group" style={{margin: 0, flex: 1}}>
                <input type="number" name="mess_fee" value={newMessData.mess_fee} onChange={handleNewMessChange} required className="custom-input" placeholder=" " min="0" />
                <label className="floating-label">Base Mess Fee (₹)</label>
              </div>
              <button type="submit" className="submit-btn" style={{backgroundColor: '#ffcc00', color: '#000', fontWeight: 'bold', border: 'none', margin: 0, width: 'auto', padding: '16px 20px', whiteSpace: 'nowrap'}}>Register</button>
            </form>
          </div>

          {/* New Menu Form */}
          <div style={{background: '#313233', padding: '30px', borderRadius: '12px', border: '1px solid #403e39', flexGrow: 1}}>
            <h2 className="form-title" style={{textAlign: 'left', marginBottom: '25px', color: '#ffb800', marginTop: 0}}>2. Assign Weekly Menus</h2>
            <form onSubmit={handleMenuSubmit}>
              <div className="form-row" style={{display: 'flex', gap: '15px'}}>
                <div className="input-group" style={{flex: 1}}>
                  <select 
                     name="mess_id" 
                     value={formData.mess_id} 
                     onChange={handleChange} 
                     required 
                     className="custom-input" 
                     style={{paddingTop: '16px'}}
                  >
                     <option value="" disabled>Select Mess...</option>
                     {myMesses.map(m => (
                       <option key={m.mess_id} value={m.mess_id}>ID #{m.mess_id}</option>
                     ))}
                  </select>
                  <label className="floating-label" style={{top: '-10px', left: '10px', fontSize: '13px', color: '#aaaaaa'}}>Target Mess ID</label>
                </div>
                <div className="input-group" style={{flex: 1}}>
                  <select name="menu_day" value={formData.menu_day} onChange={handleChange} required className="custom-input" style={{paddingTop: '16px'}}>
                    <option value="Monday">Monday</option>
                    <option value="Tuesday">Tuesday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                    <option value="Saturday">Saturday</option>
                    <option value="Sunday">Sunday</option>
                  </select>
                  <label className="floating-label" style={{top: '-10px', left: '10px', fontSize: '13px', color: '#aaaaaa'}}>Day of the Week</label>
                </div>
              </div>

              <div className="input-group">
                <input type="text" name="breakfast" value={formData.breakfast} onChange={handleChange} required className="custom-input" placeholder=" " />
                <label className="floating-label">Breakfast Items</label>
              </div>

              <div className="input-group">
                <input type="text" name="lunch" value={formData.lunch} onChange={handleChange} required className="custom-input" placeholder=" " />
                <label className="floating-label">Lunch Items</label>
              </div>

              <div className="input-group">
                <input type="text" name="snacks" value={formData.snacks} onChange={handleChange} required className="custom-input" placeholder=" " />
                <label className="floating-label">Snacks Items</label>
              </div>

              <div className="input-group">
                <input type="text" name="dinner" value={formData.dinner} onChange={handleChange} required className="custom-input" placeholder=" " />
                <label className="floating-label">Dinner Items</label>
              </div>

              <button type="submit" className="submit-btn" style={{backgroundColor: '#ffb800', color: '#000', fontWeight: 'bold', border: 'none', marginTop: '10px'}}>Publish Menu to Database</button>
            </form>
          </div>

        </div>
      </div>
      )}

      {/* Centralized Requests View */}
      {activeTab === 'requests' && (
         <div style={{background: '#313233', padding: '30px', borderRadius: '12px', border: '1px solid #403e39', flexGrow: 1}}>
           <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px'}}>
             <h2 style={{margin: 0, color: '#e8e8e8'}}>Pending & Processed Leave Applications</h2>
             <span style={{color: '#a0a0a0', fontSize: '14px'}}>Managing requests across {myMesses.length} enrolled Mess(es).</span>
           </div>

           {loadingMenus ? <p style={{color: '#a0a0a0'}}>Scanning database...</p> : allLeaves.length === 0 ? <p style={{color: '#a0a0a0'}}>No students have requested leave yet.</p> : (
             <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '25px'}}>
               {allLeaves.map((leave) => (
                 <div key={leave.leave_id} style={{
                    background: '#242424', 
                    padding: '20px', 
                    borderRadius: '8px', 
                    borderLeft: leave.status === 'Approved' ? '5px solid #ccfd99' : leave.status === 'Rejected' ? '5px solid #ff6b6b' : '5px solid #ffb800',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.2)'
                 }}>
                    <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '15px'}}>
                       <strong style={{color: '#fff', fontSize: '16px'}}>Student Roll #{leave.roll_no}</strong>
                       <span style={{
                          fontSize: '13px', 
                          background: leave.status === 'Pending' ? 'rgba(255, 184, 0, 0.2)' : 'rgba(255,255,255,0.05)', 
                          color: leave.status === 'Pending' ? '#ffb800' : '#fff',
                          padding: '4px 10px', 
                          borderRadius: '12px',
                          fontWeight: leave.status === 'Pending' ? 'bold' : 'normal'
                       }}>{leave.status}</span>
                    </div>
                    
                    <div style={{fontSize: '14px', color: '#d0d0d0', marginBottom: '10px', display: 'flex', gap: '15px'}}>
                      <div style={{background: '#313233', padding: '8px 12px', borderRadius: '6px', flex: 1}}>
                         <span style={{color: '#909090', fontSize: '12px', display: 'block'}}>Mess ID</span>
                         <strong style={{color: '#fff'}}>#{leave.mess_id}</strong>
                      </div>
                      <div style={{background: '#313233', padding: '8px 12px', borderRadius: '6px', flex: 1}}>
                         <span style={{color: '#909090', fontSize: '12px', display: 'block'}}>Date Range</span>
                         <strong style={{color: '#fff'}}>{new Date(leave.start_date).toLocaleDateString()} to {new Date(leave.end_date).toLocaleDateString()}</strong>
                      </div>
                    </div>

                    <div style={{marginTop: '20px'}}>
                       <label style={{color: '#a0a0a0', fontSize: '12px', display: 'block', marginBottom: '5px'}}>Manager Comment (Visible to Student)</label>
                       <input 
                          type="text" 
                          placeholder="E.g. Approved on medical grounds" 
                          value={leaveComments[leave.leave_id] || ''}
                          onChange={(e) => setLeaveComments({...leaveComments, [leave.leave_id]: e.target.value})}
                          className="custom-input"
                          style={{padding: '10px', fontSize: '14px', marginBottom: '15px'}}
                       />
                       {leave.status === 'Pending' ? (
                         <div style={{display: 'flex', gap: '15px'}}>
                           <button onClick={() => handleLeaveAction(leave.leave_id, 'Approved')} className="submit-btn" style={{flex: 1, margin: 0, padding: '10px', background: '#ccfd99', color: '#2b5600', fontWeight: 'bold'}}>Approve</button>
                           <button onClick={() => handleLeaveAction(leave.leave_id, 'Rejected')} className="submit-btn" style={{flex: 1, margin: 0, padding: '10px', background: 'transparent', border: '1px solid #ff6b6b', color: '#ff6b6b'}}>Reject</button>
                         </div>
                       ) : (
                         <button onClick={() => handleLeaveAction(leave.leave_id, 'Pending')} className="submit-btn" style={{width: '100%', margin: 0, padding: '8px', background: 'transparent', border: '1px solid #5a5a5a', color: '#a0a0a0', fontSize: '12px'}}>Undo & Reopen Request</button>
                       )}
                    </div>
                 </div>
               ))}
             </div>
           )}
         </div>
      )}

    </div>
  )
}
