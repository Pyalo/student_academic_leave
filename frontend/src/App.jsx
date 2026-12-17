
import { useEffect, useState } from 'react';
import './App.css';

// Components
import Sidebar from './Components/Sidebar';
import Header from './Components/Header';

// Pages
import Dashboard from './pages/Dashboard';
import ApplyLeave from './pages/ApplyLeave';
import MyApplications from './pages/MyApplications';
import MyProfile from './pages/MyProfile';

const API_BASE = 'http://127.0.0.1:8000/api/';

const initialForm = {
    leave_type: 'Academic',
    start_date: '',
    end_date: '',
    reason: '',
    supporting_document: null,
};

function App() {
    const [token, setToken] = useState(
        () => sessionStorage.getItem('student_token') || ''
    );

    const [student, setStudent] = useState(() => {
        const savedStudent = sessionStorage.getItem('student_details');
        return savedStudent ? JSON.parse(savedStudent) : null;
    });

    const [page, setPage] = useState(
        () => sessionStorage.getItem('student_token')
            ? 'dashboard'
            : 'login'
    );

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

    // Fetch applications after login.
    useEffect(() => {
        if (token) {
            getApplications(token);
        } else {
            setApplications([]);
        }
    }, [token]);

    // Retrieve the logged-in student's applications.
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
                throw new Error(
                    'Your session has expired. Please log in again.'
                );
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

    // Handle authentication form changes.
    const handleAuthChange = (e) => {
        const { name, value } = e.target;

        setAuthForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Handle text fields and supporting-document uploads.
    const handleFormChange = (e) => {
        const { name, value, files } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: files ? files[0] || null : value,
        }));
    };

    // Login and registration.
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
            const response = await fetch(
                `${API_BASE}${endpoint}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload),
                }
            );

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
                email: data.email || authForm.email || '',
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

    // Submit a leave application, including an optional document.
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

        const file = form.supporting_document;

        if (file) {
            const allowedTypes = [
                'application/pdf',
                'image/jpeg',
                'image/png',
            ];

            if (!allowedTypes.includes(file.type)) {
                setError('Please upload a PDF, JPG or PNG document.');
                setSubmitting(false);
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                setError('Supporting document must not exceed 5MB.');
                setSubmitting(false);
                return;
            }
        }

        try {
            const formData = new FormData();

            formData.append('leave_type', form.leave_type);
            formData.append('start_date', form.start_date);
            formData.append('end_date', form.end_date);
            formData.append('reason', form.reason);

            if (file) {
                formData.append('supporting_document', file);
            }

            const response = await fetch(
                `${API_BASE}leave-applications/`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Token ${token}`,
                    },
                    body: formData,
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                logout();
                throw new Error(
                    'Please log in again to submit an application.'
                );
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

            setSuccess(
                'Your leave application was submitted successfully!'
            );

            setForm({ ...initialForm });

            // Refresh the applications after successful submission.
            await getApplications(token);

            // Return to My Applications.
            setPage('applications');

        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Logout.
    const logout = () => {
        sessionStorage.removeItem('student_token');
        sessionStorage.removeItem('student_details');

        setToken('');
        setStudent(null);
        setApplications([]);
        setForm({ ...initialForm });
        setPage('login');
        setError('');
        setSuccess('');
    };

    // Switch between login and registration.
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

    // Navigate between dashboard pages.
    const navigateTo = (newPage) => {
        setPage(newPage);
        setError('');
        setSuccess('');
    };

    // LOGIN AND REGISTRATION SCREENS
    if (!token) {
        return (
            <div className="auth-page">
                <div className="auth-card">

                    <div className="auth-brand">
                        <div className="auth-logo">SA</div>
                        <h1>Student Academic Leave System</h1>
                        <p>
                            Manage your academic leave applications with ease.
                        </p>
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

    // STUDENT DASHBOARD
    const pageTitles = {
        dashboard: 'Dashboard',
        apply: 'Apply for Leave',
        applications: 'My Applications',
        profile: 'My Profile',
    };

    return (
        <div className="app-shell">

            <Sidebar
                activePage={page}
                onNavigate={navigateTo}
                onLogout={logout}
                student={student}
            />

            <main className="app-main">

                <Header
                    title={pageTitles[page] || 'Dashboard'}
                    student={student}
                />

                <div className="dashboard-notifications">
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
                </div>

                {page === 'dashboard' && (
                    <Dashboard
                        applications={applications}
                        student={student}
                        onNavigate={navigateTo}
                    />
                )}

                {page === 'apply' && (
                    <ApplyLeave
                        form={form}
                        setForm={setForm}
                        handleSubmit={handleSubmit}
                        submitting={submitting}
                    />
                )}

                {page === 'applications' && (
                    <MyApplications
                        applications={applications}
                        loading={loading}
                        onRefresh={() => getApplications()}
                    />
                )}

                {page === 'profile' && (
                    <MyProfile student={student} />
                )}

            </main>
        </div>
    );
}

export default App;
