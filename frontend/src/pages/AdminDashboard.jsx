import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import api from '../lib/api';
import AdminTable from '../components/Admin/AdminTable';
import StatusBadge from '../components/Admin/StatusBadge';
import AdminModal from '../components/Admin/AdminModal';
import ServiceForm from '../components/Admin/ServiceForm';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Data states
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);
  const [services, setServices] = useState([]);

  // Search states
  const [userSearch, setUserSearch] = useState('');
  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [billSearch, setBillSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');

  // Modal states
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAppointments: 0,
    totalRevenue: 0,
    pendingAppointments: 0
  });

  // If user is not admin - short circuit
  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">You need admin privileges to access this page.</p>
        </div>
      </div>
    );
  }

  // Helper: perform GET with JWT and fallback paths
  const getWithAuthFallback = async (paths = []) => {
    const headers = {};
    if (user?.token) {
      headers.Authorization = `Bearer ${user.token}`;
    }
    let lastError = null;
    for (const p of paths) {
      try {
        const res = await api.get(p, { headers });
        return res;
      } catch (err) {
        lastError = err;
        // If 404 try next fallback, otherwise abort and throw
        const status = err?.response?.status;
        if (status && status !== 404) {
          throw err;
        }
        // otherwise continue to next path
      }
    }
    // none succeeded
    throw lastError || new Error('All requests failed');
  };

  // Fetch all data
  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Use fallback for users path (try /users then /admin/users)
      const usersResponse = await getWithAuthFallback(['/users', '/admin/users']);
      setUsers(usersResponse.data);

      // appointments - try common endpoints with fallback
      const appointmentsResponse = await getWithAuthFallback([
        '/appointments/admin/all',
        '/admin/appointments/all',
        '/appointments'
      ]);
      setAppointments(appointmentsResponse.data);

      // bills - try common endpoints with fallback
      const billsResponse = await getWithAuthFallback([
        '/bills/admin/all',
        '/admin/bills/all',
        '/bills'
      ]);
      setBills(billsResponse.data);

      // services - try
      const servicesResponse = await getWithAuthFallback(['/services', '/admin/services']);
      setServices(servicesResponse.data);

      // Calculate stats
      const totalUsers = Array.isArray(usersResponse.data) ? usersResponse.data.length : 0;
      const totalAppointments = Array.isArray(appointmentsResponse.data) ? appointmentsResponse.data.length : 0;
      const pendingAppointments = (appointmentsResponse.data || []).filter(apt =>
        ['booked', 'under_care'].includes(apt.status)
      ).length;
      const totalRevenue = (billsResponse.data || []).reduce((sum, bill) =>
        sum + (bill.paid ? (bill.total_cents || 0) : 0), 0
      );

      setStats({
        totalUsers,
        totalAppointments,
        totalRevenue,
        pendingAppointments
      });

    } catch (err) {
      console.error('Error fetching admin data:', err);
      // Prefer server-provided message if available
      const serverMsg = err?.response?.data?.error || err?.response?.data?.message;
      setError(serverMsg || err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  // Run fetch when component mounts and whenever user changes (token available)
  useEffect(() => {
    if (user?.token) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.token]);

  // Update appointment status
  const updateAppointmentStatus = async (appointmentId, newStatus) => {
    try {
      const headers = user?.token ? { Authorization: `Bearer ${user.token}` } : {};
      await api.patch(`/appointments/${appointmentId}/status`, { status: newStatus }, { headers });
      setAppointments(prev => prev.map(apt =>
        apt.id === appointmentId ? { ...apt, status: newStatus } : apt
      ));
    } catch (err) {
      console.error('Error updating appointment status:', err);
      setError(err?.response?.data?.error || 'Failed to update appointment status');
    }
  };

  // Mark bill as paid
  const markBillAsPaid = async (billId) => {
    try {
      const headers = user?.token ? { Authorization: `Bearer ${user.token}` } : {};
      await api.patch(`/bills/${billId}/paid`, {}, { headers });
      setBills(prev => prev.map(bill =>
        bill.id === billId ? { ...bill, paid: 1 } : bill
      ));
    } catch (err) {
      console.error('Error marking bill as paid:', err);
      setError(err?.response?.data?.error || 'Failed to mark bill as paid');
    }
  };

  // Service management
  const handleCreateService = async (serviceData) => {
    try {
      const headers = user?.token ? { Authorization: `Bearer ${user.token}` } : {};
      const response = await api.post('/services', serviceData, { headers });
      setServices(prev => [...prev, response.data]);
      setShowServiceModal(false);
    } catch (err) {
      console.error('Error creating service:', err);
      setError(err?.response?.data?.error || 'Failed to create service');
    }
  };

  const handleUpdateService = async (serviceData) => {
    try {
      const headers = user?.token ? { Authorization: `Bearer ${user.token}` } : {};
      const response = await api.put(`/services/${editingService.id}`, serviceData, { headers });
      setServices(prev => prev.map(service =>
        service.id === editingService.id ? response.data : service
      ));
      setShowServiceModal(false);
      setEditingService(null);
    } catch (err) {
      console.error('Error updating service:', err);
      setError(err?.response?.data?.error || 'Failed to update service');
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;

    try {
      const headers = user?.token ? { Authorization: `Bearer ${user.token}` } : {};
      await api.delete(`/services/${serviceId}`, { headers });
      setServices(prev => prev.filter(service => service.id !== serviceId));
    } catch (err) {
      console.error('Error deleting service:', err);
      setError(err?.response?.data?.error || 'Failed to delete service');
    }
  };

  // Filter data based on search
  const filteredUsers = users.filter(u =>
    (u.full_name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredAppointments = appointments.filter(appointment =>
    (appointment.pet_name || '').toLowerCase().includes(appointmentSearch.toLowerCase()) ||
    (appointment.user_name || '').toLowerCase().includes(appointmentSearch.toLowerCase()) ||
    (appointment.status || '').toLowerCase().includes(appointmentSearch.toLowerCase())
  );

  const filteredBills = bills.filter(bill =>
    (bill.appointment_id || '').toString().includes(billSearch.toLowerCase()) ||
    ((bill.paid ? 'paid' : 'unpaid').includes(billSearch.toLowerCase()))
  );

  const filteredServices = services.filter(service =>
    (service.name || '').toLowerCase().includes(serviceSearch.toLowerCase()) ||
    ((service.description || '').toLowerCase().includes(serviceSearch.toLowerCase()))
  );

  // Table columns configuration
  const userColumns = [
    { header: 'ID', key: 'id' },
    { header: 'Name', key: 'full_name' },
    { header: 'Email', key: 'email' },
    {
      header: 'Role', key: 'role', render: (u) => (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
          u.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
        }`}>
          {u.role}
        </span>
      )
    },
    { header: 'Joined', key: 'created_at', render: (u) => new Date(u.created_at).toLocaleDateString() }
  ];

  const appointmentColumns = [
    { header: 'ID', key: 'id' },
    { header: 'Pet', key: 'pet_name' },
    { header: 'Owner', key: 'user_name' },
    { header: 'Date', key: 'start_at', render: (apt) => new Date(apt.start_at).toLocaleDateString() },
    { header: 'Time', key: 'start_at', render: (apt) => new Date(apt.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    {
      header: 'Status', key: 'status', render: (apt) => (
        <div className="flex items-center space-x-2">
          <StatusBadge status={apt.status} type="appointment" />
          <select
            value={apt.status}
            onChange={(e) => updateAppointmentStatus(apt.id, e.target.value)}
            className="text-xs border border-gray-300 rounded px-1 py-0.5"
          >
            <option value="booked">Booked</option>
            <option value="under_care">Under Care</option>
            <option value="medication_given">Medication Given</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      )
    }
  ];

  const billColumns = [
    { header: 'ID', key: 'id' },
    { header: 'Appointment ID', key: 'appointment_id' },
    { header: 'Total', key: 'total_cents', render: (bill) => `₹${((bill.total_cents || 0) / 100).toFixed(2)}` },
    {
      header: 'Status', key: 'paid', render: (bill) => (
        <div className="flex items-center space-x-2">
          <StatusBadge status={bill.paid} type="payment" />
          {!bill.paid && (
            <button
              onClick={() => markBillAsPaid(bill.id)}
              className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
            >
              Mark Paid
            </button>
          )}
        </div>
      )
    },
    { header: 'Generated', key: 'generated_at', render: (bill) => new Date(bill.generated_at).toLocaleDateString() }
  ];

  const serviceColumns = [
    { header: 'ID', key: 'id' },
    { header: 'Name', key: 'name' },
    { header: 'Description', key: 'description', render: (service) => service.description ? service.description.substring(0, 50) + '...' : '-' },
    { header: 'Price', key: 'price_cents', render: (service) => `₹${((service.price_cents || 0) / 100).toFixed(2)}` },
    { header: 'Status', key: 'active', render: (service) => <StatusBadge status={service.active} type="service" /> },
    {
      header: 'Actions', key: 'actions', render: (service) => (
        <div className="flex space-x-2">
          <button
            onClick={() => {
              setEditingService(service);
              setShowServiceModal(true);
            }}
            className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
          >
            Edit
          </button>
          <button
            onClick={() => handleDeleteService(service.id)}
            className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Manage users, appointments, and services</p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Users</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.totalUsers}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Appointments</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.totalAppointments}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Revenue</dt>
                    <dd className="text-lg font-medium text-gray-900">₹{(stats.totalRevenue / 100).toFixed(2)}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Pending Appointments</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.pendingAppointments}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <nav className="flex space-x-8">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'users', label: 'Users' },
              { id: 'appointments', label: 'Appointments' },
              { id: 'bills', label: 'Bills' },
              { id: 'services', label: 'Services' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-brand-500 text-brand-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AdminTable
                title="Recent Appointments"
                data={appointments.slice(0, 5)}
                columns={appointmentColumns}
                loading={loading}
                error={error}
                emptyMessage="No recent appointments"
              />
              <AdminTable
                title="Recent Bills"
                data={bills.slice(0, 5)}
                columns={billColumns}
                loading={loading}
                error={error}
                emptyMessage="No recent bills"
              />
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <AdminTable
            title="All Users"
            data={filteredUsers}
            columns={userColumns}
            loading={loading}
            error={error}
            searchTerm={userSearch}
            onSearchChange={setUserSearch}
            searchPlaceholder="Search users by name or email..."
            emptyMessage="No users found"
          />
        )}

        {activeTab === 'appointments' && (
          <AdminTable
            title="All Appointments"
            data={filteredAppointments}
            columns={appointmentColumns}
            loading={loading}
            error={error}
            searchTerm={appointmentSearch}
            onSearchChange={setAppointmentSearch}
            searchPlaceholder="Search appointments by pet, owner, or status..."
            emptyMessage="No appointments found"
          />
        )}

        {activeTab === 'bills' && (
          <AdminTable
            title="All Bills"
            data={filteredBills}
            columns={billColumns}
            loading={loading}
            error={error}
            searchTerm={billSearch}
            onSearchChange={setBillSearch}
            searchPlaceholder="Search bills by ID or status..."
            emptyMessage="No bills found"
          />
        )}

        {activeTab === 'services' && (
          <AdminTable
            title="All Services"
            data={filteredServices}
            columns={serviceColumns}
            loading={loading}
            error={error}
            searchTerm={serviceSearch}
            onSearchChange={setServiceSearch}
            searchPlaceholder="Search services by name or description..."
            emptyMessage="No services found"
            actions={
              <button
                onClick={() => {
                  setEditingService(null);
                  setShowServiceModal(true);
                }}
                className="bg-brand-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
              >
                Add Service
              </button>
            }
          />
        )}

        {/* Service Modal */}
        <AdminModal
          isOpen={showServiceModal}
          onClose={() => {
            setShowServiceModal(false);
            setEditingService(null);
          }}
          title={editingService ? 'Edit Service' : 'Add New Service'}
        >
          <ServiceForm
            service={editingService}
            onSubmit={editingService ? handleUpdateService : handleCreateService}
            onCancel={() => {
              setShowServiceModal(false);
              setEditingService(null);
            }}
          />
        </AdminModal>
      </div>
    </div>
  );
}
