import React from 'react';

export default function AdminTable({
  title,
  data = [],
  columns = [],
  loading = false,
  error = null,
  searchTerm = '',
  onSearchChange = null,
  searchPlaceholder = 'Search...',
  emptyMessage = 'No items found',
  actions = null
}) {
  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="px-4 py-3 sm:px-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-gray-900">{title}</h2>
        </div>
        <div className="flex items-center space-x-3">
          {onSearchChange && (
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="border rounded-md px-3 py-1 text-sm w-60"
            />
          )}
          {actions}
        </div>
      </div>

      <div className="border-t border-gray-100">
        {loading ? (
          <div className="p-6 text-center text-sm text-gray-500">Loading...</div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-red-600">{error}</div>
        ) : data.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-500">{emptyMessage}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.map((row) => (
                  <tr key={row.id || JSON.stringify(row)}>
                    {columns.map((col) => (
                      <td key={col.key} className="px-6 py-3 whitespace-nowrap text-sm text-gray-700">
                        {typeof col.render === 'function' ? col.render(row) : (row[col.key] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

