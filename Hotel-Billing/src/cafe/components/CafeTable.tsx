import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
} from 'lucide-react';

export interface CafeTableColumn<T> {
  id?: string;
  key?: string;
  header: string | React.ReactNode;
  accessor?: keyof T | ((row: T) => React.ReactNode);
  render?: (row: T, index: number) => React.ReactNode;
  width?: string | number;
  minWidth?: string | number;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  sortKey?: keyof T;
}

export interface CafeTablePaginationConfig {
  pageSize?: number;
  currentPage?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  showSummary?: boolean;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  showPageSizeSelect?: boolean;
}

export interface CafeTableProps<T> {
  columns: CafeTableColumn<T>[];
  data: T[];
  keyExtractor?: (item: T, index: number) => string | number;
  loading?: boolean;
  emptyState?: {
    icon?: React.ReactNode;
    title?: string;
    description?: string;
    action?: React.ReactNode;
  };
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  pagination?: CafeTablePaginationConfig | boolean;
  minWidth?: string | number;
  stickyHeader?: boolean;
  highlightHover?: boolean;
  striped?: boolean;
  compact?: boolean;
  onRowClick?: (item: T, index: number) => void;
  className?: string;
  style?: React.CSSProperties;
  headerRight?: React.ReactNode;
  caption?: string | React.ReactNode;
}

export function CafeTable<T extends Record<string, any>>({
  columns,
  data = [],
  keyExtractor = (item, index) => item?.id ?? item?._id ?? index,
  loading = false,
  emptyState = {
    title: 'No records found',
    description: 'There are no transactions or records to display at this moment.',
  },
  emptyMessage,
  emptyIcon,
  pagination,
  minWidth = '750px',
  stickyHeader = false,
  highlightHover = true,
  striped = true,
  compact = false,
  onRowClick,
  className = '',
  style,
  headerRight,
  caption,
}: CafeTableProps<T>) {
  const effectiveEmptyState = useMemo(() => {
    if (emptyMessage || emptyIcon) {
      return {
        icon: emptyIcon || emptyState?.icon,
        title: emptyMessage || emptyState?.title || 'No records found',
        description: emptyMessage ? '' : (emptyState?.description || ''),
        action: emptyState?.action,
      };
    }
    return emptyState;
  }, [emptyState, emptyMessage, emptyIcon]);
  // Sort state
  const [sortField, setSortField] = useState<keyof T | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Internal client pagination state
  const isPaginationEnabled = pagination !== false && (Boolean(pagination) || (pagination === undefined && data.length > 0));
  const paginationObj: CafeTablePaginationConfig =
    typeof pagination === 'object' && pagination !== null ? pagination : {};

  const [internalPage, setInternalPage] = useState<number>(1);
  const [internalPageSize, setInternalPageSize] = useState<number>(paginationObj.pageSize || 15);

  const pageSizeOptions = paginationObj.pageSizeOptions || [10, 15, 25, 50, 100];
  const isServerPagination = Boolean(paginationObj.onPageChange);

  const activePageSize = isServerPagination
    ? paginationObj.pageSize || 15
    : internalPageSize;

  // Whenever source data length changes, reset internal page safely if it overflows
  useEffect(() => {
    if (!isServerPagination) {
      setInternalPage((prev) => {
        const maxPage = Math.max(1, Math.ceil(data.length / activePageSize));
        return prev > maxPage ? 1 : prev;
      });
    }
  }, [data.length, activePageSize, isServerPagination]);

  const handleSort = (col: CafeTableColumn<T>) => {
    if (!col.sortable) return;
    const field = (col.sortKey || (typeof col.accessor === 'string' ? col.accessor : null)) as keyof T | null;
    if (!field) return;

    if (sortField === field) {
      if (sortOrder === 'asc') setSortOrder('desc');
      else {
        setSortField(null);
        setSortOrder('asc');
      }
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Sort items
  const sortedData = useMemo(() => {
    if (!sortField) return data;
    return [...data].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (valA == null) return 1;
      if (valB == null) return -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
      return sortOrder === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [data, sortField, sortOrder]);

  // Compute pagination
  const totalItems = isServerPagination
    ? paginationObj.totalItems ?? sortedData.length
    : sortedData.length;

  const totalPages = Math.max(1, Math.ceil(totalItems / activePageSize));
  const currentPage = isServerPagination
    ? Math.min(Math.max(1, paginationObj.currentPage || 1), totalPages)
    : Math.min(Math.max(1, internalPage), totalPages);

  const displayRows = useMemo(() => {
    if (isServerPagination || !isPaginationEnabled) return sortedData;
    const start = (currentPage - 1) * activePageSize;
    return sortedData.slice(start, start + activePageSize);
  }, [sortedData, isServerPagination, isPaginationEnabled, currentPage, activePageSize]);

  const handlePageSelect = (page: number) => {
    const valid = Math.min(Math.max(1, page), totalPages);
    if (paginationObj.onPageChange) {
      paginationObj.onPageChange(valid);
    } else {
      setInternalPage(valid);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    if (paginationObj.onPageSizeChange) {
      paginationObj.onPageSizeChange(newSize);
    } else {
      setInternalPageSize(newSize);
      setInternalPage(1);
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  const showSummary = paginationObj.showSummary ?? true;
  const showPageSizeSelect = paginationObj.showPageSizeSelect ?? true;

  const rowPadding = compact ? '9px 14px' : '12px 16px';
  const headerPadding = compact ? '9px 14px' : '11px 16px';

  return (
    <div
      className={`cafe-data-table ${className}`}
      style={{
        width: '100%',
        maxWidth: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '12px',
        border: '1px solid var(--apple-border, #E2E8F0)',
        backgroundColor: 'var(--apple-surface, #FFFFFF)',
        boxShadow: 'var(--apple-shadow-card, 0 1px 3px rgba(15, 23, 42, 0.05))',
        overflow: 'hidden',
        boxSizing: 'border-box',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif",
        cursor: 'default',
        transform: 'none',
        ...style,
      }}
    >
      {/* Table Caption / Header Toolbar */}
      {(caption || headerRight) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '13px 18px',
            borderBottom: '1px solid var(--apple-border, #E2E8F0)',
            backgroundColor: 'var(--apple-surface-secondary, #F8FAFC)',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          {caption && (
            <div
              style={{
                fontSize: '0.92rem',
                fontWeight: 750,
                color: 'var(--apple-text-primary, #0F172A)',
                letterSpacing: '-0.01em',
              }}
            >
              {caption}
            </div>
          )}
          {headerRight && <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>{headerRight}</div>}
        </div>
      )}

      {/* Responsive Horizontal Scroller */}
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'thin',
        }}
      >
        <table
          style={{
            width: '100%',
            minWidth: minWidth,
            borderCollapse: 'collapse',
            textAlign: 'left',
            fontVariantNumeric: 'tabular-nums',
            fontSize: compact ? '0.82rem' : '0.855rem',
            fontFamily: 'inherit',
          }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: 'var(--apple-surface-secondary, #F8FAFC)',
                borderBottom: '1px solid var(--apple-border, #E2E8F0)',
              }}
            >
              {columns.map((col, idx) => {
                const isSorted = sortField && (col.sortKey === sortField || col.accessor === sortField);
                return (
                  <th
                    key={col.id || col.key || idx}
                    onClick={() => handleSort(col)}
                    style={{
                      padding: headerPadding,
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      color: isSorted ? 'var(--cafe-primary, #2563EB)' : 'var(--apple-text-secondary, #64748B)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.045em',
                      whiteSpace: 'nowrap',
                      width: col.width,
                      minWidth: col.minWidth,
                      textAlign: col.align || 'left',
                      cursor: col.sortable ? 'pointer' : 'default',
                      position: stickyHeader ? 'sticky' : undefined,
                      top: stickyHeader ? 0 : undefined,
                      zIndex: stickyHeader ? 2 : undefined,
                      backgroundColor: 'var(--apple-surface-secondary, #F8FAFC)',
                      userSelect: 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        justifyContent:
                          col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start',
                        width: '100%',
                      }}
                    >
                      <span>{col.header}</span>
                      {col.sortable && (
                        <span
                          style={{
                            display: 'inline-flex',
                            color: isSorted ? 'var(--cafe-primary, #2563EB)' : '#94A3B8',
                          }}
                        >
                          {isSorted ? (
                            sortOrder === 'asc' ? <ArrowUp size={13} strokeWidth={2.4} /> : <ArrowDown size={13} strokeWidth={2.4} />
                          ) : (
                            <ArrowUpDown size={12} opacity={0.6} />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} style={{ padding: '52px 20px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        border: '3px solid #E2E8F0',
                        borderTopColor: 'var(--cafe-primary, #2563EB)',
                        animation: 'spin 0.75s linear infinite',
                      }}
                    />
                    <span
                      style={{
                        fontSize: '0.85rem',
                        color: 'var(--apple-text-secondary, #64748B)',
                        fontWeight: 600,
                      }}
                    >
                      Loading records...
                    </span>
                  </div>
                </td>
              </tr>
            ) : displayRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ padding: '56px 20px', textAlign: 'center' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      maxWidth: '400px',
                      margin: '0 auto',
                    }}
                  >
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--cafe-primary-subtle, #EFF6FF)',
                        border: '1px solid var(--cafe-primary-border, #BFDBFE)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--cafe-primary, #2563EB)',
                        marginBottom: '14px',
                      }}
                    >
                      {effectiveEmptyState.icon || <Inbox size={22} />}
                    </div>
                    <div
                      style={{
                        fontSize: '0.96rem',
                        fontWeight: 750,
                        color: 'var(--apple-text-primary, #0F172A)',
                        marginBottom: '4px',
                      }}
                    >
                      {effectiveEmptyState.title}
                    </div>
                    {effectiveEmptyState.description && (
                      <div
                        style={{
                          fontSize: '0.83rem',
                          color: 'var(--apple-text-secondary, #64748B)',
                          lineHeight: 1.45,
                        }}
                      >
                        {effectiveEmptyState.description}
                      </div>
                    )}
                    {effectiveEmptyState.action && (
                      <div style={{ marginTop: '16px' }}>{effectiveEmptyState.action}</div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              displayRows.map((row, rowIndex) => {
                const rowKey = keyExtractor(row, rowIndex);
                const isEven = rowIndex % 2 === 1;
                return (
                  <tr
                    key={rowKey}
                    onClick={() => onRowClick && onRowClick(row, rowIndex)}
                    className="cafe-table-row"
                    style={{
                      borderBottom: '1px solid var(--apple-border-subtle, #F1F5F9)',
                      backgroundColor: striped && isEven ? 'var(--apple-surface-secondary, #FBFBFA)' : '#FFFFFF',
                      cursor: onRowClick ? 'pointer' : 'default',
                      transition: 'background-color 0.12s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (highlightHover) e.currentTarget.style.backgroundColor = '#F1F5F9';
                    }}
                    onMouseLeave={(e) => {
                      if (highlightHover) {
                        e.currentTarget.style.backgroundColor =
                          striped && isEven ? 'var(--apple-surface-secondary, #FBFBFA)' : '#FFFFFF';
                      }
                    }}
                  >
                    {columns.map((col, colIndex) => {
                      let cellContent: React.ReactNode = null;
                      if (col.render) {
                        cellContent = col.render(row, rowIndex);
                      } else if (typeof col.accessor === 'function') {
                        cellContent = col.accessor(row);
                      } else if (col.accessor) {
                        cellContent = row[col.accessor];
                      }

                      return (
                        <td
                          key={col.id || col.key || colIndex}
                          style={{
                            padding: rowPadding,
                            color: 'var(--apple-text-primary, #1E293B)',
                            textAlign: col.align || 'left',
                            verticalAlign: 'middle',
                            lineHeight: 1.4,
                          }}
                        >
                          {cellContent}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {isPaginationEnabled && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 18px',
            borderTop: '1px solid var(--apple-border, #E2E8F0)',
            backgroundColor: 'var(--apple-surface-secondary, #F8FAFC)',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Left summary & Page size select */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            {showSummary && (
              <div style={{ fontSize: '0.82rem', color: 'var(--apple-text-secondary, #64748B)', fontWeight: 500 }}>
                {totalItems === 0 ? (
                  <span>0 records</span>
                ) : (
                  <>
                    Showing{' '}
                    <strong style={{ color: 'var(--apple-text-primary, #0F172A)' }}>
                      {(currentPage - 1) * activePageSize + 1}
                    </strong>{' '}
                    to{' '}
                    <strong style={{ color: 'var(--apple-text-primary, #0F172A)' }}>
                      {Math.min(currentPage * activePageSize, totalItems)}
                    </strong>{' '}
                    of{' '}
                    <strong style={{ color: 'var(--apple-text-primary, #0F172A)' }}>{totalItems}</strong> records
                  </>
                )}
              </div>
            )}

            {showPageSizeSelect && totalItems > 10 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary, #64748B)' }}>Rows:</span>
                <select
                  value={activePageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  style={{
                    height: '28px',
                    padding: '0 8px',
                    borderRadius: '6px',
                    border: '1px solid var(--apple-border, #CBD5E1)',
                    backgroundColor: '#FFFFFF',
                    color: 'var(--apple-text-primary, #0F172A)',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  {pageSizeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt} / page
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Right pagination controls */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {/* First Page */}
              <button
                type="button"
                onClick={() => handlePageSelect(1)}
                disabled={currentPage <= 1}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '30px',
                  height: '30px',
                  borderRadius: '6px',
                  border: '1px solid var(--apple-border, #CBD5E1)',
                  backgroundColor: '#FFFFFF',
                  color: currentPage <= 1 ? '#94A3B8' : 'var(--apple-text-primary, #0F172A)',
                  cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage <= 1 ? 0.45 : 1,
                  transition: 'all 0.15s ease',
                }}
                title="First Page"
              >
                <ChevronsLeft size={15} />
              </button>

              {/* Previous Page */}
              <button
                type="button"
                onClick={() => handlePageSelect(currentPage - 1)}
                disabled={currentPage <= 1}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '30px',
                  height: '30px',
                  borderRadius: '6px',
                  border: '1px solid var(--apple-border, #CBD5E1)',
                  backgroundColor: '#FFFFFF',
                  color: currentPage <= 1 ? '#94A3B8' : 'var(--apple-text-primary, #0F172A)',
                  cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage <= 1 ? 0.45 : 1,
                  transition: 'all 0.15s ease',
                }}
                title="Previous Page"
              >
                <ChevronLeft size={15} />
              </button>

              {/* Page Numbers */}
              {getPageNumbers().map((p, pIdx) =>
                typeof p === 'number' ? (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => handlePageSelect(p)}
                    style={{
                      minWidth: '30px',
                      height: '30px',
                      padding: '0 8px',
                      borderRadius: '6px',
                      border:
                        currentPage === p
                          ? '1px solid var(--cafe-primary, #2563EB)'
                          : '1px solid var(--apple-border, #CBD5E1)',
                      backgroundColor: currentPage === p ? 'var(--cafe-primary, #2563EB)' : '#FFFFFF',
                      color: currentPage === p ? '#FFFFFF' : 'var(--apple-text-primary, #0F172A)',
                      fontSize: '0.80rem',
                      fontWeight: currentPage === p ? 750 : 500,
                      cursor: 'pointer',
                      boxShadow: currentPage === p ? '0 1px 3px rgba(37, 99, 235, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {p}
                  </button>
                ) : (
                  <span
                    key={pIdx}
                    style={{ padding: '0 4px', color: 'var(--apple-text-secondary, #64748B)', fontSize: '0.80rem' }}
                  >
                    ...
                  </span>
                )
              )}

              {/* Next Page */}
              <button
                type="button"
                onClick={() => handlePageSelect(currentPage + 1)}
                disabled={currentPage >= totalPages}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '30px',
                  height: '30px',
                  borderRadius: '6px',
                  border: '1px solid var(--apple-border, #CBD5E1)',
                  backgroundColor: '#FFFFFF',
                  color: currentPage >= totalPages ? '#94A3B8' : 'var(--apple-text-primary, #0F172A)',
                  cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage >= totalPages ? 0.45 : 1,
                  transition: 'all 0.15s ease',
                }}
                title="Next Page"
              >
                <ChevronRight size={15} />
              </button>

              {/* Last Page */}
              <button
                type="button"
                onClick={() => handlePageSelect(totalPages)}
                disabled={currentPage >= totalPages}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '30px',
                  height: '30px',
                  borderRadius: '6px',
                  border: '1px solid var(--apple-border, #CBD5E1)',
                  backgroundColor: '#FFFFFF',
                  color: currentPage >= totalPages ? '#94A3B8' : 'var(--apple-text-primary, #0F172A)',
                  cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage >= totalPages ? 0.45 : 1,
                  transition: 'all 0.15s ease',
                }}
                title="Last Page"
              >
                <ChevronsRight size={15} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CafeTable;
