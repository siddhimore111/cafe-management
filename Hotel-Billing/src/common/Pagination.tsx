import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  alwaysShow?: boolean;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize = 15,
  onPageChange,
  alwaysShow = true,
}) => {
  const { tr } = useCafeLanguage();
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (!alwaysShow && totalPages <= 1) return null;
  if (totalItems === 0) return null;

  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(validCurrentPage * pageSize, totalItems);

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (validCurrentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (validCurrentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', validCurrentPage - 1, validCurrentPage, validCurrentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 18px',
        borderTop: '1px solid #E9E9E7',
        background: '#FAFAF9',
        borderBottomLeftRadius: '10px',
        borderBottomRightRadius: '10px',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ fontSize: '0.82rem', color: '#64748B', fontWeight: 500 }}>
        {tr('Showing')} <strong style={{ color: '#1E293B' }}>{startItem}</strong> {tr('to')}{' '}
        <strong style={{ color: '#1E293B' }}>{endItem}</strong> {tr('of')}{' '}
        <strong style={{ color: '#1E293B' }}>{totalItems}</strong> {tr('entries')}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          type="button"
          onClick={() => onPageChange(validCurrentPage - 1)}
          disabled={validCurrentPage <= 1}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            border: '1px solid #E2E8F0',
            background: '#FFFFFF',
            color: validCurrentPage <= 1 ? '#CBD5E1' : '#334155',
            cursor: validCurrentPage <= 1 ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
          }}
          title={tr('Previous Page')}
        >
          <ChevronLeft size={16} />
        </button>

        {getPageNumbers().map((p, idx) =>
          typeof p === 'number' ? (
            <button
              key={idx}
              type="button"
              onClick={() => onPageChange(p)}
              style={{
                minWidth: '36px',
                height: '36px',
                padding: '0 10px',
                borderRadius: '8px',
                border: validCurrentPage === p ? '1px solid var(--primary, #3366CC)' : '1px solid #E2E8F0',
                background: validCurrentPage === p ? 'var(--primary, #3366CC)' : '#FFFFFF',
                color: validCurrentPage === p ? '#FFFFFF' : '#334155',
                fontSize: '0.85rem',
                fontWeight: validCurrentPage === p ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: validCurrentPage === p ? '0 2px 4px rgba(51, 102, 204, 0.25)' : '0 1px 2px rgba(0, 0, 0, 0.04)',
              }}
            >
              {p}
            </button>
          ) : (
            <span key={idx} style={{ padding: '0 6px', color: '#94A3B8', fontSize: '0.85rem' }}>
              ...
            </span>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(validCurrentPage + 1)}
          disabled={validCurrentPage >= totalPages}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            border: '1px solid #E2E8F0',
            background: '#FFFFFF',
            color: validCurrentPage >= totalPages ? '#CBD5E1' : '#334155',
            cursor: validCurrentPage >= totalPages ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
          }}
          title={tr('Next Page')}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
