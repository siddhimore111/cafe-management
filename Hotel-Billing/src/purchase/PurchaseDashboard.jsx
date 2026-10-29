import React, { useState } from 'react';
import {
  Users, ShoppingCart, PackageCheck, FileText,
  RotateCcw, CreditCard, ReceiptIndianRupee, BarChart3,
  Edit2, Eye, Trash2, Search, ArrowLeft, X, Settings, HelpCircle,
  Printer
} from 'lucide-react';

export function PurchaseDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [suppliers, setSuppliers] = useState([
    { id: 1, name: 'Raj Traders', contact: 'Raj Sharma', phone: '9876543210', status: 'Active' },
    { id: 2, name: 'Fresh Wholesale', contact: 'Amit Verma', phone: '8765432109', status: 'Active' },
    { id: 3, name: 'Shree Provision', contact: 'Suresh Patil', phone: '9765432108', status: 'Active' },
    { id: 4, name: 'Daily Needs', contact: 'Pooja Singh', phone: '9654321087', status: 'Active' },
    { id: 5, name: 'ABC Enterprises', contact: 'Vikram Mehta', phone: '9543210987', status: 'Inactive' },
  ]);

  return (
    <div style={{ padding: 24, backgroundColor: '#fbf8f3', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 36, fontWeight: 700, color: '#101828', margin: 0 }}>Purchase Dashboard</h1>
          <p style={{ fontSize: 13, color: '#6f6258', marginTop: 4 }}>
            Purchase &gt; {activeTab.replace('-', '').toUpperCase()}
          </p>
        </div>

      </div>

      {activeTab === 'dashboard' && <DashboardView setActiveTab={setActiveTab} />}
      {activeTab === 'supplier' && <SupplierManagementView suppliers={suppliers} setSuppliers={setSuppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'po' && <PurchaseOrderView suppliers={suppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'grn' && <GoodsReceiptView suppliers={suppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'invoice' && <PurchaseInvoiceView suppliers={suppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'return' && <PurchaseReturnView suppliers={suppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'payment' && <PaymentManagementView suppliers={suppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'record-payment' && <RecordPaymentView suppliers={suppliers} setActiveTab={setActiveTab} />}
      {activeTab === 'reports' && <PurchaseReportsView setActiveTab={setActiveTab} />}
    </div>
  );
}

const backBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  backgroundColor: '#f4eee7',
  border: '1px solid #dfd1c2',
  padding: '6px 14px',
  borderRadius: 8,
  fontSize: 13,
  fontWeight: 600,
  color: '#4a3d35',
  cursor: 'pointer'
};

const inputStyle = (error) => ({
  width: '100%',
  padding: '8px 12px',
  borderRadius: 8,
  border: error ? '1px solid #ef4444' : '1px solid #dfd1c2',
  fontSize: 13,
  outline: 'none',
  boxSizing: 'border-box'
});

const primaryBtn = {
  backgroundColor: '#b45309',
  color: '#fff',
  border: 0,
  padding: '8px 18px',
  borderRadius: 8,
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer'
};

const secondaryBtn = {
  backgroundColor: '#f4eee7',
  color: '#594c43',
  border: '1px solid #dfd1c2',
  padding: '8px 18px',
  borderRadius: 8,
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer'
};

const sectionBadge = {
  display: 'inline-block',
  backgroundColor: '#b45309',
  color: '#fff',
  padding: '6px 16px',
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 14
};

const subHeading = {
  fontSize: 14,
  fontWeight: 700,
  color: '#4a3d35',
  marginBottom: 12
};

const td = {
  padding: '10px 12px'
};

const tableInput = {
  width: '100%',
  padding: '6px 8px',
  borderRadius: 6,
  border: '1px solid #dfd1c2',
  fontSize: 13,
  outline: 'none',
  boxSizing: 'border-box'
};

function DashboardView({ setActiveTab }) {
  const quickActions = [
    { id: 'supplier', label: '1. Supplier Management', icon: Users, color: '#b45309', bg: '#fff8ef', border: '#fff4e8' },
    { id: 'po', label: '2. Purchase Order', icon: ShoppingCart, color: '#b45309', bg: '#fff8ef', border: '#f1dfcc' },
    { id: 'grn', label: '3. Goods Receipt (GRN)', icon: PackageCheck, color: '#0f766e', bg: '#eef8f5', border: '#d6ebe4' },
    { id: 'invoice', label: '4. Purchase Invoice', icon: FileText, color: '#15803d', bg: '#eff9f1', border: '#d8eddc' },
    { id: 'return', label: '5. Purchase Return', icon: RotateCcw, color: '#c2410c', bg: '#fff5e8', border: '#f6dfc5' },
    { id: 'payment', label: '6. Payment Management', icon: CreditCard, color: '#b45309', bg: '#fff9e8', border: '#f7e9bf' },
    { id: 'record-payment', label: '7. Record Payment', icon: ReceiptIndianRupee, color: '#a16207', bg: '#fff3f6', border: '#f5d9e1' },
    { id: 'reports', label: '8. Purchase Reports', icon: BarChart3, color: '#b45309', bg: '#fff7ed', border: '#f1dfcc' },
  ];

  const cards = [
    { label: 'Total Purchase (This Month)', value: '₹1,25,000', bg: '#fff4e8', color: '#b45309', Icon: FileText, targetTab: 'reports' },
    { label: 'Pending Orders', value: '12', bg: '#f7e9bf', color: '#b45309', Icon: ShoppingCart, targetTab: 'po' },
    { label: 'Receipts Pending', value: '8', bg: '#eef7fb', color: '#287a9f', Icon: PackageCheck, targetTab: 'grn' },
    { label: 'Total Suppliers', value: '18', bg: '#edf7ef', color: '#2f855a', Icon: Users, targetTab: 'supplier' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18 }}>
        {cards.map(({ label, value, bg, color, Icon, targetTab }) => (
          <div
            key={label}
            onClick={() => setActiveTab(targetTab)}
            style={{
              backgroundColor: '#fff',
              padding: 20,
              borderRadius: 14,
              border: '1px solid #e7ded3',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div>
              <span style={{ fontSize: 14, color: '#6f6258' }}>{label}</span>
              <h2 style={{ fontSize: 24, fontWeight: 700, margin: '4px 0 0', color: '#101828' }}>{value}</h2>
            </div>
            <div style={{ width: 48, height: 48, backgroundColor: bg, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
              <Icon size={22} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
        <div style={{ backgroundColor: '#fff', padding: 20, borderRadius: 16, border: '1px solid #e7ded3' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#101828', margin: 0 }}>Recent Purchase Orders</h3>
            <button onClick={() => setActiveTab('po')} style={{ color: '#b45309', fontSize: 12, fontWeight: 600, background: 'none', border: 0, cursor: 'pointer' }}>View All</button>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 11, borderBottom: '1px solid #e7ded3' }}>
                {['PO No.', 'Supplier', 'Order Date', 'Amount', 'Status'].map(x => <th key={x} style={{ padding: '8px 12px' }}>{x}</th>)}
              </tr>
            </thead>
            <tbody style={{ fontSize: 12, color: '#4a3d35' }}>
              <tr style={{ borderBottom: '1px solid #f4eee7' }}>
                <td style={{ padding: '8px 12px', fontWeight: 500 }}>PO-00012</td>
                <td style={{ padding: '8px 12px' }}>Raj Traders</td>
                <td style={{ padding: '8px 12px' }}>20 May 2024</td>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>₹ 25,000</td>
                <td style={{ padding: '8px 12px' }}>
                  <span style={{ backgroundColor: '#fff5e8', color: '#c2410c', padding: '3px 8px', borderRadius: 12, fontSize: 10, fontWeight: 600 }}>Pending</span>
                </td>
              </tr>
              <tr>
                <td style={{ padding: '8px 12px', fontWeight: 500 }}>PO-00011</td>
                <td style={{ padding: '8px 12px' }}>Fresh Wholesale</td>
                <td style={{ padding: '8px 12px' }}>19 May 2024</td>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>₹ 18,500</td>
                <td style={{ padding: '8px 12px' }}>
                  <span style={{ backgroundColor: '#edf7ef', color: '#15803d', padding: '3px 8px', borderRadius: 12, fontSize: 10, fontWeight: 600 }}>Received</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

      <div style={{ backgroundColor: '#fff', padding: 20, borderRadius: 16, border: '1px solid #e7ded3' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#101828', margin: '0 0 16px' }}>Quick Actions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {quickActions.map(action => (
            <button key={action.id} onClick={() => setActiveTab(action.id)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '17px 20px', borderRadius: 12, backgroundColor: action.bg, border: `1px solid ${action.border}`, color: action.color, fontSize: 14, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}>
              <action.icon size={20} /><span>{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SupplierManagementView({ suppliers, setSuppliers, setActiveTab }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeModal, setActiveModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState(null);
  const [formData, setFormData] = useState({ name: '', contact: '', phone: '', status: 'Active' });
  const [errors, setErrors] = useState({});

  const supplierPageSize = 15;
  const filteredSuppliers = suppliers.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contact.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalSupplierPages = Math.max(1, Math.ceil(filteredSuppliers.length / supplierPageSize));
  const safeCurrentPage = Math.min(currentPage, totalSupplierPages);
  const paginatedSuppliers = filteredSuppliers.slice((safeCurrentPage - 1) * supplierPageSize, safeCurrentPage * supplierPageSize);

  const handleOpenAdd = () => {
    setFormData({ name: '', contact: '', phone: '', status: 'Active' });
    setErrors({});
    setActiveModal('add');
  };

  const handleOpenEdit = supplier => {
    setSelectedSupplier(supplier);
    setFormData({ ...supplier });
    setErrors({});
    setActiveModal('edit');
  };

  const handleOpenView = supplier => {
    setSelectedSupplier(supplier);
    setActiveModal('view');
  };

  const handleOpenDelete = supplier => {
    setSupplierToDelete(supplier);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (!supplierToDelete) return;
    setSuppliers(suppliers.filter(s => s.id !== supplierToDelete.id));
    setShowDeleteModal(false);
    setSupplierToDelete(null);
  };

  const handleNameChange = e => {
    const value = e.target.value;
    if (/^[a-zA-Z\s]*$/.test(value)) {
      setFormData({ ...formData, name: value });
      setErrors({ ...errors, name: '' });
    }
  };

  const handleContactChange = e => {
    const value = e.target.value;
    if (/^[a-zA-Z\s]*$/.test(value)) {
      setFormData({ ...formData, contact: value });
      setErrors({ ...errors, contact: '' });
    }
  };

  const handlePhoneChange = e => {
    const value = e.target.value;
    if (/^\d*$/.test(value) && value.length <= 10) {
      setFormData({ ...formData, phone: value });
      setErrors({ ...errors, phone: value.length === 10 || value === '' ? '' : errors.phone });
    }
  };

  const handleSaveFormSubmit = e => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Supplier Name is required';
    if (!formData.contact.trim()) newErrors.contact = 'Contact Person is required';
    if (formData.phone.length !== 10) newErrors.phone = 'Phone Number must be exactly 10 digits';
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;
    setShowSaveConfirmModal(true);
  };

  const confirmSaveAndContinue = () => {
    if (activeModal === 'add') {
      setSuppliers([...suppliers, { id: Date.now(), ...formData }]);
    } else if (activeModal === 'edit' && selectedSupplier) {
      setSuppliers(suppliers.map(s => s.id === selectedSupplier.id ? { ...s, ...formData } : s));
    }
    setShowSaveConfirmModal(false);
    setActiveModal(null);
    setSelectedSupplier(null);
  };

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24, position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'inline-block', backgroundColor: '#b45309', color: '#fff', padding: '6px 16px', borderRadius: 8, fontWeight: 700, fontSize: 14 }}>
          1. Supplier Management
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: 0 }}>Suppliers</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #e7ded3', borderRadius: 8, padding: '6px 12px', backgroundColor: '#fff', width: 220 }}>
            <Search size={16} color="#9a8c81" />
            <input type="text" placeholder="Search supplier..." value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} style={{ border: 0, background: 'transparent', outline: 0, paddingLeft: 8, fontSize: 13, width: '100%' }} />
          </div>
          <button onClick={handleOpenAdd} style={{ backgroundColor: '#b45309', color: '#fff', border: 0, borderRadius: 8, padding: '8px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>+ Add Supplier</button>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 12, borderBottom: '1px solid #e7ded3' }}>
            {['Supplier Name', 'Contact Person', 'Phone', 'Status', 'Action'].map(x => <th key={x} style={{ padding: '12px 16px' }}>{x}</th>)}
          </tr>
        </thead>
        <tbody style={{ fontSize: 13, color: '#4a3d35' }}>
          {paginatedSuppliers.map(sup => (
            <tr key={sup.id} style={{ borderBottom: '1px solid #f4eee7' }}>
              <td style={{ padding: '12px 16px', fontWeight: 500 }}>{sup.name}</td>
              <td style={{ padding: '12px 16px' }}>{sup.contact}</td>
              <td style={{ padding: '12px 16px' }}>{sup.phone}</td>
              <td style={{ padding: '12px 16px' }}>
                <span style={{ backgroundColor: sup.status === 'Active' ? '#e6f4ea' : '#f4eee7', color: sup.status === 'Active' ? '#1e7e34' : '#5f6368', padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>{sup.status}</span>
              </td>
              <td style={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button title="View" onClick={() => handleOpenView(sup)} style={{ border: 0, background: '#fff8ef', padding: 6, borderRadius: 6, cursor: 'pointer', color: '#b45309' }}><Eye size={14} /></button>
                  <button title="Edit" onClick={() => handleOpenEdit(sup)} style={{ border: 0, background: '#fff8ef', padding: 6, borderRadius: 6, cursor: 'pointer', color: '#b45309' }}><Edit2 size={14} /></button>
                  <button title="Delete" onClick={() => handleOpenDelete(sup)} style={{ border: 0, background: '#fff1f1', padding: 6, borderRadius: 6, cursor: 'pointer', color: '#ef4444' }}><Trash2 size={14} /></button>
                </div>
              </td>
            </tr>
          ))}
          {!filteredSuppliers.length && <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#6f6258' }}>No suppliers found.</td></tr>}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, fontSize: 12, color: '#6f6258' }}>
        <span>Showing 1 to {filteredSuppliers.length} of {suppliers.length} entries</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} style={{ border: '1px solid #e7ded3', background: '#fff', padding: '6px 10px', borderRadius: 6, cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>&lt;</button>
          <button onClick={() => setCurrentPage(1)} style={{ border: 0, background: currentPage === 1 ? '#b45309' : '#f4eee7', color: currentPage === 1 ? '#fff' : '#594c43', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontWeight: 700 }}>1</button>
          <button onClick={() => setCurrentPage(p => p + 1)} style={{ border: '1px solid #e7ded3', background: '#fff', padding: '6px 10px', borderRadius: 6, cursor: 'pointer' }}>&gt;</button>
        </div>
      </div>

      {(activeModal === 'add' || activeModal === 'edit') && (
        <ModalOverlay>
          <div style={{ backgroundColor: '#fff', borderRadius: 14, width: 480, padding: 24, boxShadow: '0 20px 25px 5px rgba(0,0,0,.1)' }}>
            <ModalHeader title={activeModal === 'add' ? 'Add Supplier' : 'Edit Supplier'} onClose={() => setActiveModal(null)} />
            <form onSubmit={handleSaveFormSubmit}>
              <Field label="Supplier Name *" error={errors.name}>
                <input value={formData.name} onChange={handleNameChange} placeholder="Only characters allowed" style={inputStyle(errors.name)} />
              </Field>
              <Field label="Contact Person *" error={errors.contact}>
                <input value={formData.contact} onChange={handleContactChange} placeholder="Only characters allowed" style={inputStyle(errors.contact)} />
              </Field>
              <Field label="Phone Number *" error={errors.phone}>
                <input value={formData.phone} onChange={handlePhoneChange} placeholder="Enter 10 digit phone number" maxLength={10} style={inputStyle(errors.phone)} />
              </Field>
              <Field label="Status">
                <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} style={inputStyle()}>
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </Field>
              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <button type="submit" style={primaryBtn}>Save Supplier</button>
                <button type="button" onClick={() => setActiveModal(null)} style={secondaryBtn}>Cancel</button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

      {activeModal === 'view' && selectedSupplier && (
        <ModalOverlay>
          <div style={{ backgroundColor: '#fff', borderRadius: 14, width: 400, padding: 24 }}>
            <ModalHeader title="Supplier Details" onClose={() => setActiveModal(null)} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: '#4a3d35' }}>
              <div><strong>Supplier Name:</strong> {selectedSupplier.name}</div>
              <div><strong>Contact Person:</strong> {selectedSupplier.contact}</div>
              <div><strong>Phone Number:</strong> {selectedSupplier.phone}</div>
              <div><strong>Status:</strong> {selectedSupplier.status}</div>
            </div>
            <div style={{ marginTop: 20, textAlign: 'right' }}>
              <button onClick={() => setActiveModal(null)} style={primaryBtn}>Close</button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {showSaveConfirmModal && (
        <ModalOverlay zIndex={100}>
          <WindowsModal onSave={confirmSaveAndContinue} onDontSave={() => { setShowSaveConfirmModal(false); setActiveModal(null); }} onCancel={() => setShowSaveConfirmModal(false)} />
        </ModalOverlay>
      )}

      {showDeleteModal && (
        <ModalOverlay zIndex={100}>
          <DeleteConfirm onCancel={() => setShowDeleteModal(false)} onConfirm={confirmDelete} />
        </ModalOverlay>
      )}
    </div>
  );
}

function PurchaseOrderView({ suppliers, setActiveTab }) {
  const [selectedSupplier, setSelectedSupplier] = useState(suppliers[0]?.name || 'Raj Traders');
  const [poPagesData, setPoPagesData] = useState({
    'Raj Traders': {
      poDate: '2024-05-21', expectedDelivery: '2024-05-25',
      items: [
        { id: 1, name: 'Rice (Basmati)', unit: 'Kg', qty: 50, rate: 60, discount: 0 },
        { id: 2, name: 'Toor Dal', unit: 'Kg', qty: 20, rate: 110, discount: 0 },
        { id: 3, name: 'Cooking Oil', unit: 'Ltr', qty: 15, rate: 120, discount: 0 },
      ]
    },
    'Fresh Wholesale': {
      poDate: '2024-05-22', expectedDelivery: '2024-05-26',
      items: [
        { id: 1, name: 'Wheat Flour (Atta)', unit: 'Kg', qty: 100, rate: 40, discount: 2 },
        { id: 2, name: 'Sugar', unit: 'Kg', qty: 40, rate: 45, discount: 0 },
      ]
    },
    'Shree Provision': {
      poDate: '2024-05-23', expectedDelivery: '2024-05-27',
      items: [
        { id: 1, name: 'Tea Powder', unit: 'Kg', qty: 10, rate: 350, discount: 5 },
        { id: 2, name: 'Poha', unit: 'Kg', qty: 30, rate: 50, discount: 0 },
      ]
    },
    'Daily Needs': {
      poDate: '2024-05-24', expectedDelivery: '2024-05-28',
      items: [
        { id: 1, name: 'Milk Packets', unit: 'Pcs', qty: 200, rate: 30, discount: 0 },
        { id: 2, name: 'Butter', unit: 'Box', qty: 15, rate: 250, discount: 3 },
      ]
    },
    'ABC Enterprises': {
      poDate: '2024-05-25', expectedDelivery: '2024-05-29',
      items: [
        { id: 1, name: 'Soaps Multipack', unit: 'Box', qty: 25, rate: 180, discount: 5 },
        { id: 2, name: 'Detergent Powder', unit: 'Kg', qty: 50, rate: 90, discount: 2 },
      ]
    }
  });

  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDeleteIndex, setItemToDeleteIndex] = useState(null);

  const currentSupplierData = poPagesData[selectedSupplier] || { poDate: '2024-05-21', expectedDelivery: '2024-05-25', items: [] };

  const handleSupplierChange = (newSupplier) => {
    setSelectedSupplier(newSupplier);
  };

  const updateCurrentPageData = (updatedFields) => {
    setPoPagesData({
      ...poPagesData,
      [selectedSupplier]: { ...currentSupplierData, ...updatedFields }
    });
  };

  const handleItemChange = (index, field, value) => {
    if (field === 'name' && !/^[a-zA-Z\s()]*$/.test(value)) return;
    if ((field === 'qty' || field === 'rate' || field === 'discount') && Number(value) < 0) return;
    const updatedItems = [...currentSupplierData.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    updateCurrentPageData({ items: updatedItems });
  };

  const addItemRow = () => {
    const updatedItems = [
      ...currentSupplierData.items,
      { id: Date.now(), name: '', unit: 'Kg', qty: 1, rate: 0, discount: 0 }
    ];
    updateCurrentPageData({ items: updatedItems });
  };

  const confirmDeleteItem = () => {
    if (itemToDeleteIndex !== null) {
      const updatedItems = currentSupplierData.items.filter((_, i) => i !== itemToDeleteIndex);
      updateCurrentPageData({ items: updatedItems });
      setShowDeleteModal(false);
      setItemToDeleteIndex(null);
    }
  };

  const calculateAmount = (qty, rate, discount) => {
    const subtotal = (parseFloat(qty) || 0) * (parseFloat(rate) || 0);
    return subtotal - subtotal * ((parseFloat(discount) || 0) / 100);
  };

  const totalAmount = currentSupplierData.items.reduce(
    (sum, item) => sum + calculateAmount(item.qty, item.rate, item.discount), 0
  );

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={sectionBadge}>2. Purchase Order</div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: '0 0 20px' }}>Create Purchase Order</h2>
      <h3 style={subHeading}>PO Details</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <Field label="Supplier *">
          <select value={selectedSupplier} onChange={e => handleSupplierChange(e.target.value)} style={inputStyle()}>
            {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="PO Date *">
          <input type="date" value={currentSupplierData.poDate} onChange={e => updateCurrentPageData({ poDate: e.target.value })} style={inputStyle()} />
        </Field>
        <Field label="Expected Delivery *">
          <input type="date" value={currentSupplierData.expectedDelivery} onChange={e => updateCurrentPageData({ expectedDelivery: e.target.value })} style={inputStyle()} />
        </Field>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ ...subHeading, margin: 0 }}>Items</h3>
        <button onClick={addItemRow} style={{ backgroundColor: '#b45309', color: '#fff', border: 0, borderRadius: 8, padding: '10px 22px', fontWeight: 600, fontSize: 14, cursor: 'pointer', boxShadow: '0 2px 4px rgba(99, 102, 241, 0.2)' }}>
          + Add Item
        </button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 850 }}>
          <thead>
            <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 12 }}>
              <th style={{ padding: '10px 12px' }}>#</th>
              <th style={{ padding: '10px 12px' }}>Item Name</th>
              <th style={{ padding: '10px 12px' }}>Unit</th>
              <th style={{ padding: '10px 12px' }}>Qty</th>
              <th style={{ padding: '10px 12px' }}>Rate (₹)</th>
              <th style={{ padding: '10px 12px' }}>Discount (%)</th>
              <th style={{ padding: '10px 12px' }}>Amount (₹)</th>
              <th style={{ padding: '10px 12px', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody style={{ fontSize: 13, color: '#4a3d35' }}>
            {currentSupplierData.items.map((item, idx) => {
              const amount = calculateAmount(item.qty, item.rate, item.discount);
              return (
                <tr key={item.id} style={{ borderBottom: '1px solid #f4eee7' }}>
                  <td style={td}>{idx + 1}</td>
                  <td style={td}>
                    <input value={item.name} onChange={e => handleItemChange(idx, 'name', e.target.value)} placeholder="Item name" style={tableInput} />
                  </td>
                  <td style={td}>
                    <select value={item.unit} onChange={e => handleItemChange(idx, 'unit', e.target.value)} style={tableInput}>
                      <option>Kg</option><option>Ltr</option><option>Pcs</option><option>Box</option>
                    </select>
                  </td>
                  <td style={td}>
                    <input type="number" min="0" value={item.qty} onChange={e => handleItemChange(idx, 'qty', e.target.value)} style={tableInput} />
                  </td>
                  <td style={td}>
                    <input type="number" min="0" value={item.rate} onChange={e => handleItemChange(idx, 'rate', e.target.value)} style={tableInput} />
                  </td>
                  <td style={td}>
                    <input type="number" min="0" max="100" value={item.discount} onChange={e => handleItemChange(idx, 'discount', e.target.value)} style={tableInput} />
                  </td>
                  <td style={{ ...td, fontWeight: 600 }}>
                    {amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td style={{ ...td, textAlign: 'center' }}>
                    <button onClick={() => { setItemToDeleteIndex(idx); setShowDeleteModal(true); }} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#9a8c81' }}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} style={{ padding: '16px 12px', textAlign: 'right', fontWeight: 600, color: '#594c43', fontSize: 13 }}>Total Amount (₹)</td>
              <td colSpan={2} style={{ padding: '16px 12px', fontWeight: 700, fontSize: 16, color: '#101828' }}>{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 32 }}>
        <button onClick={() => setShowUnsavedModal(true)} style={primaryBtn}>Save Details</button>
        <button onClick={() => setActiveTab('dashboard')} style={secondaryBtn}>Cancel</button>
      </div>

      {showUnsavedModal && (
        <ModalOverlay zIndex={100}>
          <WindowsModal onSave={() => { setShowUnsavedModal(false); setActiveTab('dashboard'); }} onDontSave={() => { setShowUnsavedModal(false); setActiveTab('dashboard'); }} onCancel={() => setShowUnsavedModal(false)} />
        </ModalOverlay>
      )}

      {showDeleteModal && (
        <ModalOverlay zIndex={100}>
          <DeleteConfirm onCancel={() => setShowDeleteModal(false)} onConfirm={confirmDeleteItem} />
        </ModalOverlay>
      )}
    </div>
  );
}

function GoodsReceiptView({ suppliers, setActiveTab }) {
  const [grnPagesData, setGrnPagesData] = useState({
    'Raj Traders': {
      'PO-00012': {
        grnDate: '2024-05-22', receivedBy: 'Admin',
        items: [
          { id: 1, name: 'Rice (Basmati)', orderedQty: 50, receivedQty: 45, acceptedQty: 45, rejectedQty: 0, unit: 'Kg', batchNo: 'B123', expiryDate: '2024-12-30' },
          { id: 2, name: 'Toor Dal', orderedQty: 20, receivedQty: 20, acceptedQty: 18, rejectedQty: 2, unit: 'Kg', batchNo: 'B124', expiryDate: '2024-11-28' },
          { id: 3, name: 'Cooking Oil', orderedQty: 15, receivedQty: 15, acceptedQty: 15, rejectedQty: 0, unit: 'Ltr', batchNo: 'B125', expiryDate: '2024-10-25' },
        ]
      }
    },
    'Fresh Wholesale': {
      'PO-00011': {
        grnDate: '2024-05-20', receivedBy: 'Ramesh',
        items: [
          { id: 1, name: 'Wheat Flour (Atta)', orderedQty: 100, receivedQty: 100, acceptedQty: 95, rejectedQty: 5, unit: 'Kg', batchNo: 'FW101', expiryDate: '2024-09-30' },
          { id: 2, name: 'Sugar', orderedQty: 40, receivedQty: 40, acceptedQty: 40, rejectedQty: 0, unit: 'Kg', batchNo: 'FW102', expiryDate: '2025-05-20' }
        ]
      }
    },
    'Shree Provision': {
      'PO-00010': {
        grnDate: '2024-05-18', receivedBy: 'Suresh',
        items: [
          { id: 1, name: 'Tea Powder', orderedQty: 10, receivedQty: 10, acceptedQty: 10, rejectedQty: 0, unit: 'Kg', batchNo: 'SP201', expiryDate: '2025-06-30' },
          { id: 2, name: 'Poha', orderedQty: 30, receivedQty: 30, acceptedQty: 28, rejectedQty: 2, unit: 'Kg', batchNo: 'SP202', expiryDate: '2024-11-15' }
        ]
      }
    },
    'Daily Needs': {
      'PO-00009': {
        grnDate: '2024-05-15', receivedBy: 'Admin',
        items: [
          { id: 1, name: 'Milk Packets', orderedQty: 200, receivedQty: 200, acceptedQty: 200, rejectedQty: 0, unit: 'Pcs', batchNo: 'DN301', expiryDate: '2024-05-30' }
        ]
      }
    },
    'ABC Enterprises': {
      'PO-00008': {
        grnDate: '2024-05-10', receivedBy: 'Vikram',
        items: [
          { id: 1, name: 'Soaps Multipack', orderedQty: 25, receivedQty: 25, acceptedQty: 25, rejectedQty: 0, unit: 'Box', batchNo: 'ABC401', expiryDate: '2026-01-01' }
        ]
      }
    }
  });

  const [supplier, setSupplier] = useState('Raj Traders');
  const availablePos = Object.keys(grnPagesData[supplier] || {});
  const [poNo, setPoNo] = useState(availablePos[0] || 'PO-00012');
  const [showSaveModal, setShowSaveModal] = useState(false);

  const handleSupplierChange = (newSupplier) => {
    setSupplier(newSupplier);
    const newPos = Object.keys(grnPagesData[newSupplier] || {});
    if (newPos.length > 0) {
      setPoNo(newPos[0]);
    } else {
      setPoNo('');
    }
  };

  const currentGrnData = (grnPagesData[supplier] && grnPagesData[supplier][poNo]) || {
    grnDate: '2024-05-22', receivedBy: '', items: []
  };

  const updateCurrentGrnField = (fields) => {
    setGrnPagesData({
      ...grnPagesData,
      [supplier]: {
        ...(grnPagesData[supplier] || {}),
        [poNo]: { ...currentGrnData, ...fields }
      }
    });
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...currentGrnData.items];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'receivedQty' || field === 'acceptedQty') {
      const rec = parseFloat(field === 'receivedQty' ? value : updated[index].receivedQty) || 0;
      const acc = parseFloat(field === 'acceptedQty' ? value : updated[index].acceptedQty) || 0;
      updated[index].rejectedQty = Math.max(0, rec - acc);
    }
    updateCurrentGrnField({ items: updated });
  };

  const handleSaveStock = () => {
    setShowSaveModal(false);
    setActiveTab('dashboard');
  };

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ ...sectionBadge, backgroundColor: '#b45309' }}>3. Goods Receipt / GRN</div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: '0 0 20px' }}>Create Goods Receipt (GRN)</h2>
      <h3 style={subHeading}>GRN Details</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <Field label="Supplier">
          <select value={supplier} onChange={e => handleSupplierChange(e.target.value)} style={inputStyle()}>
            {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="PO No.">
          <select value={poNo} onChange={e => setPoNo(e.target.value)} style={inputStyle()}>
            {availablePos.map(po => <option key={po} value={po}>{po}</option>)}
          </select>
        </Field>
        <Field label="GRN Date *">
          <input type="date" value={currentGrnData.grnDate} onChange={e => updateCurrentGrnField({ grnDate: e.target.value })} style={inputStyle()} />
        </Field>
        <Field label="Received By">
          <input type="text" value={currentGrnData.receivedBy} onChange={e => updateCurrentGrnField({ receivedBy: e.target.value })} style={inputStyle()} />
        </Field>
      </div>

      <h3 style={subHeading}>Items</h3>
      <div style={{ overflowX: 'auto', marginBottom: 32 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 800 }}>
          <thead>
            <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 12 }}>
              <th style={{ padding: '10px 12px' }}>Item Name</th>
              <th style={{ padding: '10px 12px' }}>Ordered Qty</th>
              <th style={{ padding: '10px 12px' }}>Received Qty</th>
              <th style={{ padding: '10px 12px' }}>Accepted Qty</th>
              <th style={{ padding: '10px 12px' }}>Rejected Qty</th>
              <th style={{ padding: '10px 12px' }}>Unit</th>
              <th style={{ padding: '10px 12px' }}>Batch No.</th>
              <th style={{ padding: '10px 12px' }}>Expiry Date</th>
            </tr>
          </thead>
          <tbody style={{ fontSize: 13, color: '#4a3d35' }}>
            {currentGrnData.items.map((item, idx) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #f4eee7' }}>
                <td style={td}>{item.name}</td>
                <td style={td}>{item.orderedQty}</td>
                <td style={td}>
                  <input type="number" value={item.receivedQty} onChange={e => handleItemChange(idx, 'receivedQty', e.target.value)} style={{ ...tableInput, width: 70 }} />
                </td>
                <td style={td}>
                  <input type="number" value={item.acceptedQty} onChange={e => handleItemChange(idx, 'acceptedQty', e.target.value)} style={{ ...tableInput, width: 70 }} />
                </td>
                <td style={td}>{item.rejectedQty}</td>
                <td style={td}>{item.unit}</td>
                <td style={td}>
                  <input type="text" value={item.batchNo} onChange={e => handleItemChange(idx, 'batchNo', e.target.value)} style={{ ...tableInput, width: 80 }} />
                </td>
                <td style={td}>
                  <input type="date" value={item.expiryDate} onChange={e => handleItemChange(idx, 'expiryDate', e.target.value)} style={{ ...tableInput, width: 130 }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={{ ...secondaryBtn, padding: '10px 24px' }}>Cancel</button>
        <button onClick={() => setShowSaveModal(true)} style={{ ...primaryBtn, backgroundColor: '#b45309', padding: '10px 24px' }}>Save Stock</button>
      </div>

      {showSaveModal && (
        <ModalOverlay zIndex={100}>
          <WindowsModal onSave={handleSaveStock} onDontSave={() => { setShowSaveModal(false); setActiveTab('dashboard'); }} onCancel={() => setShowSaveModal(false)} />
        </ModalOverlay>
      )}
    </div>
  );
}

function PurchaseInvoiceView({ suppliers = [], setActiveTab }) {
  const [invoicePagesData, setInvoicePagesData] = useState({
    'Raj Traders': {
      'INV-00045': {
        grnNo: 'GRN-00023', invoiceDate: '2024-05-23', paymentMethod: 'Bank Transfer',
        paymentDueDate: '2024-06-07', notes: 'Payment after 15 days', otherCharges: 50.00,
        paidAmount: 0.00,
        items: [
          { id: 1, name: 'Rice (Basmati)', qty: 45, rate: 60.00, discount: 0, gst: 5 },
          { id: 2, name: 'Toor Dal', qty: 18, rate: 110.00, discount: 0, gst: 5 },
          { id: 3, name: 'Cooking Oil', qty: 15, rate: 120.00, discount: 0, gst: 5 },
        ]
      },
    },
    'Fresh Wholesale': {
      'INV-00047': {
        grnNo: 'GRN-00021', invoiceDate: '2024-05-21', paymentMethod: 'Cheque',
        paymentDueDate: '2024-06-05', notes: 'PDC Cheque issued', otherCharges: 100.00,
        paidAmount: 2000.00,
        items: [
          { id: 1, name: 'Wheat Flour (Atta)', qty: 95, rate: 40.00, discount: 2, gst: 5 },
          { id: 2, name: 'Sugar', qty: 40, rate: 45.00, discount: 0, gst: 5 }
        ]
      }
    },
    'Shree Provision': {
      'INV-00048': {
        grnNo: 'GRN-00020', invoiceDate: '2024-05-19', paymentMethod: 'Cash',
        paymentDueDate: '2024-05-25', notes: 'Cash payment on delivery', otherCharges: 0.00,
        paidAmount: 4500.00,
        items: [
          { id: 1, name: 'Tea Powder', qty: 10, rate: 350.00, discount: 5, gst: 12 },
          { id: 2, name: 'Poha', qty: 28, rate: 50.00, discount: 0, gst: 5 }
        ]
      },
    },
    'Daily Needs': {
      'INV-00049': {
        grnNo: 'GRN-00019', invoiceDate: '2024-05-16', paymentMethod: 'Bank Transfer',
        paymentDueDate: '2024-05-30', notes: 'Weekly billing', otherCharges: 30.00,
        paidAmount: 6000.00,
        items: [
          { id: 1, name: 'Milk Packets', qty: 200, rate: 30.00, discount: 0, gst: 0 }
        ]
      },
    },
    'ABC Enterprises': {
      'INV-00050': {
        grnNo: 'GRN-00018', invoiceDate: '2024-05-12', paymentMethod: 'Bank Transfer',
        paymentDueDate: '2024-05-27', notes: 'Bulk purchase discount applied', otherCharges: 150.00,
        paidAmount: 0.00,
        items: [
          { id: 1, name: 'Soaps Multipack', qty: 25, rate: 180.00, discount: 5, gst: 18 }
        ]
      }
    }
  });

  const [supplier, setSupplier] = useState('Raj Traders');
  const availableInvoices = Object.keys(invoicePagesData[supplier] || {});
  const [invoiceNo, setInvoiceNo] = useState(availableInvoices[0] || 'INV-00045');
  const [showSaveModal, setShowSaveModal] = useState(false);

  const handleSupplierChange = (newSupplier) => {
    setSupplier(newSupplier);
    const newInvoices = Object.keys(invoicePagesData[newSupplier] || {});
    if (newInvoices.length > 0) {
      setInvoiceNo(newInvoices[0]);
    } else {
      setInvoiceNo('');
    }
  };

  const currentInvoiceData = (invoicePagesData[supplier] && invoicePagesData[supplier][invoiceNo]) || {
    grnNo: '', invoiceDate: '2024-05-23', paymentMethod: 'Bank Transfer', paymentDueDate: '2024-06-07', notes: '', otherCharges: 0, paidAmount: 0, items: []
  };

  const updateInvoiceField = (fields) => {
    setInvoicePagesData({
      ...invoicePagesData,
      [supplier]: {
        ...(invoicePagesData[supplier] || {}),
        [invoiceNo]: { ...currentInvoiceData, ...fields }
      }
    });
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...currentInvoiceData.items];
    updated[index] = { ...updated[index], [field]: parseFloat(value) || value };
    updateInvoiceField({ items: updated });
  };

  const calculateSubTotal = () => currentInvoiceData.items.reduce((acc, item) => {
    const sub = item.qty * item.rate;
    return acc + (sub - (sub * (item.discount / 100)));
  }, 0);

  const calculateGstTotal = () => currentInvoiceData.items.reduce((acc, item) => {
    const sub = item.qty * item.rate;
    const afterDisc = sub - (sub * (item.discount / 100));
    return acc + (afterDisc * (item.gst / 100));
  }, 0);

  const subTotal = calculateSubTotal();
  const gstTotal = calculateGstTotal();
  const totalAmount = subTotal + gstTotal + (parseFloat(currentInvoiceData.otherCharges) || 0);
  const dueAmount = totalAmount - (parseFloat(currentInvoiceData.paidAmount) || 0);

  const handleFinalSave = () => {
    setShowSaveModal(false);
    setActiveTab('dashboard');
  };

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ ...sectionBadge, backgroundColor: '#b45309' }}>4. Purchase Invoice</div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: '0 0 20px' }}>Create Purchase Invoice</h2>
      <h3 style={subHeading}>Invoice Details</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <Field label="Supplier">
          <select value={supplier} onChange={e => handleSupplierChange(e.target.value)} style={inputStyle()}>
            {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Invoice No. *">
          <select value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} style={inputStyle()}>
            {availableInvoices.map(inv => <option key={inv} value={inv}>{inv}</option>)}
          </select>
        </Field>
        <Field label="Invoice Date *">
          <input type="date" value={currentInvoiceData.invoiceDate} onChange={e => updateInvoiceField({ invoiceDate: e.target.value })} style={inputStyle()} />
        </Field>
        <Field label="GRN No.">
          <input type="text" value={currentInvoiceData.grnNo} readOnly style={{ ...inputStyle(), backgroundColor: '#fbf8f3' }} />
        </Field>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24, marginBottom: 24 }}>
        <div>
          <h3 style={subHeading}>Items</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 12 }}>
                  <th style={{ padding: '10px 12px' }}>#</th>
                  <th style={{ padding: '10px 12px' }}>Item Name</th>
                  <th style={{ padding: '10px 12px' }}>Qty</th>
                  <th style={{ padding: '10px 12px' }}>Rate (₹)</th>
                  <th style={{ padding: '10px 12px' }}>Discount (%)</th>
                  <th style={{ padding: '10px 12px' }}>GST (%)</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: 13, color: '#4a3d35' }}>
                {currentInvoiceData.items.map((item, idx) => {
                  const sub = item.qty * item.rate;
                  const itemAmount = sub - (sub * (item.discount / 100));
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f4eee7' }}>
                      <td style={td}>{idx + 1}</td>
                      <td style={{ ...td, fontWeight: 500 }}>{item.name}</td>
                      <td style={td}>
                        <input type="number" value={item.qty} onChange={e => handleItemChange(idx, 'qty', e.target.value)} style={{ ...tableInput, width: 60 }} />
                      </td>
                      <td style={td}>
                        <input type="number" value={item.rate} onChange={e => handleItemChange(idx, 'rate', e.target.value)} style={{ ...tableInput, width: 80 }} />
                      </td>
                      <td style={td}>
                        <input type="number" value={item.discount} onChange={e => handleItemChange(idx, 'discount', e.target.value)} style={{ ...tableInput, width: 50 }} />
                      </td>
                      <td style={td}>
                        <input type="number" value={item.gst} onChange={e => handleItemChange(idx, 'gst', e.target.value)} style={{ ...tableInput, width: 50 }} />
                      </td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>
                        {itemAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ backgroundColor: '#fbf8f3', padding: 16, borderRadius: 12, border: '1px solid #e7ded3', fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, color: '#594c43' }}>
            <span>Sub Total</span>
            <span style={{ fontWeight: 600, color: '#101828' }}>{subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, color: '#594c43' }}>
            <span>GST Total</span>
            <span style={{ fontWeight: 600, color: '#101828' }}>{gstTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, color: '#594c43' }}>
            <span>Other Charges</span>
            <input type="number" value={currentInvoiceData.otherCharges} onChange={e => updateInvoiceField({ otherCharges: parseFloat(e.target.value) || 0 })} style={{ ...tableInput, width: 80, textAlign: 'right' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14, fontWeight: 700, color: '#101828', borderTop: '1px dashed #dfd1c2', paddingTop: 10 }}>
            <span>Total Amount (₹)</span>
            <span>{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, color: '#594c43' }}>
            <span>Paid Amount</span>
            <input type="number" value={currentInvoiceData.paidAmount} onChange={e => updateInvoiceField({ paidAmount: parseFloat(e.target.value) || 0 })} style={{ ...tableInput, width: 80, textAlign: 'right' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#101828', borderTop: '1px solid #e7ded3', paddingTop: 10 }}>
            <span>Due Amount</span>
            <span>{dueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      <h3 style={subHeading}>Payment</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '200px 220px 1fr', gap: 16, marginBottom: 32 }}>
        <Field label="Payment Method">
          <select value={currentInvoiceData.paymentMethod} onChange={e => updateInvoiceField({ paymentMethod: e.target.value })} style={inputStyle()}>
            <option>Bank Transfer</option>
            <option>Cash</option>
            <option>UPI</option>
            <option>Cheque</option>
          </select>
        </Field>
        <Field label="Payment Due Date">
          <input type="date" value={currentInvoiceData.paymentDueDate} onChange={e => updateInvoiceField({ paymentDueDate: e.target.value })} style={inputStyle()} />
        </Field>
        <Field label="Notes">
          <input type="text" value={currentInvoiceData.notes} onChange={e => updateInvoiceField({ notes: e.target.value })} placeholder="Add payment notes..." style={inputStyle()} />
        </Field>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button onClick={() => setActiveTab('dashboard')} style={{ ...secondaryBtn, padding: '10px 24px' }}>Cancel</button>
        <button onClick={() => setShowSaveModal(true)} style={{ ...primaryBtn, backgroundColor: '#b45309', padding: '10px 28px' }}>Save Changes</button>
      </div>

      {showSaveModal && (
        <ModalOverlay zIndex={100}>
          <WindowsModal onSave={handleFinalSave} onDontSave={() => { setShowSaveModal(false); setActiveTab('dashboard'); }} onCancel={() => setShowSaveModal(false)} />
        </ModalOverlay>
      )}
    </div>
  );
}

function PurchaseReturnView({ suppliers = [], setActiveTab }) {
  const [returnPagesData, setReturnPagesData] = useState({
    'Raj Traders': {
      'INV-00045': {
        returnDate: '2024-05-24',
        items: [
          { id: 1, name: 'Toor Dal', qty: 2, rate: 110.00, reason: 'Damaged' },
          { id: 2, name: 'Cooking Oil', qty: 1, rate: 120.00, reason: 'Quality Issue' }
        ]
      },
    },
    'Fresh Wholesale': {
      'INV-00047': {
        returnDate: '2024-05-22',
        items: [
          { id: 1, name: 'Wheat Flour (Atta)', qty: 5, rate: 40.00, reason: 'Damaged' },
          { id: 2, name: 'Sugar', qty: 2, rate: 45.00, reason: 'Expired' }
        ]
      },
    },
    'Shree Provision': {
      'INV-00048': {
        returnDate: '2024-05-20',
        items: [
          { id: 1, name: 'Poha', qty: 2, rate: 50.00, reason: 'Quality Issue' }
        ]
      },
    },
    'Daily Needs': {
      'INV-00049': {
        returnDate: '2024-05-17',
        items: [
          { id: 1, name: 'Milk Packets', qty: 10, rate: 30.00, reason: 'Expired' }
        ]
      },
    },
    'ABC Enterprises': {
      'INV-00050': {
        returnDate: '2024-05-14',
        items: [
          { id: 1, name: 'Soaps Multipack', qty: 1, rate: 180.00, reason: 'Damaged' }
        ]
      }
    }
  });

  const [supplier, setSupplier] = useState('Raj Traders');
  const availableInvoices = Object.keys(returnPagesData[supplier] || {});
  const [invoiceNo, setInvoiceNo] = useState(availableInvoices[0] || 'INV-00045');
  const [showSaveModal, setShowSaveModal] = useState(false);

  const handleSupplierChange = (newSupplier) => {
    setSupplier(newSupplier);
    const newInvoices = Object.keys(returnPagesData[newSupplier] || {});
    if (newInvoices.length > 0) {
      setInvoiceNo(newInvoices[0]);
    } else {
      setInvoiceNo('');
    }
  };

  const currentReturnData = (returnPagesData[supplier] && returnPagesData[supplier][invoiceNo]) || { returnDate: '2024-05-24', items: [] };

  const updateCurrentReturnField = (fields) => {
    setReturnPagesData({
      ...returnPagesData,
      [supplier]: {
        ...(returnPagesData[supplier] || {}),
        [invoiceNo]: { ...currentReturnData, ...fields }
      }
    });
  };

  const handleQtyChange = (id, newQty) => {
    const val = parseFloat(newQty) || 0;
    const updatedItems = currentReturnData.items.map(item => item.id === id ? { ...item, qty: val } : item);
    updateCurrentReturnField({ items: updatedItems });
  };

  const handleReasonChange = (id, newReason) => {
    const updatedItems = currentReturnData.items.map(item => item.id === id ? { ...item, reason: newReason } : item);
    updateCurrentReturnField({ items: updatedItems });
  };

  const totalAmount = currentReturnData.items.reduce((sum, item) => sum + (item.qty * item.rate), 0);

  const handleFinalSave = () => {
    setShowSaveModal(false);
    setActiveTab('dashboard');
  };

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ ...sectionBadge, backgroundColor: '#b45309' }}>5. Purchase Return</div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: '0 0 20px' }}>Create Purchase Return</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <Field label="Supplier">
          <select value={supplier} onChange={e => handleSupplierChange(e.target.value)} style={inputStyle()}>
            {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Invoice No.">
          <select value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} style={inputStyle()}>
            {availableInvoices.map(inv => <option key={inv} value={inv}>{inv}</option>)}
          </select>
        </Field>
        <Field label="Return Date *">
          <input type="date" value={currentReturnData.returnDate} onChange={e => updateCurrentReturnField({ returnDate: e.target.value })} style={inputStyle()} />
        </Field>
      </div>

      <div style={{ marginBottom: 20 }}>
        <h3 style={subHeading}>Items</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 12, borderBottom: '1px solid #e7ded3' }}>
                <th style={{ padding: '10px 12px', width: 40 }}>#</th>
                <th style={{ padding: '10px 12px' }}>Item Name</th>
                <th style={{ padding: '10px 12px' }}>Return Qty</th>
                <th style={{ padding: '10px 12px' }}>Rate (₹)</th>
                <th style={{ padding: '10px 12px' }}>Amount (₹)</th>
                <th style={{ padding: '10px 12px' }}>Reason</th>
              </tr>
            </thead>
            <tbody style={{ fontSize: 13, color: '#4a3d35' }}>
              {currentReturnData.items.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f4eee7' }}>
                  <td style={{ ...td, color: '#9a8c81' }}>{idx + 1}</td>
                  <td style={{ ...td, fontWeight: 500 }}>{item.name}</td>
                  <td style={td}>
                    <input type="number" min="1" value={item.qty} onChange={e => handleQtyChange(item.id, e.target.value)} style={{ ...tableInput, width: 60, textAlign: 'center' }} />
                  </td>
                  <td style={td}>{item.rate.toFixed(2)}</td>
                  <td style={{ ...td, fontWeight: 600 }}>{(item.qty * item.rate).toFixed(2)}</td>
                  <td style={td}>
                    <select value={item.reason} onChange={e => handleReasonChange(item.id, e.target.value)} style={{ ...tableInput, width: 140 }}>
                      <option value="Damaged">Damaged</option>
                      <option value="Wrong Item">Wrong Item</option>
                      <option value="Expired">Expired</option>
                      <option value="Quality Issue">Quality Issue</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 32 }}>
        <div style={{ backgroundColor: '#fbf8f3', padding: '10px 24px', borderRadius: 8, border: '1px solid #e7ded3', display: 'flex', gap: 32, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#594c43' }}>Total Amount (₹)</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#101828' }}>{totalAmount.toFixed(2)}</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button type="button" onClick={() => setActiveTab('dashboard')} style={{ ...secondaryBtn, padding: '10px 24px' }}>Cancel</button>
        <button type="button" onClick={() => setShowSaveModal(true)} style={{ ...primaryBtn, backgroundColor: '#b45309', padding: '10px 28px' }}>Save Return</button>
      </div>

      {showSaveModal && (
        <ModalOverlay zIndex={100}>
          <WindowsModal onSave={handleFinalSave} onDontSave={() => { setShowSaveModal(false); setActiveTab('dashboard'); }} onCancel={() => setShowSaveModal(false)} />
        </ModalOverlay>
      )}
    </div>
  );
}

function PaymentManagementView({ suppliers = [], setActiveTab }) {
  const [selectedSupplier, setSelectedSupplier] = useState('Raj Traders');
  const [supplierPaymentsMap, setSupplierPaymentsMap] = useState({
    'Raj Traders': [
      { id: 101, invoiceNo: 'INV-00045', supplier: 'Raj Traders', paymentDate: '2024-05-20', invoiceAmount: 7194.20, paidAmount: 3000.00, dueAmount: 4194.20, status: 'Partial' },
      { id: 102, invoiceNo: 'INV-00046', supplier: 'Raj Traders', paymentDate: '2024-05-24', invoiceAmount: 2100.00, paidAmount: 1000.00, dueAmount: 1100.00, status: 'Partial' }
    ],
    'Fresh Wholesale': [
      { id: 201, invoiceNo: 'INV-00047', supplier: 'Fresh Wholesale', paymentDate: '2024-05-19', invoiceAmount: 5700.00, paidAmount: 2000.00, dueAmount: 3700.00, status: 'Partial' },
      { id: 202, invoiceNo: 'INV-00044', supplier: 'Fresh Wholesale', paymentDate: '2024-05-15', invoiceAmount: 5310.00, paidAmount: 5310.00, dueAmount: 0.00, status: 'Paid' }
    ],
    'Shree Provision': [
      { id: 301, invoiceNo: 'INV-00048', supplier: 'Shree Provision', paymentDate: '2024-05-18', invoiceAmount: 4900.00, paidAmount: 4500.00, dueAmount: 400.00, status: 'Partial' },
      { id: 302, invoiceNo: 'INV-00043', supplier: 'Shree Provision', paymentDate: '2024-05-10', invoiceAmount: 4725.00, paidAmount: 0.00, dueAmount: 4725.00, status: 'Due' }
    ],
    'Daily Needs': [
      { id: 401, invoiceNo: 'INV-00049', supplier: 'Daily Needs', paymentDate: '2024-05-16', invoiceAmount: 6030.00, paidAmount: 6000.00, dueAmount: 30.00, status: 'Partial' },
      { id: 402, invoiceNo: 'INV-00042', supplier: 'Daily Needs', paymentDate: '2024-05-12', invoiceAmount: 2360.00, paidAmount: 2360.00, dueAmount: 0.00, status: 'Paid' }
    ],
    'ABC Enterprises': [
      { id: 501, invoiceNo: 'INV-00050', supplier: 'ABC Enterprises', paymentDate: '2024-05-12', invoiceAmount: 5460.00, paidAmount: 0.00, dueAmount: 5460.00, status: 'Due' }
    ]
  });

  const [editingPayment, setEditingPayment] = useState(null);
  const [editFormData, setEditFormData] = useState({
    paymentDate: '',
    invoiceNo: '',
    supplier: '',
    invoiceAmount: '',
    paidAmount: '',
    dueAmount: '',
    status: 'Partial'
  });
  const [editErrors, setEditErrors] = useState({});

  const currentPayments = selectedSupplier === 'All Suppliers'
    ? Object.values(supplierPaymentsMap).flat()
    : (supplierPaymentsMap[selectedSupplier] || []);

  const handlePrint = () => window.print();

  const handleOpenEdit = (invoice) => {
    setEditingPayment(invoice);
    setEditFormData({
      paymentDate: invoice.paymentDate,
      invoiceNo: invoice.invoiceNo,
      supplier: invoice.supplier || selectedSupplier,
      invoiceAmount: invoice.invoiceAmount,
      paidAmount: invoice.paidAmount,
      dueAmount: invoice.dueAmount,
      status: invoice.status
    });
    setEditErrors({});
  };

  const handleSupplierChangeInEdit = (e) => {
    const val = e.target.value;
    if (/^[a-zA-Z\s]*$/.test(val)) {
      setEditFormData({ ...editFormData, supplier: val });
    }
  };

  const handlePaidAmountChange = (val) => {
    const paidVal = parseFloat(val) || 0;
    const invAmt = parseFloat(editFormData.invoiceAmount) || 0;
    const dueVal = Math.max(0, invAmt - paidVal);

    let autoStatus = editFormData.status;
    if (paidVal >= invAmt && invAmt > 0) {
      autoStatus = 'Paid';
    } else if (paidVal > 0) {
      autoStatus = 'Partial';
    } else {
      autoStatus = 'Due';
    }

    setEditFormData({
      ...editFormData,
      paidAmount: val,
      dueAmount: dueVal,
      status: autoStatus
    });
  };

  const handleStatusChange = (newStatus) => {
    const invAmt = parseFloat(editFormData.invoiceAmount) || 0;
    let newPaid = editFormData.paidAmount;
    let newDue = editFormData.dueAmount;

    if (newStatus === 'Paid') {
      newPaid = invAmt;
      newDue = 0;
    } else if (newStatus === 'Due') {
      newPaid = 0;
      newDue = invAmt;
    } else if (newStatus === 'Partial') {
      if (parseFloat(newPaid) >= invAmt || parseFloat(newPaid) <= 0) {
        newPaid = invAmt / 2;
        newDue = invAmt / 2;
      } else {
        newDue = Math.max(0, invAmt - parseFloat(newPaid));
      }
    }

    setEditFormData({
      ...editFormData,
      status: newStatus,
      paidAmount: newPaid,
      dueAmount: newDue
    });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const errors = {};
    const paidVal = parseFloat(editFormData.paidAmount);
    if (isNaN(paidVal) || paidVal < 0) {
      errors.paidAmount = 'Please enter a valid non-negative amount';
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    const updatedPaid = paidVal;
    const invAmt = parseFloat(editFormData.invoiceAmount) || 0;
    const updatedDue = Math.max(0, invAmt - updatedPaid);

    const targetSupplier = editFormData.supplier || selectedSupplier;
    const supList = supplierPaymentsMap[targetSupplier] || [];
    const updatedList = supList.map(p => p.id === editingPayment.id ? {
      ...p,
      paymentDate: editFormData.paymentDate,
      invoiceNo: editFormData.invoiceNo,
      supplier: editFormData.supplier,
      paidAmount: updatedPaid,
      dueAmount: updatedDue,
      status: editFormData.status
    } : p);

    setSupplierPaymentsMap({
      ...supplierPaymentsMap,
      [targetSupplier]: updatedList
    });

    setEditingPayment(null);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Partial':
        return { bg: '#fff3e0', color: '#ff9800', border: '#ffe0b2' };
      case 'Paid':
        return { bg: '#e8f5e9', color: '#4caf50', border: '#c8e6c9' };
      case 'Due':
        return { bg: '#ffebee', color: '#f44336', border: '#ffcdd2' };
      default:
        return { bg: '#f4eee7', color: '#594c43', border: '#dfd1c2' };
    }
  };

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab && setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ backgroundColor: '#b45309', color: '#fff', padding: '6px 16px', borderRadius: 8, fontWeight: 700, fontSize: 14 }}>
          6. Payment Management
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: 0 }}>Supplier Payments</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#594c43' }}>Select Supplier Page:</label>
          <select
            value={selectedSupplier}
            onChange={(e) => { setSelectedSupplier(e.target.value); setPaymentPage(1); }}
            style={{ ...inputStyle(), width: 220, fontWeight: 600, color: '#b45309' }}
          >
            <option value="All Suppliers">All Suppliers</option>
            {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#fbf8f3', color: '#6f6258', fontSize: 12, borderBottom: '1px solid #e7ded3' }}>
            <th style={{ padding: '12px 16px' }}>Payment Date</th>
            <th style={{ padding: '12px 16px' }}>Invoice No.</th>
            <th style={{ padding: '12px 16px' }}>Supplier</th>
            <th style={{ padding: '12px 16px' }}>Invoice Amount</th>
            <th style={{ padding: '12px 16px' }}>Paid Amount</th>
            <th style={{ padding: '12px 16px' }}>Due Amount</th>
            <th style={{ padding: '12px 16px' }}>Status</th>
            <th style={{ padding: '12px 16px', textAlign: 'center' }}>Action</th>
          </tr>
        </thead>
        <tbody style={{ fontSize: 13, color: '#4a3d35' }}>
          {paginatedPayments.map((row) => {
            const badge = getStatusBadge(row.status);
            return (
              <tr key={row.id} style={{ borderBottom: '1px solid #f4eee7' }}>
                <td style={{ padding: '12px 16px' }}>{row.paymentDate}</td>
                <td style={{ padding: '12px 16px', fontWeight: 600 }}>{row.invoiceNo}</td>
                <td style={{ padding: '12px 16px', color: '#6f6258' }}>
                  <span
                    onClick={() => setSelectedSupplier(row.supplier)}
                    style={{ cursor: 'pointer', textDecoration: 'underline', color: '#b45309', fontWeight: 600 }}
                  >
                    {row.supplier}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>₹ {row.invoiceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '12px 16px' }}>₹ {row.paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '12px 16px' }}>₹ {row.dueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ backgroundColor: badge.bg, color: badge.color, padding: '3px 12px', borderRadius: 12, fontSize: 11, fontWeight: 600, border: `1px solid ${badge.border}` }}>
                    {row.status}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                    <button title="Edit" onClick={() => handleOpenEdit(row)} style={{ border: 0, background: '#fff8ef', padding: 6, borderRadius: 6, cursor: 'pointer', color: '#b45309' }}>
                      <Edit2 size={14} />
                    </button>
                    <button title="Print" onClick={handlePrint} style={{ border: 0, background: '#fff8ef', padding: 6, borderRadius: 6, cursor: 'pointer', color: '#b45309' }}>
                      <Printer size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {!currentPayments.length && <tr><td colSpan={8} style={{ padding: 24, textAlign: 'center', color: '#6f6258' }}>No payments found for this supplier.</td></tr>}
        </tbody>
      </table>

      {editingPayment && (
        <ModalOverlay zIndex={100}>
          <div style={{ backgroundColor: '#fff', borderRadius: 14, width: 450, padding: 24, boxShadow: '0 20px 25px 5px rgba(0,0,0,.1)' }}>
            <ModalHeader title={'Edit Payment'} onClose={() => setEditingPayment(null)} />
            <form onSubmit={handleSaveEdit}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Field label="Payment Date">
                  <input
                    type="date"
                    value={editFormData.paymentDate}
                    onChange={e => setEditFormData({ ...editFormData, paymentDate: e.target.value })}
                    style={inputStyle()}
                  />
                </Field>
                <Field label="Invoice No.">
                  <input
                    type="text"
                    value={editFormData.invoiceNo}
                    onChange={e => setEditFormData({ ...editFormData, invoiceNo: e.target.value })}
                    style={inputStyle()}
                  />
                </Field>
                <Field label="Supplier">
                  <input
                    type="text"
                    value={editFormData.supplier}
                    onChange={handleSupplierChangeInEdit}
                    placeholder="Only characters allowed"
                    style={inputStyle()}
                  />
                </Field>
                <Field label="Invoice Amount (₹)">
                  <input
                    type="number"
                    value={editFormData.invoiceAmount}
                    onChange={e => {
                      const inv = e.target.value;
                      setEditFormData({ ...editFormData, invoiceAmount: inv });
                      handlePaidAmountChange(editFormData.paidAmount);
                    }}
                    style={inputStyle()}
                  />
                </Field>
                <Field label="Paid Amount (₹) *" error={editErrors.paidAmount}>
                  <input
                    type="number"
                    step="0.01"
                    value={editFormData.paidAmount}
                    onChange={e => handlePaidAmountChange(e.target.value)}
                    style={inputStyle(editErrors.paidAmount)}
                  />
                </Field>
                <Field label="Due Amount (₹)">
                  <input
                    type="number"
                    value={editFormData.dueAmount}
                    readOnly
                    style={{ ...inputStyle(), backgroundColor: '#fbf8f3' }}
                  />
                </Field>
                <Field label="Status">
                  <select
                    value={editFormData.status}
                    onChange={e => handleStatusChange(e.target.value)}
                    style={inputStyle()}
                  >
                    <option value="Partial">Partial</option>
                    <option value="Paid">Paid</option>
                    <option value="Due">Due</option>
                  </select>
                </Field>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="submit" style={primaryBtn}>Update Payment</button>
                <button type="button" onClick={() => setEditingPayment(null)} style={secondaryBtn}>Cancel</button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}

function RecordPaymentView({ suppliers = [], setActiveTab }) {
  const [supplierRecordData, setSupplierRecordData] = useState({
    'Raj Traders': {
      invoices: {
        'INV-00045': { paymentDate: '2024-05-24', invoiceAmount: 7194.20, paidAmount: 3000.00, paymentMethod: 'Bank Transfer', referenceNo: 'UTR123456789' },
        'INV-00046': { paymentDate: '2024-05-25', invoiceAmount: 2100.00, paidAmount: 1000.00, paymentMethod: 'UPI', referenceNo: 'UPI987654321' }
      },
    },
    'Fresh Wholesale': {
      invoices: {
        'INV-00047': { paymentDate: '2024-05-21', invoiceAmount: 5700.00, paidAmount: 2000.00, paymentMethod: 'Cheque', referenceNo: 'CHQ456789' },
        'INV-00044': { paymentDate: '2024-05-15', invoiceAmount: 5310.00, paidAmount: 5310.00, paymentMethod: 'Bank Transfer', referenceNo: 'UTR99887766' }
      },
    },
    'Shree Provision': {
      invoices: {
        'INV-00048': { paymentDate: '2024-05-19', invoiceAmount: 4900.00, paidAmount: 4500.00, paymentMethod: 'Cash', referenceNo: 'CASH-001' },
        'INV-00043': { paymentDate: '2024-05-10', invoiceAmount: 4725.00, paidAmount: 0.00, paymentMethod: 'Bank Transfer', referenceNo: '' }
      }
    },
    'Daily Needs': {
      invoices: {
        'INV-00049': { paymentDate: '2024-05-16', invoiceAmount: 6030.00, paidAmount: 6000.00, paymentMethod: 'Bank Transfer', referenceNo: 'UTR77665544' }
      }
    },
    'ABC Enterprises': {
      invoices: {
        'INV-00050': { paymentDate: '2024-05-12', invoiceAmount: 5460.00, paidAmount: 0.00, paymentMethod: 'Cheque', referenceNo: 'CHQ000123' }
      }
    }
  });

  const [selectedSupplier, setSelectedSupplier] = useState('Raj Traders');
  const availableInvoices = Object.keys(supplierRecordData[selectedSupplier]?.invoices || {});
  const [selectedInvoiceNo, setSelectedInvoiceNo] = useState(availableInvoices[0] || '');

  const currentDetails = supplierRecordData[selectedSupplier]?.invoices[selectedInvoiceNo] || {
    paymentDate: '2024-05-01',
    invoiceAmount: 0.00,
    paidAmount: 0.00,
    paymentMethod: 'Bank Transfer',
    referenceNo: ''
  };

  const [paymentDate, setPaymentDate] = useState(currentDetails.paymentDate);
  const [paymentMethod, setPaymentMethod] = useState(currentDetails.paymentMethod);
  const [amountPaid, setAmountPaid] = useState(currentDetails.paidAmount);
  const [referenceNo, setReferenceNo] = useState(currentDetails.referenceNo);
  const [showSaveModal, setShowSaveModal] = useState(false);

  const handleSupplierChange = (newSupplier) => {
    setSelectedSupplier(newSupplier);
    const newInvoices = Object.keys(supplierRecordData[newSupplier]?.invoices || {});
    const firstInvoice = newInvoices[0] || '';
    setSelectedInvoiceNo(firstInvoice);

    if (firstInvoice && supplierRecordData[newSupplier]?.invoices[firstInvoice]) {
      const details = supplierRecordData[newSupplier].invoices[firstInvoice];
      setPaymentDate(details.paymentDate);
      setPaymentMethod(details.paymentMethod);
      setAmountPaid(details.paidAmount);
      setReferenceNo(details.referenceNo);
    }
  };

  const handleInvoiceChange = (newInvNo) => {
    setSelectedInvoiceNo(newInvNo);
    const details = supplierRecordData[selectedSupplier]?.invoices[newInvNo];
    if (details) {
      setPaymentDate(details.paymentDate);
      setPaymentMethod(details.paymentMethod);
      setAmountPaid(details.paidAmount);
      setReferenceNo(details.referenceNo);
    }
  };

  const invoiceAmount = currentDetails.invoiceAmount || 0;
  const paidVal = parseFloat(amountPaid) || 0;
  const dueAmount = Math.max(0, invoiceAmount - paidVal);

  const handleFinalSave = () => {
    if (selectedSupplier && selectedInvoiceNo) {
      setSupplierRecordData({
        ...supplierRecordData,
        [selectedSupplier]: {
          ...supplierRecordData[selectedSupplier],
          invoices: {
            ...supplierRecordData[selectedSupplier]?.invoices,
            [selectedInvoiceNo]: {
              ...currentDetails,
              paymentDate,
              paymentMethod,
              paidAmount: paidVal,
              referenceNo
            }
          }
        }
      });
    }
    setShowSaveModal(false);
    setActiveTab('dashboard');
  };

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24, maxWidth: 850, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ ...sectionBadge, backgroundColor: '#b45309' }}>7. Record Payment</div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: '0 0 20px' }}>
        Record Payment ({selectedSupplier})
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
        <Field label="Supplier *">
          <select value={selectedSupplier} onChange={e => handleSupplierChange(e.target.value)} style={inputStyle()}>
            {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Invoice No. *">
          <select value={selectedInvoiceNo} onChange={e => handleInvoiceChange(e.target.value)} style={inputStyle()}>
            {availableInvoices.map(inv => <option key={inv} value={inv}>{inv}</option>)}
          </select>
        </Field>
        <Field label="Payment Date *">
          <input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} style={inputStyle()} />
        </Field>
      </div>

      <div style={{ backgroundColor: '#fbf8f3', borderRadius: 12, padding: '16px 24px', border: '1px solid #f4eee7', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: '#6f6258', fontWeight: 500, marginBottom: 4 }}>Invoice Amount</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#101828' }}>
            {invoiceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, color: '#6f6258', fontWeight: 500, marginBottom: 4 }}>Paid Amount</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#101828' }}>
            {paidVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, color: '#6f6258', fontWeight: 500, marginBottom: 4 }}>Due Amount</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: dueAmount > 0 ? '#ef4444' : '#10b981' }}>
            {dueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <h3 style={subHeading}>Payment Details</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        <Field label="Payment Method">
          <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={inputStyle()}>
            <option>Bank Transfer</option>
            <option>Cash</option>
            <option>UPI</option>
            <option>Cheque</option>
          </select>
        </Field>
        <Field label="Amount Paid *">
          <input type="number" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} style={inputStyle()} />
        </Field>
        <Field label="Reference No.">
          <input type="text" value={referenceNo} onChange={e => setReferenceNo(e.target.value)} style={inputStyle()} />
        </Field>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button type="button" onClick={() => setActiveTab('dashboard')} style={{ ...secondaryBtn, padding: '10px 24px' }}>
          Cancel
        </button>
        <button type="button" onClick={() => setShowSaveModal(true)} style={{ ...primaryBtn, backgroundColor: '#b45309', padding: '10px 28px' }}>
          Save Payment
        </button>
      </div>

      {showSaveModal && (
        <ModalOverlay zIndex={100}>
          <WindowsModal onSave={handleFinalSave} onDontSave={() => { setShowSaveModal(false); setActiveTab('dashboard'); }} onCancel={() => setShowSaveModal(false)} />
        </ModalOverlay>
      )}
    </div>
  );
}

function PurchaseReportsView({ setActiveTab }) {
  const [selectedReport, setSelectedReport] = useState('Purchase Summary');
  const reportDataMap = {
    'Purchase Summary': {
      fromDate: '2024-05-01', toDate: '2024-05-31',
      metrics: { totalPurchase: '₹ 1,25,000', totalPaid: '₹ 85,500', totalDue: '₹ 39,500', totalSuppliers: '18' },
      chartBars: [
        { label: 'Week 1 (1-7 May)', val: 30000 },
        { label: 'Week 2 (8-14 May)', val: 45000 },
        { label: 'Week 3 (15-21 May)', val: 20000 },
        { label: 'Week 4 (22-31 May)', val: 30000 }
      ]
    },
    'Supplier Wise Report': {
      fromDate: '2024-04-01', toDate: '2024-05-31',
      metrics: { totalPurchase: '₹ 1,95,000', totalPaid: '₹ 1,40,000', totalDue: '₹ 55,000', totalSuppliers: '5' },
      chartBars: [
        { label: 'Raj Traders', val: 50000 },
        { label: 'Fresh Wh.', val: 40000 },
        { label: 'Shree Prov.', val: 35000 },
        { label: 'Daily Needs', val: 45000 },
        { label: 'ABC Ent.', val: 25000 }
      ]
    },
    'Item Wise Report': {
      fromDate: '2024-05-10', toDate: '2024-05-25',
      metrics: { totalPurchase: '₹ 98,400', totalPaid: '₹ 70,000', totalDue: '₹ 28,400', totalSuppliers: '8' },
      chartBars: [
        { label: 'Rice', val: 35000 },
        { label: 'Toor Dal', val: 22000 },
        { label: 'Cooking Oil', val: 18000 },
        { label: 'Wheat', val: 15000 },
        { label: 'Sugar', val: 8400 }
      ]
    },
    'Purchase Order Report': {
      fromDate: '2024-05-01', toDate: '2024-05-20',
      metrics: { totalPurchase: '₹ 1,45,000', totalPaid: '₹ 90,000', totalDue: '₹ 55,000', totalSuppliers: '15' },
      chartBars: [
        { label: 'Week 1 (1-7 May)', val: 40000 },
        { label: 'Week 2 (8-14 May)', val: 55000 },
        { label: 'Week 3 (15-20 May)', val: 50000 }
      ]
    },
    'GRN Report': {
      fromDate: '2024-05-05', toDate: '2024-05-28',
      metrics: { totalPurchase: '₹ 1,10,000', totalPaid: '₹ 80,000', totalDue: '₹ 30,000', totalSuppliers: '10' },
      chartBars: [
        { label: 'Week 1 (1-7 May)', val: 20000 },
        { label: 'Week 2 (8-14 May)', val: 40000 },
        { label: 'Week 3 (15-21 May)', val: 30000 },
        { label: 'Week 4 (22-28 May)', val: 20000 }
      ]
    },
    'Invoice Report': {
      fromDate: '2024-05-02', toDate: '2024-05-30',
      metrics: { totalPurchase: '₹ 1,60,000', totalPaid: '₹ 1,15,000', totalDue: '₹ 45,000', totalSuppliers: '14' },
      chartBars: [
        { label: 'Week 1 (1-7 May)', val: 45000 },
        { label: 'Week 2 (8-14 May)', val: 35000 },
        { label: 'Week 3 (15-21 May)', val: 50000 },
        { label: 'Week 4 (22-30 May)', val: 30000 }
      ]
    },
    'Return Report': {
      fromDate: '2024-05-12', toDate: '2024-05-31',
      metrics: { totalPurchase: '₹ 15,400', totalPaid: '₹ 10,000', totalDue: '₹ 5,400', totalSuppliers: '4' },
      chartBars: [
        { label: 'Damaged', val: 5000 },
        { label: 'Wrong Item', val: 3400 },
        { label: 'Expired', val: 4000 },
        { label: 'Quality Issue', val: 3000 }
      ]
    },
    'Payment Report': {
      fromDate: '2024-05-01', toDate: '2024-05-31',
      metrics: { totalPurchase: '₹ 1,25,000', totalPaid: '₹ 85,500', totalDue: '₹ 39,500', totalSuppliers: '12' },
      chartBars: [
        { label: 'Week 1 (1-7 May)', val: 25000 },
        { label: 'Week 2 (8-14 May)', val: 30000 },
        { label: 'Week 3 (15-21 May)', val: 15500 },
        { label: 'Week 4 (22-31 May)', val: 15000 }
      ]
    },
    'Outstanding Report': {
      fromDate: '2024-05-01', toDate: '2024-05-31',
      metrics: { totalPurchase: '₹ 1,25,000', totalPaid: '₹ 85,500', totalDue: '₹ 39,500', totalSuppliers: '6' },
      chartBars: [
        { label: 'Week 1 (1-7 May)', val: 5000 },
        { label: 'Week 2 (8-14 May)', val: 12000 },
        { label: 'Week 3 (15-21 May)', val: 10000 },
        { label: 'Week 4 (22-31 May)', val: 12500 }
      ]
    }
  };

  const reportTabs = [
    'Purchase Summary',
    'Supplier Wise Report',
    'Item Wise Report',
    'Purchase Order Report',
    'GRN Report',
    'Invoice Report',
    'Return Report',
    'Payment Report',
    'Outstanding Report'
  ];

  const currentReportData = reportDataMap[selectedReport] || reportDataMap['Purchase Summary'];
  const [fromDate, setFromDate] = useState(currentReportData.fromDate);
  const [toDate, setToDate] = useState(currentReportData.toDate);

  const handleTabChange = (tab) => {
    setSelectedReport(tab);
    setFromDate(reportDataMap[tab]?.fromDate || '2024-05-01');
    setToDate(reportDataMap[tab]?.toDate || '2024-05-31');
  };

  const maxVal = Math.max(...currentReportData.chartBars.map(b => b.val), 50000);

  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e7ded3', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('dashboard')} style={backBtn}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ backgroundColor: '#b45309', color: '#fff', padding: '6px 16px', borderRadius: 8, fontWeight: 700, fontSize: 14 }}>
          8. PURCHASE REPORTS
        </div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', margin: '0 0 20px' }}>Purchase Reports</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {reportTabs.map(tab => {
            const isActive = selectedReport === tab;
            return (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                style={{
                  textAlign: 'left',
                  padding: '12px 16px',
                  borderRadius: 10,
                  border: 0,
                  backgroundColor: isActive ? '#fff4e8' : 'transparent',
                  color: isActive ? '#b45309' : '#594c43',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#172033', margin: '0 0 16px' }}>{selectedReport}</h3>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#6f6258', marginBottom: 4 }}>From Date</label>
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ ...inputStyle(), width: 160 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#6f6258', marginBottom: 4 }}>To Date</label>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ ...inputStyle(), width: 160 }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
            <div style={{ backgroundColor: '#fff7ed', padding: 14, borderRadius: 12, border: '1px solid #f1dfcc' }}>
              <div style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>Total Purchase</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#101828', marginTop: 4 }}>{currentReportData.metrics.totalPurchase}</div>
            </div>
            <div style={{ backgroundColor: '#f0fdf4', padding: 14, borderRadius: 12, border: '1px solid #edf7ef' }}>
              <div style={{ fontSize: 11, color: '#2f855a', fontWeight: 600 }}>Total Paid</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#101828', marginTop: 4 }}>{currentReportData.metrics.totalPaid}</div>
            </div>
            <div style={{ backgroundColor: '#fff9e8', padding: 14, borderRadius: 12, border: '1px solid #f7e9bf' }}>
              <div style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>Total Due</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#101828', marginTop: 4 }}>{currentReportData.metrics.totalDue}</div>
            </div>
            <div style={{ backgroundColor: '#f0f9ff', padding: 14, borderRadius: 12, border: '1px solid #eef7fb' }}>
              <div style={{ fontSize: 11, color: '#287a9f', fontWeight: 600 }}>Total Suppliers</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#101828', marginTop: 4 }}>{currentReportData.metrics.totalSuppliers}</div>
            </div>
          </div>

          <div style={{ border: '1px solid #e7ded3', borderRadius: 12, padding: 20 }}>
            <h4 style={{ fontSize: 13, fontWeight: 600, color: '#594c43', margin: '0 0 16px' }}>Purchase Trend</h4>
            <div style={{ display: 'flex', height: 200, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', paddingRight: 12, fontSize: 11, color: '#9a8c81', borderRight: '1px solid #e7ded3' }}>
                <span>50,000</span>
                <span>35,000</span>
                <span>20,000</span>
                <span>0</span>
              </div>
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-around', alignItems: 'flex-end', height: '100%', paddingLeft: 12 }}>
                {currentReportData.chartBars.map(bar => {
                  const heightPercent = Math.min(100, Math.max(10, (bar.val / maxVal) * 100));
                  return (
                    <div key={bar.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: 10, fontWeight: 600, color: '#b45309' }}>{bar.val.toLocaleString()}</span>
                      <div style={{ height: `${heightPercent}%`, width: 28, backgroundColor: '#b45309', borderRadius: '4px 4px 0 0' }} />
                      <span style={{ fontSize: 11, color: '#6f6258', marginTop: 4 }}>{bar.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModalOverlay({ children, zIndex = 90 }) {
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex }}>
      {children}
    </div>
  );
}

function ModalHeader({ title, onClose }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid #e7ded3', paddingBottom: 12 }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, color: '#101828', margin: 0 }}>{title}</h3>
      <button onClick={onClose} style={{ border: 0, background: 'none', cursor: 'pointer', color: '#6f6258' }}>
        <X size={18} />
      </button>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#594c43', marginBottom: 6 }}>{label}</label>
      {children}
      {error && <span style={{ color: '#ef4444', fontSize: 11, marginTop: 2, display: 'block' }}>{error}</span>}
    </div>
  );
}

function WindowsModal({ onSave, onDontSave, onCancel }) {
  return (
    <div style={{ backgroundColor: '#f0f0f0', borderRadius: 6, width: 420, boxShadow: '0 10px 25px rgba(0,0,0,0.3)', overflow: 'hidden', border: '1px solid #707070', fontFamily: 'Segoe UI, Tahoma, sans-serif' }}>
      <div style={{ backgroundColor: '#4a4a4a', color: '#fff', padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Settings size={14} />
          <HelpCircle size={14} />
        </div>
        <button onClick={onCancel} style={{ backgroundColor: '#e81123', color: '#fff', border: 0, width: 22, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', borderRadius: 2 }}>
          <X size={12} />
        </button>
      </div>
      <div style={{ padding: '30px 20px 25px', textAlign: 'center', backgroundColor: '#f9f9f9' }}>
        <p style={{ margin: 0, fontSize: 14, color: '#111', fontWeight: 500 }}>Do you want to save your changes?</p>
      </div>
      <div style={{ backgroundColor: '#f0f0f0', padding: '12px 16px', display: 'flex', justifyContent: 'center', gap: 12, borderTop: '1px solid #e5e5e5' }}>
        <button onClick={onSave} style={{ backgroundColor: '#3177c9', color: '#fff', border: '1px solid #235c9e', padding: '6px 24px', borderRadius: 3, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>Save</button>
        <button onClick={onDontSave} style={{ backgroundColor: '#e1e1e1', color: '#000', border: '1px solid #adadad', padding: '6px 24px', borderRadius: 3, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>Don't Save</button>
        <button onClick={onCancel} style={{ backgroundColor: '#e1e1e1', color: '#000', border: '1px solid #adadad', padding: '6px 24px', borderRadius: 3, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
      </div>
    </div>
  );
}

function DeleteConfirm({ onCancel, onConfirm }) {
  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 12, width: 380, padding: 24, textAlign: 'center', boxShadow: '0 20px 25px 5px rgba(0,0,0,.1)' }}>
      <div style={{ width: 48, height: 48, borderRadius: '50%', backgroundColor: '#fff1f1', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
        <Trash2 size={24} />
      </div>
      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#101828', margin: '0 0 8px' }}>Are you sure?</h3>
      <p style={{ fontSize: 13, color: '#6f6258', margin: '0 0 20px' }}>Do you really want to delete this record? This action cannot be undone.</p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
        <button onClick={onCancel} style={secondaryBtn}>Cancel</button>
        <button onClick={onConfirm} style={{ ...primaryBtn, backgroundColor: '#ef4444' }}>Delete</button>
      </div>
    </div>
  );
}