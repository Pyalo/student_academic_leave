
import { useEffect, useState } from 'react';
import './App.css';

const API_BASE = 'http://127.0.0.1:8000/api/';

const initialForm = {
    leave_type: 'Academic',
    start_date: '',
    end_date: '',
    reason: '',
};

function App() {
    const [token, setToken] = useState(
        () => sessionStorage.getItem('student_token') || ''
    );

    const [student, setStudent] = useState(() => {
        const savedStudent = sessionStorage.getItem('student_details');
        return savedStudent ? JSON.parse(savedStudent) : null;
    });

    const [page, setPage] = useState('login');

    const [authForm, setAuthForm] = useState({
        full_name: '',
        registration_number: '',
        email: '',
        password: '',
    });

    const [form, setForm] = useState(initialForm);
    const [applications, setApplications] = useState([]);

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [authLoading, setAuthLoading] = useState(false);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Load the student's applications after login.
    useEffect(() => {
        if (token) {
            getApplications(token);
        } else {
            setApplications([]);
        }
    }, [token]);

    const getApplications = async (authToken = token) => {
        if (!authToken) return;

        setLoading(true);
        setError('');

        try {
            const response = await fetch(
                `${API_BASE}leave-applications/`,
                {
                    headers: {
                        Authorization: `Token ${authToken}`,
                    },
                }
            );

            if (response.status === 401) {
                logout();
                throw new Error('Your session has expired. Please log in again.');
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || 'Unable to retrieve applications.'
                );
            }

            setApplications(
                Array.isArray(data) ? data : data.results || []
            );

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAuthChange = (e) => {
        const { name, value } = e.target;

        setAuthForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleAuthentication = async (e) => {
        e.preventDefault();

        setAuthLoading(true);
        setError('');
        setSuccess('');

        const isRegistering = page === 'register';

        const endpoint = isRegistering ? 'register/' : 'login/';

        const payload = isRegistering
            ? authForm
            : {
                registration_number: authForm.registration_number,
                password: authForm.password,
            };

        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                const messages = Object.entries(data)
                    .map(([field, messages]) => {
                        const value = Array.isArray(messages)
                            ? messages.join(' ')
                            : messages;

                        return `${field}: ${value}`;
                    })
                    .join('\n');

                throw new Error(
                    messages || 'Authentication failed.'
                );
            }

            sessionStorage.setItem('student_token', data.token);

            const studentDetails = {
                student_name: data.student_name,
                registration_number: data.registration_number,
            };

            sessionStorage.setItem(
                'student_details',
                JSON.stringify(studentDetails)
            );

            setStudent(studentDetails);
            setToken(data.token);
            setAuthForm({
                full_name: '',
                registration_number: '',
                email: '',
                password: '',
            });

            setPage('dashboard');
            setSuccess(
                isRegistering
                    ? 'Your account has been created successfully!'
                    : 'Welcome back! You have logged in successfully.'
            );

        } catch (err) {
            setError(err.message);
        } finally {
            setAuthLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setSubmitting(true);
        setError('');
        setSuccess('');

        if (form.end_date < form.start_date) {
            setError('End date cannot be before start date.');
            setSubmitting(false);
            return;
        }

        try {
            const response = await fetch(
                `${API_BASE}leave-applications/`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Token ${token}`,
                    },
                    body: JSON.stringify(form),
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                logout();
                throw new Error('Please log in again to submit an application.');
            }

            if (!response.ok) {
                throw new Error(
                    Object.entries(data)
                        .map(([field, messages]) =>
                            `${field}: ${
                                Array.isArray(messages)
                                    ? messages.join(' ')
                                    : messages
                            }`
                        )
                        .join('\n') || 'Unable to submit application.'
                );
            }

            setSuccess('Your leave application was submitted successfully!');
            setForm({ ...initialForm });

            await getApplications(token);

        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const logout = () => {
        sessionStorage.removeItem('student_token');
        sessionStorage.removeItem('student_details');

        setToken('');
        setStudent(null);
        setApplications([]);
        setForm(initialForm);
        setPage('login');
        setError('');
        setSuccess('');
    };

    const changePage = (newPage) => {
        setPage(newPage);
        setError('');
        setSuccess('');
        setAuthForm({
            full_name: '',
            registration_number: '',
            email: '',
            password: '',
        });
    };


    if (!token) {
        return (
            <div className="auth-page" >
                 <img
                src="/background.png"
                alt=""
                className="auth-background"
            />
                <div className="auth-card">
                    <div className="auth-brand">
                        <div className="auth-logo">SA</div>
                        <h1>Student Academic Leave System</h1>
                        <p>Manage your academic leave applications with ease.</p>
                    </div>

                    <div className="auth-tabs">
                        <button
                            type="button"
                            className={page === 'login' ? 'active' : ''}
                            onClick={() => changePage('login')}
                        >
                            Sign In
                        </button>

                        <button
                            type="button"
                            className={page === 'register' ? 'active' : ''}
                            onClick={() => changePage('register')}
                        >
                            Register
                        </button>
                    </div>

                    <div className="auth-heading">
                        <h2>
                            {page === 'login'
                                ? 'Welcome Back'
                                : 'Create Your Account'}
                        </h2>

                        <p>
                            {page === 'login'
                                ? 'Sign in to access your student dashboard.'
                                : 'Register to start managing your leave applications.'}
                        </p>
                    </div>

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleAuthentication}>

                        {page === 'register' && (
                            <>
                                <div className="form-group">
                                    <label>Full Name</label>
                                    <input
                                        type="text"
                                        name="full_name"
                                        placeholder="Enter your full name"
                                        value={authForm.full_name}
                                        onChange={handleAuthChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email"
                                        value={authForm.email}
                                        onChange={handleAuthChange}
                                        required
                                    />
                                </div>
                            </>
                        )}

                        <div className="form-group">
                            <label>Registration Number</label>
                            <input
                                type="text"
                                name="registration_number"
                                placeholder="Enter registration number"
                                value={authForm.registration_number}
                                onChange={handleAuthChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                name="password"
                                placeholder="Enter your password"
                                value={authForm.password}
                                onChange={handleAuthChange}
                                minLength={8}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={authLoading}
                        >
                            {authLoading
                                ? 'Please wait...'
                                : page === 'login'
                                    ? 'Sign In'
                                    : 'Create Account'}
                        </button>

                    </form>

                    <div className="auth-footer">
                        {page === 'login'
                            ? "Don't have an account?"
                            : 'Already have an account?'}

                        <button
                            type="button"
                            onClick={() =>
                                changePage(
                                    page === 'login' ? 'register' : 'login'
                                )
                            }
                        >
                            {page === 'login' ? 'Register here' : 'Sign in'}
                        </button>
                    </div>

                </div>
            </div>
        );
    }


    return (
        <div className="container">

            <header className="page-header dashboard-header">
                <div>
                    <h1>Student Academic Leave System</h1>
                    <p>Manage your academic leave applications with ease.</p>
                </div>

                <div className="student-profile">
                    <div>
                        <strong>{student?.student_name}</strong>
                        <small>{student?.registration_number}</small>
                    </div>

                    <button
                        type="button"
                        className="logout-button"
                        onClick={logout}
                    >
                        Logout
                    </button>
                </div>
            </header>

            {success && (
                <div className="success-message">
                    {success}
                </div>
            )}

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            <section className="form-section">

                <h2>Apply for Academic Leave</h2>

                <form onSubmit={handleSubmit}>

                    <div className="form-group">
                        <label>Student Name</label>
                        <input
                            type="text"
                            value={student?.student_name || ''}
                            readOnly
                        />
                    </div>

                    <div className="form-group">
                        <label>Registration Number</label>
                        <input
                            type="text"
                            value={student?.registration_number || ''}
                            readOnly
                        />
                    </div>

                    <div className="form-group">
                        <label>Leave Type</label>
                        <select
                            name="leave_type"
                            value={form.leave_type}
                            onChange={handleFormChange}
                        >
                            <option value="Academic">Academic Leave</option>
                            <option value="Medical">Medical Leave</option>
                            <option value="Personal">Personal Leave</option>
                            <option value="Emergency">Emergency Leave</option>
                        </select>
                    </div>

                    <div className="date-grid">
                        <div className="form-group">
                            <label>Start Date</label>
                            <input
                                type="date"
                                name="start_date"
                                value={form.start_date}
                                onChange={handleFormChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>End Date</label>
                            <input
                                type="date"
                                name="end_date"
                                value={form.end_date}
                                onChange={handleFormChange}
                                min={form.start_date || undefined}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Reason for Leave</label>
                        <textarea
                            name="reason"
                            placeholder="Explain why you are requesting leave"
                            value={form.reason}
                            onChange={handleFormChange}
                            rows="4"
                            required
                        />
                    </div>

                    <button type="submit" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Application'}
                    </button>

                </form>
            </section>

            <section className="applications-section">

                <div className="section-heading">
                    <div>
                        <h2>My Leave Applications</h2>
                        <p>View and track your submitted applications.</p>
                    </div>

                    <button
                        type="button"
                        className="refresh-button"
                        onClick={() => getApplications()}
                    >
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <p>Loading applications...</p>
                ) : applications.length === 0 ? (
                    <div className="empty-state">
                        <h3>No applications yet</h3>
                        <p>Your submitted leave applications will appear here.</p>
                    </div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Registration No.</th>
                                    <th>Leave Type</th>
                                    <th>Start Date</th>
                                    <th>End Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {applications.map((application) => (
                                    <tr key={application.id}>
                                        <td>{application.student_name}</td>
                                        <td>{application.registration_number}</td>
                                        <td>{application.leave_type}</td>
                                        <td>{application.start_date}</td>
                                        <td>{application.end_date}</td>
                                        <td>
                                            <span
                                                className={`status ${application.status?.toLowerCase()}`}
                                            >
                                                {application.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <p className="application-count">
                    Total applications: {applications.length}
                </p>

            </section>

        </div>
    );
}

export default App;
