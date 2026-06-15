import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Card, CardBody } from '../components/Card';
import Button from '../components/Button';
import { useAuth } from '../auth/AuthContext';

export default function Bills() {
  const { user } = useAuth(); // get logged-in user and token
  const [bills, setBills] = useState([]);
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    if (!user?.token) return; // don't fetch if not logged in

    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${user.token}` };
        const [{ data: appts }, { data: myBills }] = await Promise.all([
          api.get('/appointments', { headers }),
          api.get('/bills/my', { headers })
        ]);
        setAppointments(appts);
        setBills(myBills);
      } catch (err) {
        console.error('Error fetching bills:', err);
      }
    };

    fetchData();
  }, [user?.token]);

  const generate = async (appointmentId) => {
    if (!user?.token) return;
    try {
      const headers = { Authorization: `Bearer ${user.token}` };
      const { data } = await api.post(`/bills/${appointmentId}/generate`, {}, { headers });
      setBills(prev => [data, ...prev.filter(b => b.appointment_id !== appointmentId)]);
    } catch (err) {
      console.error('Error generating bill:', err);
    }
  };

  if (!user?.token) {
    return <p className="text-center text-gray-600 mt-10">Please login to view your bills.</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Bills</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <CardBody>
            <h2 className="font-semibold mb-3">Appointments</h2>
            <div className="space-y-2">
              {appointments.map(a => (
                <div key={a.id} className="flex items-center justify-between border rounded-md p-3">
                  <div>
                    <div className="text-sm font-medium">{a.pet_name}</div>
                    <div className="text-xs text-gray-600">{new Date(a.end_at).toLocaleString()}</div>
                  </div>
                  <Button onClick={() => generate(a.id)}>Generate Bill</Button>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="font-semibold mb-3">My Bills</h2>
            <div className="space-y-2">
              {bills.map(b => (
                <div key={b.id} className="flex items-center justify-between border rounded-md p-3">
                  <div>
                    <div className="text-sm font-medium">Total: ₹{(b.total_cents / 100).toFixed(2)}</div>
                    <div className="text-xs text-gray-600">{new Date(b.generated_at).toLocaleString()}</div>
                  </div>
                  <div className={`text-xs ${b.paid ? 'text-green-700' : 'text-red-700'}`}>{b.paid ? 'Paid' : 'Unpaid'}</div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
