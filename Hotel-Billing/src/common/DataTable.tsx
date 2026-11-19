import React, { useState, useEffect } from 'react';
import { Search, Inbox } from 'lucide-react';
import { Pagination } from './Pagination';
import { useCafeLanguage } from '../cafe/useCafeLanguage';

interface Column<T> {
  header: string;
  accessor?: keyof T;
  render?: (row: T) => React.ReactNode;
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  searchKey?: keyof T;
  searchPlaceholder?: string;
  actionButton?: React.ReactNode;
  emptyMessage?: string;
  pageSize?: number;
  pagination?: boolean;
}

export function DataTable<T extends { id?: number | string }>({
  columns,
  data,
  searchKey,
  searchPlaceholder = 'Search records...',
  actionButton,
  emptyMessage = 'No records found',
  pageSize = 15,
  pagination = true,
}: DataTableProps<T>) {
  const { tr } = useCafeLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredData = data.filter((item) => {
    if (!searchTerm || !searchKey) return true;
    const val = item[searchKey];
    if (val === undefined || val === null) return false;
    return String(val).toLowerCase().includes(searchTerm.toLowerCase());
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, data.length]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const validPage = Math.min(Math.max(1, currentPage), totalPages);

  const displayData = pagination
    ? filteredData.slice((validPage - 1) * pageSize, validPage * pageSize)
    : filteredData;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {(searchKey || actionButton) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          {searchKey && (
            <div style={{ maxWidth: '340px', width: '100%', position: 'relative', display: 'flex', alignItems: 'center' }}>
              <div style={{ position: 'absolute', left: '12px', color: 'var(--text-secondary, #787774)', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                <Search size={15} />
              </div>
              <input
                type="text"
                className="input"
                placeholder={tr(searchPlaceholder)}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '36px', height: '38px', fontSize: '0.85rem' }}
              />
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #787774)', fontWeight: 500 }}>
              {tr('Showing')} {filteredData.length === 0 ? 0 : (validPage - 1) * pageSize + 1}–{Math.min(validPage * pageSize, filteredData.length)} {tr('of')} {data.length} {tr('records')}
            </span>
            {actionButton && <div>{actionButton}</div>}
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    width: col.width,
                    fontSize: '0.75rem',
                    padding: '10px 14px',
                    fontWeight: 600,
                    color: 'var(--text-secondary, #787774)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  {tr(col.header)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-secondary, #787774)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <Inbox size={32} strokeWidth={1.5} color="#A8A29E" />
                    <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#57534E' }}>{tr(emptyMessage)}</span>
                  </div>
                </td>
              </tr>
            ) : (
              displayData.map((row, rowIdx) => (
                <tr key={row.id || rowIdx}>
                  {columns.map((col, colIdx) => (
                    <td key={colIdx} style={{ padding: '10px 14px', fontSize: '0.88rem', color: 'var(--text-primary, #37352F)' }}>
                      {col.render ? col.render(row) : col.accessor ? String(row[col.accessor] ?? '') : ''}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
        {pagination && filteredData.length > 0 && (
          <Pagination
            currentPage={validPage}
            totalItems={filteredData.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            alwaysShow={true}
          />
        )}
      </div>
    </div>
  );
}
