import React, { useState } from 'react';
import { CafeSettingsConfig, CafeTable as CafeTableEntity } from '../../types';
import { CafeTable as CafeDataTable, CafeBadge } from '../components';
import { Plus, Trash2, RefreshCw } from 'lucide-react';

interface TablesTabProps {
  form: CafeSettingsConfig;
  tables: CafeTableEntity[];
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  onAddTable: (number: string, capacity: number, section: string) => Promise<void>;
  onDeleteTable: (id: number, number: string) => Promise<void>;
  onSyncCount: () => void;
  t: any;
}

export const TablesTab: React.FC<TablesTabProps> = ({
  form,
  tables,
  onChange,
  onAddTable,
  onDeleteTable,
  onSyncCount,
  t,
}) => {
  const [newNumber, setNewNumber] = useState('');
  const [newCapacity, setNewCapacity] = useState(4);
  const [newSection, setNewSection] = useState('Main Hall');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalNumber = newNumber.trim() || `${form.tablePrefix || 'T'}-${tables.length + 1}`;
    setIsSubmitting(true);
    try {
      await onAddTable(finalNumber, newCapacity, newSection);
      setNewNumber('');
      setNewCapacity(form.defaultTableCapacity || 4);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabTables || 'Floor, Zones & Table Layout'}</h3>
        <p className="settings-panel-subtitle">
          {t.tablesSubtitle || 'Configure table numbering format, floor sections, default seating capacities, and table master data.'}
        </p>
      </div>

      {/* Preferences Grid */}
      <div className="grid-2">
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">{t.tablePrefixLabel || 'Table Identifier Prefix'}</label>
          <input
            type="text"
            className="input"
            value={form.tablePrefix || 'T'}
            onChange={(e) => onChange({ tablePrefix: e.target.value })}
            placeholder="e.g. T, Table"
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">{t.defaultCapacityLabel || 'Default Seating Capacity'}</label>
          <input
            type="number"
            min={1}
            max={20}
            className="input"
            value={form.defaultTableCapacity || 4}
            onChange={(e) => onChange({ defaultTableCapacity: Number(e.target.value) })}
          />
        </div>
      </div>

      {/* Sync Table Count Card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          borderRadius: '10px',
          background: '#F8FAFC',
          border: '1px solid var(--apple-border, #E9E9E7)',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1E293B' }}>
            Active Tables on Floor: <strong>{tables.length} configured</strong>
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
            Floor layout syncs directly with Live POS and Table Management screen.
          </div>
        </div>

        <button
          type="button"
          onClick={onSyncCount}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={13} />
          <span>Sync Table Count</span>
        </button>
      </div>

      {/* Quick Add Table Form */}
      <div
        style={{
          padding: '18px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B', marginBottom: '12px' }}>
          Add New Table to Floor
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: '130px' }}>
            <label className="form-label" style={{ fontSize: '0.74rem' }}>Table Number / Label</label>
            <input
              type="text"
              className="input"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder={`e.g. ${form.tablePrefix || 'T'}-${tables.length + 1}`}
            />
          </div>

          <div style={{ width: '100px' }}>
            <label className="form-label" style={{ fontSize: '0.74rem' }}>Capacity</label>
            <input
              type="number"
              min={1}
              max={30}
              className="input"
              value={newCapacity}
              onChange={(e) => setNewCapacity(Number(e.target.value))}
            />
          </div>

          <div style={{ width: '160px' }}>
            <label className="form-label" style={{ fontSize: '0.74rem' }}>Floor Section / Zone</label>
            <select
              className="select"
              value={newSection}
              onChange={(e) => setNewSection(e.target.value)}
            >
              <option value="Main Hall">Main Hall</option>
              <option value="AC Section">AC Section</option>
              <option value="Terrace">Terrace / Balcony</option>
              <option value="Rooftop">Rooftop Lounge</option>
              <option value="Garden">Garden Area</option>
              <option value="Private Dining">Private Dining Room</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-cafe btn-sm"
            style={{ fontWeight: 700, height: '38px', padding: '0 16px' }}
          >
            <Plus size={15} />
            <span>Add Table</span>
          </button>
        </form>
      </div>

      {/* Existing Tables List Table */}
      <CafeDataTable<CafeTableEntity>
        data={tables}
        keyExtractor={(tbl) => tbl.id}
        minWidth="500px"
        pagination={{
          pageSize: 15,
          pageSizeOptions: [10, 20, 50],
        }}
        emptyMessage="No tables configured yet. Add your first table above."
        columns={[
          {
            key: 'tableNumber',
            header: 'Table No',
            render: (tbl) => <span style={{ fontWeight: 700 }}>{tbl.tableNumber}</span>,
          },
          {
            key: 'seatingCapacity',
            header: 'Seats',
            render: (tbl) => <span>{tbl.seatingCapacity} seats</span>,
          },
          {
            key: 'section',
            header: 'Section / Zone',
            render: (tbl) => <span style={{ color: '#64748B' }}>{tbl.section || 'Main Hall'}</span>,
          },
          {
            key: 'status',
            header: 'Status',
            align: 'center',
            render: (tbl) => {
              const isAvail = tbl.status === 'AVAILABLE';
              return (
                <CafeBadge variant={isAvail ? 'success' : 'warning'} size="sm">
                  {tbl.status || 'AVAILABLE'}
                </CafeBadge>
              );
            },
          },
          {
            key: 'action',
            header: 'Action',
            align: 'right',
            render: (tbl) => {
              const isBusy = tbl.status === 'OCCUPIED' || tbl.status === 'BILLING';
              return (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDeleteTable(tbl.id, tbl.tableNumber)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isBusy ? '#CBD5E1' : '#EF4444',
                    cursor: isBusy ? 'not-allowed' : 'pointer',
                    padding: '4px',
                  }}
                  title={isBusy ? 'Cannot delete occupied table' : 'Delete Table'}
                >
                  <Trash2 size={14} />
                </button>
              );
            },
          },
        ]}
      />
    </div>
  );
};
