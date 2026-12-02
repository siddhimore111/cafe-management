import React, { useState } from 'react';
import { CafeSettingsConfig, CafeTable as CafeTableEntity } from '../../types';
import { CafeTable as CafeDataTable, CafeBadge } from '../components';
import { Plus, Trash2 } from 'lucide-react';

interface TablesTabProps {
  form: CafeSettingsConfig;
  tables: CafeTableEntity[];
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  onAddTable: (number: string, capacity: number, section: string) => Promise<void>;
  onDeleteTable: (id: number, number: string) => Promise<void>;
  t: any;
}

export const TablesTab: React.FC<TablesTabProps> = ({
  form,
  tables,
  onChange,
  onAddTable,
  onDeleteTable,
  t,
}) => {
  const [newNumber, setNewNumber] = useState('');
  const [newCapacity, setNewCapacity] = useState(4);
  const [newSection, setNewSection] = useState('Main Hall');
  const [isCustomSection, setIsCustomSection] = useState(false);
  const [customSectionText, setCustomSectionText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalNumber = newNumber.trim() || `${form.tablePrefix || 'T'}-${tables.length + 1}`;
    const finalSection = (isCustomSection ? customSectionText.trim() : newSection.trim()) || 'Main Hall';
    setIsSubmitting(true);
    try {
      await onAddTable(finalNumber, newCapacity, finalSection);
      setNewNumber('');
      setNewCapacity(form.defaultTableCapacity || 4);
      if (isCustomSection) {
        setIsCustomSection(false);
        setCustomSectionText('');
      }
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

      {/* Quick Add Table Form */}
      <div
        style={{
          padding: '18px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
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

          <div style={{ width: isCustomSection ? '210px' : '170px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" style={{ fontSize: '0.74rem' }}>Dining Section / Zone</label>
              {isCustomSection && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomSection(false);
                    setNewSection('Main Hall');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--cafe-primary, #934B2D)',
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  Standard List
                </button>
              )}
            </div>
            {!isCustomSection ? (
              <select
                className="select"
                value={newSection}
                onChange={(e) => {
                  if (e.target.value === '__CUSTOM__') {
                    setIsCustomSection(true);
                    setCustomSectionText('');
                  } else {
                    setNewSection(e.target.value);
                  }
                }}
              >
                <option value="Main Hall">Main Hall</option>
                <option value="AC Section">AC Section</option>
                <option value="Terrace">Terrace / Balcony</option>
                <option value="Rooftop">Rooftop Lounge</option>
                <option value="Garden">Garden Area</option>
                <option value="Private Dining">Private Dining Room</option>
                <option value="__CUSTOM__">+ Custom Section...</option>
              </select>
            ) : (
              <input
                type="text"
                className="input"
                value={customSectionText}
                onChange={(e) => setCustomSectionText(e.target.value)}
                placeholder="e.g. 1st Floor, Balcony"
                autoFocus
              />
            )}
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
            header: 'Dining Section / Zone',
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
