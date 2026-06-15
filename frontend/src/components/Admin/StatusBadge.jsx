import React from 'react';

export default function StatusBadge({ status, type = 'appointment' }) {
  const getStatusConfig = () => {
    if (type === 'appointment') {
      switch (status) {
        case 'booked':
          return { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Booked' };
        case 'under_care':
          return { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Under Care' };
        case 'medication_given':
          return { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Medication Given' };
        case 'completed':
          return { bg: 'bg-green-100', text: 'text-green-800', label: 'Completed' };
        case 'cancelled':
          return { bg: 'bg-red-100', text: 'text-red-800', label: 'Cancelled' };
        default:
          return { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
      }
    } else if (type === 'payment') {
      switch (status) {
        case true:
        case 1:
          return { bg: 'bg-green-100', text: 'text-green-800', label: 'Paid' };
        case false:
        case 0:
          return { bg: 'bg-red-100', text: 'text-red-800', label: 'Unpaid' };
        default:
          return { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Unknown' };
      }
    } else if (type === 'service') {
      switch (status) {
        case true:
        case 1:
          return { bg: 'bg-green-100', text: 'text-green-800', label: 'Active' };
        case false:
        case 0:
          return { bg: 'bg-red-100', text: 'text-red-800', label: 'Inactive' };
        default:
          return { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Unknown' };
      }
    }
    return { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
  };

  const config = getStatusConfig();

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}

