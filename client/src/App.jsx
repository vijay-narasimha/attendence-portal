
import React, { useEffect, useMemo, useState } from 'react';
import logo from './assets/clover.png';
import AttendanceCalendar from './components/AttendanceCalendar';
import Login from './components/login.jsx';
import {
  LayoutDashboard, Users, CalendarCheck, CalendarDays, ClipboardCheck,
  Wallet, Settings, LogOut, Search, Bell, Menu, Clock3, CheckCircle2,
  TrendingUp, FileText, ShieldCheck, Plus, ArrowUpRight,Eye, EyeOff, UserCircle,
  Briefcase, Activity
} from 'lucide-react';


const API = 'https://attendence-portal-dfkb.onrender.com/api';

const navAdmin = [
  ['Dashboard', LayoutDashboard], ['Employees', Users],
  ['Attendance', CalendarCheck], ['Leave Requests', CalendarDays],
  ['Corrections', ClipboardCheck], ['Payroll', Wallet],
  ['Audit Logs', ShieldCheck], ['Settings', Settings]
];

const navEmployee = [
  ['Dashboard', LayoutDashboard], ['My Attendance', CalendarCheck],
  ['Leave', CalendarDays], ['Corrections', ClipboardCheck],
  ['Payslips', Wallet], ['My Profile', UserCircle]
];

function App() {
  const [token, setToken] = useState(localStorage.getItem('ap_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('ap_user') || 'null'));
  const [page, setPage] = useState('Dashboard');
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    users: [], attendance: [], leaves: [], corrections: [], payroll: [], audit: []
  });
  const [login, setLogin] = useState({
    email: 'admin@attendance.local', password: 'Admin@123'
  });
  const [modal, setModal] = useState('');
  const [form, setForm] = useState({});

  const isAdmin = user?.role === 'admin';
  const nav = isAdmin ? navAdmin : navEmployee;

  const request = async (path, opts = {}) => {
  const isFormData = opts.body instanceof FormData;

  const res = await fetch(API + path, {
    ...opts,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {})
    }
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(body.message || 'Request failed');
  return body;
};

  const refresh = async () => {
    if (!token) return;

    try {
      const keys = ['users', 'attendance', 'leaves', 'corrections', 'payroll', 'audit'];

      const vals = await Promise.all(
        keys.map(k =>
          (k === 'users' && !isAdmin) || (k === 'audit' && !isAdmin)
            ? Promise.resolve([])
            : request('/' + k).catch(() => [])
        )
      );

      setData(Object.fromEntries(keys.map((k, i) => [k, vals[i]])));
    } catch (e) {
      showToast(e.message);
    }
  };

  useEffect(() => {
    if (token && user) refresh();
  }, [token, user]);

  function showToast(t) {
    setToast(t);
    setTimeout(() => setToast(''), 3200);
  }

  async function doLogin(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const r = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(login)
      });

      localStorage.setItem('ap_token', r.token);
      localStorage.setItem('ap_user', JSON.stringify(r.user));

      setToken(r.token);
      setUser(r.user);
      setPage('Dashboard');
      showToast('Welcome back!');
    } catch (e) {
      showToast(e.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('ap_token');
    localStorage.removeItem('ap_user');

    setToken('');
    setUser(null);
    setData({
      users: [], attendance: [], leaves: [], corrections: [], payroll: [], audit: []
    });
  }

  
async function action(path, method, body) {
  try {
    await request(path, {
      method,
      body: body ? JSON.stringify(body) : undefined
    });

    showToast('Saved successfully');
    setModal('');
    refresh();
  } catch (e) {
    showToast(e.message);
  }
}

async function uploadPayslip(user_id, pay_month, file) {
  try {
    const formData = new FormData();
    formData.append('user_id', user_id);
    formData.append('pay_month', pay_month);
    formData.append('file', file);

    await request('/payroll', {
      method: 'POST',
      body: formData
    });

    showToast('Payslip uploaded successfully');
    refresh();
  } catch (e) {
    showToast(e.message);
  }
}
  function openModal(m) {
    setForm({});
    setModal(m);
  }

  if (!token || !user) {
    return <Login login={login} setLogin={setLogin} submit={doLogin} loading={loading} />;
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar glass ${menu ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">
            <img src={logo} alt="Pravishree Design Co." />
          </div>
          <div>
            <b>Pravishree Design Co.</b>
            <small>Workforce suite</small>
          </div>
        </div>

        <div className="workspace">
          <span className="workspace-dot" />
          <div>
            <b>{isAdmin ? 'HR Workspace' : 'Employee Workspace'}</b>
            <small>Attendance Portal</small>
          </div>
        </div>

        <div className="nav-label">MENU</div>

        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={`nav-item ${page === name ? 'active' : ''}`}
              onClick={() => {
                setPage(name);
                setMenu(false);
              }}
            >
              <Icon size={18} />
              <span>{name}</span>

              {name === 'Leave Requests' && isAdmin &&
                data.leaves.filter(x => x.status === 'Pending').length > 0 &&
                <em>{data.leaves.filter(x => x.status === 'Pending').length}</em>
              }
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="mini-profile">
            <div className="avatar">{user.name?.[0]}</div>
            <div className="profile-meta">
              <b>{user.name}</b>
              <small>{isAdmin ? 'HR Administrator' : 'Employee'}</small>
            </div>
            <button className="icon-btn" onClick={logout} title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar glass">
          <button className="icon-btn mobile-menu" onClick={() => setMenu(!menu)}>
            <Menu />
          </button>

          <div className="crumb">
            <span>Workspace</span>
            <b>/</b>
            <strong>{page}</strong>
          </div>

          <div className="top-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search portal..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <button className="icon-btn notification" onClick={() => showToast('You are all caught up')}>
              <Bell size={18} />
              <i />
            </button>

            <div className="top-avatar">{user.name?.[0]}</div>
          </div>
        </header>

        <section className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">
                {isAdmin ? 'HR MANAGEMENT' : 'EMPLOYEE SELF-SERVICE'}
              </p>

              <h1>
                {page === 'Dashboard'
                  ? `Good ${greeting()}, ${user.name.split(' ')[0]} 👋`
                  : page}
              </h1>

              <p className="subheading">
                {page === 'Dashboard'
                  ? isAdmin
                    ? 'Here’s your workforce overview for today.'
                    : 'Here’s your personal attendance overview.'
                  : `Manage ${page.toLowerCase()} in your workspace.`}
              </p>
            </div>

            <div className="date-chip">
              <Clock3 size={16} />
              {new Date().toLocaleDateString(undefined, {
                weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
              })}
            </div>
          </div>

          {page === 'Dashboard'
            ? <Dashboard
                isAdmin={isAdmin}
                data={data}
                user={user}
                onPage={setPage}
                onCheck={async type => {
                  try {
                    await request('/attendance/' + type, { method: 'POST' });
                    showToast(type === 'check-in' ? 'Checked in' : 'Checked out');
                    refresh();
                  } catch (e) {
                    showToast(e.message);
                  }
                }}
              />
            : <Module
                page={page}
                isAdmin={isAdmin}
                data={data}
                search={search}
                openModal={openModal}
                action={action}
                uploadPayslip={uploadPayslip}
                refresh={refresh}
              />
          }

          <footer>Attendly <span>•</span> Workforce management made simple</footer>
        </section>
      </main>

      {modal && (
        <Modal
          type={modal}
          form={form}
          setForm={setForm}
          close={() => setModal('')}
          submit={body =>
            action(
              modal === 'employee'
                ? '/users'
                : modal === 'leave'
                  ? '/leaves'
                  : modal === 'correction'
                    ? '/corrections'
                    : '/payroll',
              'POST',
              body
            )
          }
        />
      )}

      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}


function Dashboard({ isAdmin, data, user, onPage, onCheck }) {
  const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const todays = data.attendance.filter(a => {
  const d = new Date(a.work_date);
  const localDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return localDate === today;
});

  const checked = todays.find(a => String(a.user_id) === String(user.id));
  console.log('TODAY:', today);
console.log('USER ID:', user.id);
console.log('TODAY ATTENDANCE:', todays);
console.log('ALL ATTENDANCE DATA:', data.attendance);

  const present = isAdmin
    ? data.attendance.filter(a => String(a.work_date).slice(0, 10) === today).length
    : checked ? 1 : 0;

  const pending = data.leaves.filter(x => x.status === 'Pending').length;

  const total = isAdmin ? data.users.length : 1;

  const onLeave = data.leaves.filter(
    x => x.status === 'Approved' &&
      String(x.start_date).slice(0, 10) <= today &&
      String(x.end_date).slice(0, 10) >= today
  ).length;

  return (
    <>
      <div className="stats-grid">
        {(isAdmin
          ? [
              ['Total Employees', total, 'Active directory', Users],
              ['Present Today', present, 'Attendance records', CheckCircle2],
              ['On Leave', onLeave, 'Approved leave today', CalendarDays],
              ['Pending Requests', pending, 'Awaiting HR review', ClipboardCheck]
            ]
          : [
             ['Attendance Today',
  checked?.check_out ? 'Checked out' : checked?.check_in ? 'Checked in' : 'Not checked in',
  checked?.check_out ? 'Day completed' : checked?.check_in ? 'Status recorded' : 'Action required',
  CalendarCheck],
              ['Leave Requests', data.leaves.length, 'Requests submitted', CalendarDays],
              ['Corrections', data.corrections.length, 'Attendance adjustments', ClipboardCheck],
              ['Payslips', data.payroll.length, 'Available records', Wallet]
            ]
        ).map(([title, val, desc, Icon], i) => (
          <div className="stat-card glass" key={title}>
            <div className="stat-top">
              <span>{title}</span>
              <div className="stat-icon"><Icon size={19} /></div>
            </div>

            <h2>{val}</h2>

            <div className="stat-foot">
              <span className="stat-desc">{desc}</span>
              {isAdmin && i === 1 &&
                <span className="trend"><TrendingUp size={13} /> Today</span>
              }
            </div>
          </div>
        ))}
      </div>

      {isAdmin ? (
        <>
          <div className="section-grid">
            <div className="panel glass">
              <div className="panel-heading">
                <div>
                  <h3>Attendance overview</h3>
                  <p>Latest attendance entries</p>
                </div>
                <button className="text-btn" onClick={() => onPage('Attendance')}>
                  View all
                </button>
              </div>

              <AttendanceBars data={data.attendance} />
            </div>

            <div className="panel glass">
              <div className="panel-heading">
                <div>
                  <h3>Quick actions</h3>
                  <p>Common HR tasks</p>
                </div>
              </div>

              <div className="quick-grid">
                {[
                  ['Add employee', Users, 'Employees'],
                  ['Review leave', CalendarDays, 'Leave Requests'],
                  ['Attendance', CalendarCheck, 'Attendance'],
                  ['Payroll', Wallet, 'Payroll']
                ].map(([t, I, p]) => (
                  <button className="quick-action" key={t} onClick={() => onPage(p)}>
                    <div><I size={20} /></div>
                    <b>{t}</b>
                    <ArrowUpRight size={16} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="panel glass">
            <div className="panel-heading">
              <div>
                <h3>Recent employees</h3>
                <p>People in your workspace</p>
              </div>
              <button className="text-btn" onClick={() => onPage('Employees')}>
                Employee directory
              </button>
            </div>

            <Table rows={data.users.slice(0, 5)} columns={['name', 'email', 'department', 'designation']} empty="No employees yet" />
          </div>
        </>
      ) : (
        <>
          <div className="panel glass check-panel">
            <div>
              <h3>Daily attendance</h3>
              <p>Record your attendance for today.</p>

              <div className="check-status">
  <span className={`status-dot ${checked ? 'green' : 'amber'}`} />
  {!checked?.check_in
    ? 'You have not checked in yet'
    : checked?.check_out
      ? `Checked in at ${new Date(checked.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Checked out at ${new Date(checked.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : `Checked in at ${new Date(checked.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
</div>
            </div>

            <div className="check-actions">
              <button
                className="primary-btn"
                onClick={() => onCheck('check-in')}
                disabled={!!checked?.check_in}
              >
                Check in <ArrowUpRight size={16} />
              </button>

              <button
                className="secondary-btn"
                onClick={() => onCheck('check-out')}
                disabled={!checked?.check_in || !!checked?.check_out}
              >
                Check out
              </button>
            </div>
          </div>

          <div className="section-grid">
            <div className="panel glass">
              <div className="panel-heading">
                <div>
                  <h3>Recent attendance</h3>
                  <p>Your recent records</p>
                </div>
                <button className="text-btn" onClick={() => onPage('My Attendance')}>
                  View history
                </button>
              </div>

             <Table
  rows={[...data.attendance]
    .sort((a, b) => new Date(b.work_date) - new Date(a.work_date))
    .slice(0, 5)}
  columns={['work_date', 'check_in', 'check_out', 'status']}
  empty="No attendance records"
/>
            </div>

            <div className="panel glass">
              <div className="panel-heading">
                <div>
                  <h3>My requests</h3>
                  <p>Recent leave requests</p>
                </div>
                <button className="text-btn" onClick={() => onPage('Leave')}>
                  View requests
                </button>
              </div>

              <Table rows={data.leaves.slice(0, 5)} columns={['leave_type', 'start_date', 'end_date', 'status']} empty="No leave requests" />
            </div>
          </div>
        </>
      )}
    </>
  );
}

function AttendanceBars({ data }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const vals = days.map((_, i) =>
    Math.max(
      8,
      Math.min(
        100,
        data.filter(x => new Date(x.work_date).getDay() === (i + 1) % 7).length * 12 + 30
      )
    )
  );

  return (
    <div className="chart-bars">
      {days.map((d, i) => (
        <div className="bar-column" key={d}>
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${vals[i]}%` }} />
          </div>
          <span>{d}</span>
        </div>
      ))}
    </div>
  );
}

function Module({ page, isAdmin, data, search, openModal, action, uploadPayslip, refresh }) {
  const [payslipEmployee, setPayslipEmployee] = useState('');
  const [payslipMonth, setPayslipMonth] = useState('');
  const [payslipFile, setPayslipFile] = useState(null);
    const [attendanceMonth, setAttendanceMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  // CHANGE PASSWORD SETTINGS

  const [currentPassword, setCurrentPassword] = useState('');
const [newPassword, setNewPassword] = useState('');
const [confirmPassword, setConfirmPassword] = useState('');
const [showCurrentPassword, setShowCurrentPassword] = useState(false);
const [showNewPassword, setShowNewPassword] = useState(false);
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
const [passwordMessage, setPasswordMessage] = useState('');
const [passwordLoading, setPasswordLoading] = useState(false);
const handleChangePassword = async (e) => {
  e.preventDefault();
  setPasswordMessage('');

  if (newPassword.length < 8) {
    setPasswordMessage('New password must be at least 8 characters.');
    return;
  }

  if (newPassword !== confirmPassword) {
    setPasswordMessage('New passwords do not match.');
    return;
  }

  if (currentPassword === newPassword) {
    setPasswordMessage('New password must be different from current password.');
    return;
  }

  setPasswordLoading(true);

  try {
    const token = localStorage.getItem('ap_token');

    const response = await fetch(`${API}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPassword,
        newPassword,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to change password');
    }

    setPasswordMessage('Password changed successfully!');

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  } catch (error) {
    setPasswordMessage(error.message);
  } finally {
    setPasswordLoading(false);
  }
};

  let rows = [], cols = [], add = '';
async function downloadAttendanceReport(userId = '') {
  try {
    const query = new URLSearchParams({ month: attendanceMonth });

    if (userId) query.append('user_id', userId);

    const res = await fetch(
      `${API}/attendance/monthly-report/download?${query}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('ap_token')}`
        }
      }
    );

    if (!res.ok) {
      throw new Error('Failed to download attendance report');
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = userId
      ? `attendance-${attendanceMonth}-employee.xlsx`
      : `attendance-${attendanceMonth}-all-employees.xlsx`;

    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch (e) {
    alert(e.message);
  }
}
  if (page === 'Employees') {
    rows = data.users;
    cols = ['name', 'email', 'department', 'designation', 'role'];
    add = 'employee';
  } else if (page === 'Attendance' || page === 'My Attendance') {
    rows = data.attendance;
    cols = ['name', 'work_date', 'check_in', 'check_out', 'status'];
  } else if (page === 'Leave Requests' || page === 'Leave') {
  rows = data.leaves;
  cols = ['name', 'leave_type', 'start_date', 'end_date', 'reason', 'status'];

  // Only employees can apply for leave
  add = !isAdmin && page === 'Leave' ? 'leave' : '';
} else if (page === 'Corrections') {
  rows = data.corrections;
  cols = ['name', 'work_date', 'requested_check_in', 'requested_check_out', 'reason', 'status'];
  add = !isAdmin ? 'correction' : '';
}  else if (page === 'Payroll' || page === 'Payslips') {
    rows = data.payroll;
    cols = ['name', 'pay_month', 'file_name', 'uploaded_at'];
  } else if (page === 'Audit Logs') {
    rows = data.audit;
    cols = ['actor_name', 'action', 'details', 'created_at'];
  } else if (page === 'Settings') {
  return (
    <div className="panel glass settings-panel">
      <div style={{ marginBottom: '25px' }}>
        <h3 style={{ fontSize: '22px', marginBottom: '6px' }}>
          Admin Settings
        </h3>
        <p style={{ color: '#64748b', fontSize: '14px' }}>
          Manage your administrator account security.
        </p>
      </div>

      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '25px',
          maxWidth: '500px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
        }}
      >
        <h3 style={{ fontSize: '18px', marginBottom: '6px', color: '#1e293b' }}>
          Change Password
        </h3>

        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '22px' }}>
          Update your administrator password to keep your account secure.
        </p>

        <form onSubmit={handleChangePassword}>
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              Current Password
            </label>
            <input
              type={showCurrentPassword ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                boxSizing: 'border-box',
                fontSize: '14px',
              }}
            />
          </div>

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              New Password
            </label>
            <input
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min. 8 characters)"
              required
              minLength={8}
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                boxSizing: 'border-box',
                fontSize: '14px',
              }}
            />
          </div>

          <div style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              Confirm New Password
            </label>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your new password"
              required
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                boxSizing: 'border-box',
                fontSize: '14px',
              }}
            />
          </div>

          {passwordMessage && (
            <div
              style={{
                padding: '12px',
                marginBottom: '18px',
                borderRadius: '8px',
                background: passwordMessage.includes('successfully') ? '#ecfdf5' : '#fef2f2',
                color: passwordMessage.includes('successfully') ? '#047857' : '#dc2626',
                fontSize: '14px',
              }}
            >
              {passwordMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={passwordLoading}
            style={{
              width: '100%',
              padding: '12px',
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: passwordLoading ? 'not-allowed' : 'pointer',
              opacity: passwordLoading ? 0.7 : 1,
            }}
          >
            {passwordLoading ? 'Changing Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
  } else if (page === 'My Profile') {
  return (
    <div className="panel glass">
      <div style={{ marginBottom: '25px' }}>
        <h3 style={{ fontSize: '22px', marginBottom: '6px' }}>My Profile</h3>
        <p style={{ color: '#64748b', fontSize: '14px' }}>
          Manage your account settings and security.
        </p>
      </div>

      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '25px',
          maxWidth: '500px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
        }}
      >
        <h3 style={{ fontSize: '18px', marginBottom: '6px', color: '#1e293b' }}>
          Change Password
        </h3>

        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '22px' }}>
          Update your password to keep your account secure.
        </p>

        <form onSubmit={handleChangePassword}>
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                boxSizing: 'border-box',
                fontSize: '14px',
              }}
            />
          </div>

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min. 8 characters)"
              required
              minLength={8}
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                boxSizing: 'border-box',
                fontSize: '14px',
              }}
            />
          </div>

          <div style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your new password"
              required
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                boxSizing: 'border-box',
                fontSize: '14px',
              }}
            />
          </div>

          {passwordMessage && (
            <div
              style={{
                padding: '12px',
                marginBottom: '18px',
                borderRadius: '8px',
                background: passwordMessage.includes('successfully') ? '#ecfdf5' : '#fef2f2',
                color: passwordMessage.includes('successfully') ? '#047857' : '#dc2626',
                fontSize: '14px',
              }}
            >
              {passwordMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={passwordLoading}
            style={{
              width: '100%',
              padding: '12px',
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: passwordLoading ? 'not-allowed' : 'pointer',
              opacity: passwordLoading ? 0.7 : 1,
            }}
          >
            {passwordLoading ? 'Changing Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
if (page === 'Payroll' || page === 'Payslips') {
  const payslipRows = data.payroll.filter(r =>
    Object.values(r).join(' ').toLowerCase().includes(search.toLowerCase())
  );

  async function downloadPayslip(id, fileName) {
    try {
      const res = await fetch(`${API}/payroll/${id}/download`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('ap_token')}`
        }
      });

      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');

      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <div className="payslip-page">

      <div className="payslip-header-card">
        <div>
          <span className="payslip-eyebrow">PAYROLL MANAGEMENT</span>
          <h2>{isAdmin ? 'Employee Payslips' : 'My Payslips'}</h2>
          <p>
            {isAdmin
              ? 'Upload, manage and distribute monthly salary documents.'
              : 'Access and download your monthly salary documents.'}
          </p>
        </div>

        <div className="payslip-header-icon">
          <Wallet size={30} />
        </div>
      </div>

      {isAdmin && (
        <div className="payslip-upload-card">
          <div className="payslip-section-heading">
            <div className="payslip-section-icon">
              <Plus size={20} />
            </div>
            <div>
              <h3>Upload New Payslip</h3>
              <p>Assign a salary document to an employee.</p>
            </div>
          </div>

          <form
            className="payslip-upload-form"
            onSubmit={async e => {
              e.preventDefault();

              if (!payslipEmployee || !payslipMonth || !payslipFile) {
                alert('Please select employee, month and file');
                return;
              }

              await uploadPayslip(
                payslipEmployee,
                payslipMonth,
                payslipFile
              );

              setPayslipEmployee('');
              setPayslipMonth('');
              setPayslipFile(null);
              e.target.reset();
            }}
          >
            <div className="payslip-form-grid">
              <div className="payslip-field">
                <label>Employee</label>
                <select
                  value={payslipEmployee}
                  onChange={e => setPayslipEmployee(e.target.value)}
                  required
                >
                  <option value="">Select employee</option>
                  {data.users.filter(u => u.role !== 'admin').map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.email}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payslip-field">
                <label>Pay Month</label>
                <input
                  type="month"
                  value={payslipMonth}
                  onChange={e => setPayslipMonth(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="payslip-field">
              <label>Salary Document</label>

              <label className="payslip-dropzone">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={e => setPayslipFile(e.target.files[0] || null)}
                  required
                />

                <div className="payslip-upload-icon">
                  <FileText size={28} />
                </div>

                <strong>
                  {payslipFile
                    ? payslipFile.name
                    : 'Choose a payslip file'}
                </strong>

                <span>
                  {payslipFile
                    ? 'File selected successfully'
                    : 'Click to browse PDF, JPG or PNG'}
                </span>

                <small>Maximum file size: 5 MB</small>
              </label>
            </div>

            <div className="payslip-upload-footer">
              <span>
                <ShieldCheck size={15} />
                Secure employee document
              </span>

              <button className="primary-btn" type="submit">
                <Plus size={16} />
                Upload Payslip
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="payslip-records-card">
        <div className="payslip-section-heading records-heading">
          <div>
            <h3>{isAdmin ? 'Payslip Records' : 'Available Payslips'}</h3>
            <p>{payslipRows.length} document(s) available</p>
          </div>

          <div className="payslip-count">
            <FileText size={16} />
            {payslipRows.length}
          </div>
        </div>

        <Table
          rows={payslipRows}
          columns={isAdmin
            ? ['name', 'pay_month', 'file_name', 'uploaded_at']
            : ['pay_month', 'file_name', 'uploaded_at']
          }
          empty="No payslips available"
          actions={row => (
            <div className="row-actions">
              <button
                className="approve"
                onClick={() => downloadPayslip(row.id, row.file_name)}
              >
                Download
              </button>

              {isAdmin && (
                <button
                  className="reject"
                  onClick={async () => {
                    if (!window.confirm('Delete this payslip?')) return;

                    try {
                      const res = await fetch(`${API}/payroll/${row.id}`, {
                        method: 'DELETE',
                        headers: {
                          Authorization: `Bearer ${localStorage.getItem('ap_token')}`
                        }
                      });

                      const body = await res.json().catch(() => ({}));
                      if (!res.ok) throw new Error(body.message || 'Delete failed');

                      refresh();
                    } catch (e) {
                      alert(e.message);
                    }
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          )}
        />
      </div>

    </div>
  );
}
  const filtered = rows.filter(r =>
    Object.values(r).join(' ').toLowerCase().includes(search.toLowerCase())
  );
    if (page === 'My Attendance') {
  return (
    <div className="flex flex-col gap-6">


      
      {/* console.log('Calendar attendance:', data.attendance); */}  


      <AttendanceCalendar
  attendance={data.attendance}
  corrections={data.corrections}
  onDateClick={(date) => {
    const record = data.attendance.find(
      r => String(r.work_date).slice(0, 10) === date
    );

    if (record?.status?.toLowerCase() === 'absent') {
      openModal('correction');
      setForm({
        work_date: date,
        requested_check_in: '',
        requested_check_out: '',
        reason: ''
      });
    }
  }}
/>

        <div className="panel glass table-panel">
          <div className="panel-heading">
            <div>
              <h3>Attendance Records</h3>
              <p>{rows.length} records found</p>
            </div>
          </div>

          <Table
            rows={rows.filter(r =>
              Object.values(r)
                .join(' ')
                .toLowerCase()
                .includes(search.toLowerCase())
            )}
            columns={cols}
            empty="No attendance records found"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="panel glass table-panel">
      <div className="panel-heading">
        <div>
          <h3>{page}</h3>
          <p>{rows.length} record{rows.length === 1 ? '' : 's'} found</p>
        </div>

  {page === 'Employees' && isAdmin && (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap'
  }}>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 12px',
      border: '1px solid rgba(128,128,128,0.25)',
      borderRadius: '10px',
      background: 'rgba(255,255,255,0.04)'
    }}>
      <CalendarDays size={18} style={{ opacity: 0.7 }} />
      <input
        type="month"
        value={attendanceMonth}
        onChange={e => setAttendanceMonth(e.target.value)}
        style={{
          border: 'none',
          outline: 'none',
          background: 'transparent',
          fontSize: '14px',
          cursor: 'pointer'
        }}
      />
    </div>

    <button
      className="primary-btn"
      onClick={() => downloadAttendanceReport()}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        borderRadius: '10px',
        padding: '10px 16px'
      }}
    >
      <FileText size={16} />
      Download All
    </button>
  </div>
)}
        {add && (
          <button className="primary-btn" onClick={() => openModal(add)}>
            <Plus size={16} />
            {add === 'employee'
              ? 'Add employee'
              : add === 'leave'
                ? 'Apply leave'
                : add === 'correction'
                  ? 'Request correction'
                  : 'Add payroll'}
          </button>
        )}
      </div>

      {page === 'Leave Requests' && isAdmin && (
        <div className="inline-actions">
          {rows.filter(x => x.status === 'Pending').map(x => (
            <span key={x.id} className="pending-chip">Pending #{x.id}</span>
          ))}
        </div>
      )}

      <Table
        rows={filtered}
        columns={cols}
        empty={`No ${page.toLowerCase()} records found`}
        actions={
  page === 'Employees' && isAdmin
    ? row => (
        <div className="row-actions">
          <button
            className="approve"
            onClick={() => downloadAttendanceReport(row.id)}
          >
            Download
          </button>
        </div>
      )
    : page === 'Leave Requests' && isAdmin
      ? row => (
          <div className="row-actions">
            <button
              className="approve"
              onClick={() => action(`/leaves/${row.id}/status`, 'PATCH', { status: 'Approved' })}
            >
              Approve
            </button>
            <button
              className="reject"
              onClick={() => action(`/leaves/${row.id}/status`, 'PATCH', { status: 'Rejected' })}
            >
              Reject
            </button>
          </div>
        )
      : page === 'Corrections' && isAdmin
        ? row => (
            <div className="row-actions">
              <button
                className="approve"
                onClick={() => action(`/corrections/${row.id}/status`, 'PATCH', { status: 'Approved' })}
              >
                Approve
              </button>
              <button
                className="reject"
                onClick={() => action(`/corrections/${row.id}/status`, 'PATCH', { status: 'Rejected' })}
              >
                Reject
              </button>
            </div>
          )
        : undefined
}
      />
    </div>
  );
}

function Table({ rows, columns, empty, actions }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map(c => <th key={c}>{c.replaceAll('_', ' ')}</th>)}
            {actions && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {rows.length
            ? rows.map((r, i) => (
                <tr key={r.id || i}>
                  {columns.map(c => <td key={c}>{cell(r[c], c)}</td>)}
                  {actions && <td>{actions(r)}</td>}
                </tr>
              ))
            : (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="empty-cell">
                  {empty}
                </td>
              </tr>
            )}
        </tbody>
      </table>
    </div>
  );
}

function cell(v, c) {
  if (v == null || v === '') return '—';

  if (c === 'status') {
    return <span className={`status-pill ${String(v).toLowerCase()}`}>{v}</span>;
  }

  if (['check_in', 'check_out', 'created_at'].includes(c) && v) {
    return new Date(v).toLocaleString([], {
      dateStyle: c === 'created_at' ? 'short' : undefined,
      timeStyle: 'short'
    });
  }

  if (['work_date', 'start_date', 'end_date'].includes(c)) {
    return String(v).slice(0, 10);
  }

  if (['gross_amount', 'deductions', 'net_amount'].includes(c)) {
    return '₹' + Number(v).toLocaleString('en-IN');
  }

  return String(v);
}

function Modal({ type, form, setForm, close, submit }) {
  const fields = type === 'employee'
    ? [
        ['name', 'Full name'],
        ['email', 'Email'],
        ['password', 'Temporary password'],
        ['department', 'Department'],
        ['designation', 'Designation']
      ]
    : type === 'leave'
      ? [
          ['leave_type', 'Leave type'],
          ['start_date', 'Start date', 'date'],
          ['end_date', 'End date', 'date'],
          ['reason', 'Reason']
        ]
      : type === 'correction'
        ? [
            ['work_date', 'Work date', 'date'],
            ['requested_check_in', 'Requested check-in'],
            ['requested_check_out', 'Requested check-out'],
            ['reason', 'Reason']
          ]
        : [
            ['user_id', 'Employee ID'],
            ['pay_month', 'Pay month (YYYY-MM)'],
            ['gross_amount', 'Gross amount'],
            ['deductions', 'Deductions']
          ];

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal glass" onClick={e => e.stopPropagation()}>
        <div className="panel-heading">
          <div>
            <h3>
              {type === 'employee'
                ? 'Add employee'
                : type === 'leave'
                  ? 'Apply for leave'
                  : type === 'correction'
                    ? 'Request attendance correction'
                    : 'Add payroll'}
            </h3>
            <p>Enter the details below</p>
          </div>

          <button className="icon-btn" onClick={close}>×</button>
        </div>

        <form
          autoComplete="off"
          onSubmit={e => {
            e.preventDefault();
            submit({ ...form, ...(type === 'employee' ? { role: 'employee' } : {}) });
          }}
        >
          {fields.map(([k, l, t]) => (
            <label key={k}>
              {l}

              <input
                type={t || (k === 'password' ? 'password' : 'text')}
                autoComplete={
                  type === 'employee'
                    ? k === 'email'
                      ? 'off'
                      : k === 'password'
                        ? 'new-password'
                        : 'off'
                    : 'off'
                }
                name={`portal_${type}_${k}`}
                value={form[k] || ''}
                onChange={e => setForm({ ...form, [k]: e.target.value })}
                required={k !== 'reason' && k !== 'deductions'}
              />
            </label>
          ))}

          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={close}>
              Cancel
            </button>
            <button className="primary-btn">Save record</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;
