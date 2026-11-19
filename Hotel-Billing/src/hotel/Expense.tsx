import React, { useMemo, useState, useEffect } from "react";
import { Pagination } from "../common/Pagination";
import { useToast } from "../context/ToastContext";
import { exportGenericTablePdf, downloadCsvFile } from "../utils/exportDownloadService";
import "./Expense.css";

type Expense = {
  id: number;
  date: string;
  expense: string;
  category: string;
  department: string;
  vendor: string;
  amount: number;
  paymentMethod: string;
};

const initialExpenses: Expense[] = [
  {
    id: 1,
    date: "02 Sep 2026",
    expense: "Electricity Bill",
    category: "Utilities",
    department: "Administration",
    vendor: "MSEDCL",
    amount: 24500,
    paymentMethod: "Bank Transfer",
  },
  {
    id: 2,
    date: "02 Sep 2026",
    expense: "Vegetables Purchase",
    category: "Food & Beverage",
    department: "Kitchen",
    vendor: "ABC Foods",
    amount: 8500,
    paymentMethod: "UPI",
  },
  {
    id: 3,
    date: "01 Sep 2026",
    expense: "AC Repair",
    category: "Maintenance",
    department: "Maintenance",
    vendor: "CoolTech Services",
    amount: 35000,
    paymentMethod: "Cash",
  },
  {
    id: 4,
    date: "01 Sep 2026",
    expense: "Cleaning Supplies",
    category: "Housekeeping",
    department: "Housekeeping",
    vendor: "XYZ Traders",
    amount: 6800,
    paymentMethod: "Card",
  },
  {
    id: 5,
    date: "31 Aug 2026",
    expense: "Internet Bill",
    category: "Utilities",
    department: "Administration",
    vendor: "Jio Fiber",
    amount: 5000,
    paymentMethod: "Bank Transfer",
  },
];

const categoryData = [
  { name: "Food & Beverage", value: 85000 },
  { name: "Housekeeping", value: 42000 },
  { name: "Maintenance", value: 31500 },
  { name: "Utilities", value: 24000 },
  { name: "Administration", value: 18500 },
  { name: "Others", value: 47500 },
];

const departmentData = [
  { name: "Food & Beverage", value: 85000 },
  { name: "Housekeeping", value: 42000 },
  { name: "Maintenance", value: 31500 },
  { name: "Utilities", value: 24000 },
  { name: "Administration", value: 18500 },
];

const vendorData = [
  { name: "ABC Foods", amount: 125000 },
  { name: "MSEDCL", amount: 72000 },
  { name: "CoolTech Services", amount: 35000 },
  { name: "XYZ Traders", amount: 18500 },
  { name: "Jio Fiber", amount: 15000 },
];

const monthlyGraphData: Record<string, number[]> = {
  "This Month": [
    10000, 17000, 18000, 16000, 26000, 30000, 19000, 24000,
    29000, 20000, 22000, 30000, 45000, 33000, 25000, 34000, 41000,
  ],
  "Last Month": [
    9000, 13000, 16000, 15000, 19000, 22000, 18000, 21000,
    25000, 23000, 27000, 30000, 28000, 32000, 36000,
  ],
  "Last 6 Months": [
    18000, 22000, 19000, 28000, 24000, 31000, 27000,
    35000, 30000, 42000, 38000, 46000,
  ],
};

const formatCurrency = (amount: number) => {
  return `₹${amount.toLocaleString("en-IN")}`;
};

const Expense: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);

  const [showRecordModal, setShowRecordModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [paymentFilter, setPaymentFilter] = useState("All Payments");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, departmentFilter, paymentFilter, expenses.length]);

  const [graphPeriod, setGraphPeriod] = useState("This Month");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeDepartment, setActiveDepartment] = useState<string | null>(null);

  const [newExpense, setNewExpense] = useState({
    expense: "",
    date: "02 Sep 2026",
    category: "Utilities",
    department: "Administration",
    vendor: "",
    amount: "",
    paymentMethod: "UPI",
    notes: "",
  });

  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      const matchesSearch =
        item.expense.toLowerCase().includes(search.toLowerCase()) ||
        item.vendor.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All Categories" ||
        item.category === categoryFilter;

      const matchesDepartment =
        departmentFilter === "All Departments" ||
        item.department === departmentFilter;

      const matchesPayment =
        paymentFilter === "All Payments" ||
        item.paymentMethod === paymentFilter;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesDepartment &&
        matchesPayment
      );
    });
  }, [expenses, search, categoryFilter, departmentFilter, paymentFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedExpenses = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredExpenses.slice(start, start + pageSize);
  }, [filteredExpenses, safePage, pageSize]);

  const totalExpenses = 1875200;
  const thisMonth = 248500;
  const todayExpense = 8450;

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !newExpense.expense ||
      !newExpense.vendor ||
      !newExpense.amount
    ) {
      alert("Please fill Expense, Vendor and Amount.");
      return;
    }

    const expense: Expense = {
      id: Date.now(),
      date: newExpense.date,
      expense: newExpense.expense,
      category: newExpense.category,
      department: newExpense.department,
      vendor: newExpense.vendor,
      amount: Number(newExpense.amount),
      paymentMethod: newExpense.paymentMethod,
    };

    setExpenses((prev) => [expense, ...prev]);

    setNewExpense({
      expense: "",
      date: "02 Sep 2026",
      category: "Utilities",
      department: "Administration",
      vendor: "",
      amount: "",
      paymentMethod: "UPI",
      notes: "",
    });

    setShowRecordModal(false);
  };

  const handleDelete = (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (confirmed) {
      setExpenses((prev) => prev.filter((expense) => expense.id !== id));
    }
  };

  const { showToast } = useToast();

  const downloadPDF = () => {
    try {
      const headers = ['#', 'Date', 'Expense Title', 'Category', 'Department', 'Vendor', 'Amount (INR)', 'Payment Mode'];
      const rows = filteredExpenses.map((exp, idx) => [
        idx + 1,
        exp.date,
        exp.expense,
        exp.category,
        exp.department,
        exp.vendor,
        `Rs. ${Number(exp.amount).toLocaleString('en-IN')}`,
        exp.paymentMethod,
      ]);
      const filename = `Hotel_Expenses_Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      exportGenericTablePdf({
        title: 'HOTEL EXPENSES AUDIT REPORT',
        subtitle: `Total Expenses: ${filteredExpenses.length} Records | Generated: ${new Date().toLocaleDateString('en-IN')}`,
        headers,
        rows,
        filename,
      });
      showToast('success', `📥 Hotel Expenses Report PDF downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export Expense PDF:', err);
      showToast('error', 'Failed to download Expense PDF: ' + (err?.message || 'Error'));
    }
  };

  const downloadCSV = () => {
    try {
      const headers = ['#', 'Date', 'Expense Title', 'Category', 'Department', 'Vendor', 'Amount', 'Payment Mode'];
      const rows = [
        headers,
        ...filteredExpenses.map((exp, idx) => [
          String(idx + 1),
          exp.date,
          exp.expense,
          exp.category,
          exp.department,
          exp.vendor,
          String(exp.amount),
          exp.paymentMethod,
        ])
      ];
      const filename = `Hotel_Expenses_Report_${new Date().toISOString().split('T')[0]}_${Date.now()}.csv`;
      downloadCsvFile(filename, rows);
      showToast('success', `📥 Hotel Expenses Report CSV downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export Expense CSV:', err);
      showToast('error', 'Failed to download Expense CSV: ' + (err?.message || 'Error'));
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("All Categories");
    setDepartmentFilter("All Departments");
    setPaymentFilter("All Payments");
  };

  return (
    <div className="expense-page">

      {/* ================= HEADER ================= */}

      <div className="expense-header">
        <div>
          <h1>Expense Management</h1>
          <p>
            Record your expenses, track them and generate reports.
          </p>
        </div>

        <div className="expense-header-actions">
          <button
            className="secondary-btn"
            onClick={downloadCSV}
            title="Download CSV / Excel Report"
          >
            <span>⭳</span>
            Download Excel
          </button>

          <button
            className="secondary-btn"
            onClick={downloadPDF}
            title="Download PDF Report"
          >
            <span>⇩</span>
            Download PDF
          </button>

          <button
            className="primary-btn"
            onClick={() => setShowRecordModal(true)}
          >
            <span>＋</span>
            Record Expense
          </button>
        </div>
      </div>

      {/* ================= SUMMARY CARDS ================= */}

      <div className="summary-grid">

        <div className="summary-card">
          <div className="summary-top">
            <div className="summary-icon blue">▣</div>
            <span>Today's Expense</span>
          </div>

          <div className="summary-value">
            {formatCurrency(todayExpense)}
          </div>

          <div className="summary-bottom">
            <span>5 Expenses Today</span>

            <div className="mini-chart blue-chart">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <div className="summary-icon green">▣</div>
            <span>This Month</span>
          </div>

          <div className="summary-value">
            {formatCurrency(thisMonth)}
          </div>

          <div className="summary-bottom">
            <span className="positive">↑ 12.8% from last month</span>

            <div className="mini-chart green-chart">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <div className="summary-icon purple">▣</div>
            <span>Total Expenses</span>
          </div>

          <div className="summary-value">
            {formatCurrency(totalExpenses)}
          </div>

          <div className="summary-bottom">
            <span>All Time Expenses</span>

            <div className="mini-chart purple-chart">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-top">
            <div className="summary-icon orange">◆</div>
            <span>Categories</span>
          </div>

          <div className="summary-value">15</div>

          <div className="summary-description">
            Expense Categories
          </div>
        </div>

      </div>

      {/* ================= ANALYTICS ================= */}

      <div className="analytics-grid">

        {/* TREND */}

        <div className="panel trend-panel">

          <div className="panel-header">
            <div>
              <h2>Expense Trend (This Month)</h2>
              <div className="legend">
                <span className="legend-dot purple-dot" />
                Amount (₹)
              </div>
            </div>

            <select
              value={graphPeriod}
              onChange={(e) => setGraphPeriod(e.target.value)}
              className="period-select"
            >
              <option>This Month</option>
              <option>Last Month</option>
              <option>Last 6 Months</option>
            </select>
          </div>

          <div className="trend-chart">

            <div className="y-labels">
              <span>50K</span>
              <span>40K</span>
              <span>30K</span>
              <span>20K</span>
              <span>10K</span>
              <span>0</span>
            </div>

            <svg
              viewBox="0 0 700 260"
              className="line-svg"
            >

              {[40, 80, 120, 160, 200].map((y) => (
                <line
                  key={y}
                  x1="20"
                  y1={y}
                  x2="680"
                  y2={y}
                  className="grid-line"
                />
              ))}

              <polyline
                points={monthlyGraphData[graphPeriod]
                  .map((value, index) => {
                    const x =
                      20 +
                      (index *
                        660) /
                        (monthlyGraphData[graphPeriod].length - 1);

                    const y = 210 - (value / 50000) * 170;

                    return `${x},${y}`;
                  })
                  .join(" ")}
                className="trend-line"
              />

              {monthlyGraphData[graphPeriod].map(
                (value, index) => {
                  const x =
                    20 +
                    (index *
                      660) /
                      (monthlyGraphData[graphPeriod].length - 1);

                  const y = 210 - (value / 50000) * 170;

                  return (
                    <g key={index}>
                      <circle
                        cx={x}
                        cy={y}
                        r="5"
                        className="graph-point"
                        onClick={() =>
                          alert(
                            `${formatCurrency(value)} on data point ${
                              index + 1
                            }`
                          )
                        }
                      />

                      <title>
                        {formatCurrency(value)}
                      </title>
                    </g>
                  );
                }
              )}

            </svg>

            <div className="x-labels">
              <span>1 Sep</span>
              <span>5 Sep</span>
              <span>10 Sep</span>
              <span>15 Sep</span>
              <span>20 Sep</span>
              <span>25 Sep</span>
              <span>30 Sep</span>
            </div>

          </div>

        </div>

        {/* CATEGORY */}

        <div className="panel category-panel">

          <div className="panel-header">
            <h2>Expense by Category (This Month)</h2>
          </div>

          <div className="category-content">

            <div
              className="donut-chart"
              onClick={() =>
                setActiveCategory(null)
              }
            >
              <div className="donut-center">
                <small>Total</small>
                <strong>₹2,48,500</strong>
              </div>
            </div>

            <div className="category-list">

              {categoryData.map((item, index) => (
                <button
                  key={item.name}
                  className={`category-row ${
                    activeCategory === item.name
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    setActiveCategory(
                      activeCategory === item.name
                        ? null
                        : item.name
                    )
                  }
                >
                  <span
                    className={`category-dot dot-${index}`}
                  />

                  <span className="category-name">
                    {item.name}
                  </span>

                  <span className="category-amount">
                    {formatCurrency(item.value)}
                  </span>

                  <span className="category-percent">
                    {Math.round(
                      (item.value / 248500) * 100
                    )}
                    %
                  </span>
                </button>
              ))}

            </div>
          </div>

          {activeCategory && (
            <div className="selection-message">
              Showing: <strong>{activeCategory}</strong>
            </div>
          )}

        </div>

        {/* DEPARTMENT */}

        <div className="panel department-panel">

          <div className="panel-header">
            <h2>Expense by Department (This Month)</h2>
          </div>

          <div className="department-list">

            {departmentData.map((item) => {
              const percentage =
                (item.value / 85000) * 100;

              return (
                <button
                  key={item.name}
                  className={`department-row ${
                    activeDepartment === item.name
                      ? "selected"
                      : ""
                  }`}
                  onClick={() =>
                    setActiveDepartment(
                      activeDepartment === item.name
                        ? null
                        : item.name
                    )
                  }
                >
                  <div className="department-name">
                    {item.name}
                  </div>

                  <div className="department-progress">
                    <span
                      style={{
                        width: `${Math.max(
                          percentage,
                          12
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="department-value">
                    {formatCurrency(item.value)}
                  </div>
                </button>
              );
            })}

          </div>

          <button
            className="text-link"
            onClick={() =>
              alert("Full department report opened.")
            }
          >
            View full report →
          </button>

        </div>

      </div>

      {/* ================= FILTERS ================= */}

      <div className="filters-panel">

        <div className="search-box">
          <span>⌕</span>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expenses, vendors..."
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value)
          }
        >
          <option>All Categories</option>
          <option>Food & Beverage</option>
          <option>Housekeeping</option>
          <option>Maintenance</option>
          <option>Utilities</option>
          <option>Administration</option>
        </select>

        <select
          value={departmentFilter}
          onChange={(e) =>
            setDepartmentFilter(e.target.value)
          }
        >
          <option>All Departments</option>
          <option>Food & Beverage</option>
          <option>Kitchen</option>
          <option>Housekeeping</option>
          <option>Maintenance</option>
          <option>Administration</option>
        </select>

        <select
          value={paymentFilter}
          onChange={(e) =>
            setPaymentFilter(e.target.value)
          }
        >
          <option>All Payments</option>
          <option>Cash</option>
          <option>UPI</option>
          <option>Card</option>
          <option>Bank Transfer</option>
        </select>

        <button
          className="clear-filter"
          onClick={resetFilters}
        >
          Clear
        </button>

      </div>

      {/* ================= TABLE + VENDORS ================= */}

      <div className="bottom-grid">

        {/* RECENT EXPENSES */}

        <div className="panel recent-panel">

          <div className="panel-header">
            <h2>Recent Expenses</h2>

            <button
              className="text-link"
              onClick={() =>
                alert(
                  `${filteredExpenses.length} expenses found.`
                )
              }
            >
              View all expenses →
            </button>
          </div>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>DATE</th>
                  <th>EXPENSE</th>
                  <th>CATEGORY</th>
                  <th>DEPARTMENT</th>
                  <th>VENDOR</th>
                  <th>AMOUNT</th>
                  <th>PAYMENT METHOD</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>

                {paginatedExpenses.map((item) => (
                  <tr key={item.id}>

                    <td>{item.date}</td>

                    <td className="expense-name">
                      {item.expense}
                    </td>

                    <td>{item.category}</td>

                    <td>{item.department}</td>

                    <td>{item.vendor}</td>

                    <td className="amount-cell">
                      {formatCurrency(item.amount)}
                    </td>

                    <td>{item.paymentMethod}</td>

                    <td>
                      <div className="action-buttons">

                        <button
                          title="View"
                          onClick={() =>
                            setSelectedExpense(item)
                          }
                        >
                          ⋮
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

            {filteredExpenses.length === 0 && (
              <div className="empty-state">
                <div>⌕</div>
                <h3>No expenses found</h3>
                <p>
                  Try changing your search or filters.
                </p>
              </div>
            )}

          </div>

          <div className="table-footer">
            Showing {filteredExpenses.length} of{" "}
            {expenses.length} expenses
          </div>

        </div>

        {/* TOP VENDORS */}

        <div className="panel vendors-panel">

          <div className="panel-header">
            <h2>Top Vendors (This Month)</h2>
          </div>

          <div className="vendor-list">

            {vendorData.map((vendor, index) => (
              <button
                className="vendor-row"
                key={vendor.name}
                onClick={() =>
                  alert(
                    `${vendor.name}\nTotal: ${formatCurrency(
                      vendor.amount
                    )}`
                  )
                }
              >

                <div className={`vendor-icon vendor-${index}`}>
                  {index === 0
                    ? "▣"
                    : index === 1
                    ? "◆"
                    : index === 2
                    ? "⚒"
                    : index === 3
                    ? "▣"
                    : "⌁"}
                </div>

                <span>{vendor.name}</span>

                <strong>
                  {formatCurrency(vendor.amount)}
                </strong>

              </button>
            ))}

          </div>

          <button
            className="text-link"
            onClick={() =>
              alert("All vendors opened.")
            }
          >
            View all vendors →
          </button>

        </div>

      </div>

      {/* ================= RECORD EXPENSE MODAL ================= */}

      {showRecordModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowRecordModal(false)}
        >

          <div
            className="expense-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-header">

              <div>
                <h2>Record Expense</h2>
                <p>
                  Add a new hotel expense to your records.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={() =>
                  setShowRecordModal(false)
                }
              >
                ×
              </button>

            </div>

            <form onSubmit={handleAddExpense}>

              <div className="form-grid">

                <div className="form-group full">
                  <label>Expense Name *</label>

                  <input
                    value={newExpense.expense}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        expense: e.target.value,
                      })
                    }
                    placeholder="e.g. Electricity Bill"
                  />
                </div>

                <div className="form-group">
                  <label>Date</label>

                  <input
                    value={newExpense.date}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        date: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Amount *</label>

                  <input
                    type="number"
                    value={newExpense.amount}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        amount: e.target.value,
                      })
                    }
                    placeholder="₹ 0"
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>

                  <select
                    value={newExpense.category}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        category: e.target.value,
                      })
                    }
                  >
                    <option>Food & Beverage</option>
                    <option>Housekeeping</option>
                    <option>Maintenance</option>
                    <option>Utilities</option>
                    <option>Administration</option>
                    <option>Marketing</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Department</label>

                  <select
                    value={newExpense.department}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        department: e.target.value,
                      })
                    }
                  >
                    <option>Food & Beverage</option>
                    <option>Kitchen</option>
                    <option>Housekeeping</option>
                    <option>Maintenance</option>
                    <option>Administration</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Vendor *</label>

                  <input
                    value={newExpense.vendor}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        vendor: e.target.value,
                      })
                    }
                    placeholder="Vendor name"
                  />
                </div>

                <div className="form-group">
                  <label>Payment Method</label>

                  <select
                    value={newExpense.paymentMethod}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        paymentMethod: e.target.value,
                      })
                    }
                  >
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Card</option>
                    <option>Bank Transfer</option>
                  </select>
                </div>

                <div className="form-group full">
                  <label>Notes</label>

                  <textarea
                    value={newExpense.notes}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Add additional information..."
                    rows={3}
                  />
                </div>

              </div>

              <div className="modal-footer">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() =>
                    setShowRecordModal(false)
                  }
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                >
                  Save Expense
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* ================= EXPENSE DETAILS MODAL ================= */}

      {selectedExpense && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedExpense(null)}
        >

          <div
            className="details-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-header">

              <div>
                <span className="details-label">
                  EXPENSE DETAILS
                </span>

                <h2>{selectedExpense.expense}</h2>
              </div>

              <button
                className="modal-close"
                onClick={() =>
                  setSelectedExpense(null)
                }
              >
                ×
              </button>

            </div>

            <div className="details-amount">
              {formatCurrency(selectedExpense.amount)}
            </div>

            <div className="details-grid">

              <div>
                <span>Date</span>
                <strong>{selectedExpense.date}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>
                  {selectedExpense.category}
                </strong>
              </div>

              <div>
                <span>Department</span>
                <strong>
                  {selectedExpense.department}
                </strong>
              </div>

              <div>
                <span>Vendor</span>
                <strong>
                  {selectedExpense.vendor}
                </strong>
              </div>

              <div>
                <span>Payment Method</span>
                <strong>
                  {selectedExpense.paymentMethod}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong className="paid-status">
                  PAID
                </strong>
              </div>

            </div>

            <div className="details-actions">

              <button
                className="danger-btn"
                onClick={() => {
                  handleDelete(selectedExpense.id);
                  setSelectedExpense(null);
                }}
              >
                Delete Expense
              </button>

              <button
                className="secondary-btn"
                onClick={() =>
                  setSelectedExpense(null)
                }
              >
                Close
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
};

export default Expense;