import React, {
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";

/* =========================================================
   TABLE MANAGEMENT MODULE
   =========================================================
   Single-file implementation.

   IMPORTANT:
   PART 1 + PART 2 = ONE Tables.tsx FILE

   Do not add another import between the two parts.
   Do not remove the continuation marker.
   ========================================================= */


/* =========================================================
   TYPES
   ========================================================= */

type Status =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "BILLING"
  | "CLEANING"
  | "OUT_OF_SERVICE";

type OrderStatus =
  | "OPEN"
  | "BILL_REQUESTED"
  | "PAID"
  | "CANCELLED";

type ReservationStatus =
  | "CONFIRMED"
  | "SEATED"
  | "CANCELLED"
  | "NO_SHOW";

type PaymentMethod =
  | "CASH"
  | "CARD"
  | "UPI";

type ModalType =
  | "details"
  | "add"
  | "edit"
  | "reserve"
  | "start-order"
  | "order"
  | "add-item"
  | "add-menu-item"
  | "transfer"
  | "merge"
  | "split-bill"
  | "payment"
  | "payment-success"
  | "reservation"
  | "confirm"
  | null;

type ConfirmAction =
  | "delete"
  | "out-of-service"
  | "activate"
  | "cancel-reservation"
  | "clear-table"
  | "complete-bill"
  | "cancel-order"
  | "send-to-kitchen"
  | "request-bill"
  | null;


/* =========================================================
   DATA MODELS
   ========================================================= */

type Table = {
  id: number;
  name: string;
  capacity: number;
  area: string;
  status: Status;

  guest?: string;
  guestCount?: number;

  time?: string;
  bill?: number;

  orderId?: number;

  seatedAt?: string;

  reservationId?: number;

  note?: string;
};


type OrderItem = {
  id: number;
  name: string;
  qty: number;
  price: number;
  customization?: string;
};


type Order = {
  id: number;

  tableId: number;

  guestName: string;

  guestCount: number;

  items: OrderItem[];

  status: OrderStatus;

  discount: number;

  taxRate: number;

  createdAt: string;

  updatedAt: string;

  sentToKitchen?: boolean;
};


type Reservation = {
  id: number;

  tableId: number;

  guestName: string;

  guestCount: number;

  date: string;

  time: string;

  phone: string;

  notes: string;

  status: ReservationStatus;

  createdAt: string;
};


type MenuItem = {
  id: number;

  name: string;

  category: string;

  price: number;

  description?: string;
};


/* =========================================================
   CONSTANTS
   ========================================================= */

const statusName: Record<Status, string> = {
  AVAILABLE: "Available",
  OCCUPIED: "Occupied",
  RESERVED: "Reserved",
  BILLING: "Billing",
  CLEANING: "Cleaning",
  OUT_OF_SERVICE: "Out of Service",
};


const statusDescription: Record<Status, string> = {
  AVAILABLE: "Ready for new guests",
  OCCUPIED: "Guests are currently dining",
  RESERVED: "Reserved for an upcoming guest",
  BILLING: "Bill requested / payment pending",
  CLEANING: "Table is being prepared",
  OUT_OF_SERVICE: "Unavailable for service",
};


const areas = [
  "All Areas",
  "Main Dining",
  "Terrace",
  "Private Dining",
];


const tableAreas = [
  "Main Dining",
  "Terrace",
  "Private Dining",
];


const paymentMethods: PaymentMethod[] = [
  "CASH",
  "CARD",
  "UPI",
];


/* =========================================================
   MENU
   ========================================================= */

const initialMenuItems: MenuItem[] = [
  {
    id: 1,
    name: "Paneer Tikka",
    category: "Starters",
    price: 280,
    description: "Char-grilled cottage cheese with spices",
  },
  {
    id: 2,
    name: "Chicken Tikka",
    category: "Starters",
    price: 340,
    description: "Classic tandoori chicken tikka",
  },
  {
    id: 3,
    name: "Veg Spring Rolls",
    category: "Starters",
    price: 220,
    description: "Crispy rolls with mixed vegetables",
  },
  {
    id: 4,
    name: "Butter Chicken",
    category: "Main Course",
    price: 420,
    description: "Creamy tomato-based chicken curry",
  },
  {
    id: 5,
    name: "Paneer Butter Masala",
    category: "Main Course",
    price: 360,
    description: "Paneer in rich tomato gravy",
  },
  {
    id: 6,
    name: "Dal Tadka",
    category: "Main Course",
    price: 240,
    description: "Yellow lentils finished with tempering",
  },
  {
    id: 7,
    name: "Veg Biryani",
    category: "Rice",
    price: 320,
    description: "Fragrant basmati rice and vegetables",
  },
  {
    id: 8,
    name: "Chicken Biryani",
    category: "Rice",
    price: 390,
    description: "Aromatic basmati chicken biryani",
  },
  {
    id: 9,
    name: "Steamed Rice",
    category: "Rice",
    price: 160,
    description: "Long grain steamed basmati rice",
  },
  {
    id: 10,
    name: "Butter Naan",
    category: "Breads",
    price: 70,
    description: "Soft tandoori naan with butter",
  },
  {
    id: 11,
    name: "Garlic Naan",
    category: "Breads",
    price: 90,
    description: "Garlic finished tandoori naan",
  },
  {
    id: 12,
    name: "Tandoori Roti",
    category: "Breads",
    price: 45,
    description: "Traditional clay oven roti",
  },
  {
    id: 13,
    name: "Masala Papad",
    category: "Sides",
    price: 90,
    description: "Papad topped with onion and tomato",
  },
  {
    id: 14,
    name: "French Fries",
    category: "Sides",
    price: 180,
    description: "Crispy salted fries",
  },
  {
    id: 15,
    name: "Gulab Jamun",
    category: "Desserts",
    price: 140,
    description: "Warm syrup-soaked dumplings",
  },
  {
    id: 16,
    name: "Brownie",
    category: "Desserts",
    price: 190,
    description: "Warm chocolate brownie",
  },
  {
    id: 17,
    name: "Fresh Lime Soda",
    category: "Beverages",
    price: 110,
    description: "Fresh lime with soda",
  },
  {
    id: 18,
    name: "Cold Coffee",
    category: "Beverages",
    price: 180,
    description: "Chilled creamy coffee",
  },
];


/* =========================================================
   INITIAL TABLE DATA
   ========================================================= */

const initialTables: Table[] = [
  {
    id: 1,
    name: "Table 01",
    capacity: 2,
    area: "Main Dining",
    status: "AVAILABLE",
  },
  {
    id: 2,
    name: "Table 02",
    capacity: 4,
    area: "Main Dining",
    status: "OCCUPIED",
    guest: "Rahul Sharma",
    guestCount: 3,
    bill: 2450,
    orderId: 1001,
    seatedAt: "19:05",
  },
  {
    id: 3,
    name: "Table 03",
    capacity: 4,
    area: "Main Dining",
    status: "AVAILABLE",
  },
  {
    id: 4,
    name: "Table 04",
    capacity: 6,
    area: "Main Dining",
    status: "RESERVED",
    guest: "Aarav Mehta",
    guestCount: 4,
    time: "19:30",
    reservationId: 501,
  },
  {
    id: 5,
    name: "Table 05",
    capacity: 2,
    area: "Main Dining",
    status: "BILLING",
    guest: "Priya Patil",
    guestCount: 2,
    bill: 3820,
    orderId: 1002,
    seatedAt: "18:40",
  },
  {
    id: 6,
    name: "Table 06",
    capacity: 4,
    area: "Main Dining",
    status: "AVAILABLE",
  },
  {
    id: 7,
    name: "Table 07",
    capacity: 6,
    area: "Terrace",
    status: "OCCUPIED",
    guest: "Aditya Joshi",
    guestCount: 5,
    bill: 5240,
    orderId: 1003,
    seatedAt: "18:55",
  },
  {
    id: 8,
    name: "Table 08",
    capacity: 4,
    area: "Terrace",
    status: "CLEANING",
  },
  {
    id: 9,
    name: "Table 09",
    capacity: 8,
    area: "Private Dining",
    status: "AVAILABLE",
  },
  {
    id: 10,
    name: "Table 10",
    capacity: 4,
    area: "Private Dining",
    status: "OUT_OF_SERVICE",
    note: "Maintenance required",
  },
  {
    id: 11,
    name: "Table 11",
    capacity: 2,
    area: "Main Dining",
    status: "AVAILABLE",
  },
  {
    id: 12,
    name: "Table 12",
    capacity: 6,
    area: "Terrace",
    status: "RESERVED",
    guest: "Neha Kulkarni",
    guestCount: 5,
    time: "20:00",
    reservationId: 502,
  },
];


/* =========================================================
   INITIAL ORDERS
   ========================================================= */

const initialOrders: Order[] = [
  {
    id: 1001,
    tableId: 2,
    guestName: "Rahul Sharma",
    guestCount: 3,
    status: "OPEN",
    discount: 0,
    taxRate: 5,
    createdAt: "2026-09-04T19:05:00",
    updatedAt: "2026-09-04T19:28:00",
    items: [
      {
        id: 1,
        name: "Paneer Tikka",
        qty: 1,
        price: 280,
      },
      {
        id: 2,
        name: "Butter Chicken",
        qty: 1,
        price: 420,
      },
      {
        id: 3,
        name: "Butter Naan",
        qty: 4,
        price: 70,
      },
      {
        id: 4,
        name: "Fresh Lime Soda",
        qty: 3,
        price: 110,
      },
      {
        id: 5,
        name: "Chicken Biryani",
        qty: 2,
        price: 390,
      },
    ],
  },
  {
    id: 1002,
    tableId: 5,
    guestName: "Priya Patil",
    guestCount: 2,
    status: "BILL_REQUESTED",
    discount: 0,
    taxRate: 5,
    createdAt: "2026-09-04T18:40:00",
    updatedAt: "2026-09-04T19:32:00",
    items: [
      {
        id: 6,
        name: "Paneer Butter Masala",
        qty: 2,
        price: 360,
      },
      {
        id: 7,
        name: "Garlic Naan",
        qty: 4,
        price: 90,
      },
      {
        id: 8,
        name: "Veg Biryani",
        qty: 2,
        price: 320,
      },
      {
        id: 9,
        name: "Cold Coffee",
        qty: 2,
        price: 180,
      },
    ],
  },
  {
    id: 1003,
    tableId: 7,
    guestName: "Aditya Joshi",
    guestCount: 5,
    status: "OPEN",
    discount: 100,
    taxRate: 5,
    createdAt: "2026-09-04T18:55:00",
    updatedAt: "2026-09-04T19:29:00",
    items: [
      {
        id: 10,
        name: "Chicken Tikka",
        qty: 2,
        price: 340,
      },
      {
        id: 11,
        name: "Butter Chicken",
        qty: 2,
        price: 420,
      },
      {
        id: 12,
        name: "Butter Naan",
        qty: 6,
        price: 70,
      },
      {
        id: 13,
        name: "Chicken Biryani",
        qty: 2,
        price: 390,
      },
      {
        id: 14,
        name: "Gulab Jamun",
        qty: 2,
        price: 140,
      },
    ],
  },
];


/* =========================================================
   INITIAL RESERVATIONS
   ========================================================= */

const initialReservations: Reservation[] = [
  {
    id: 501,
    tableId: 4,
    guestName: "Aarav Mehta",
    guestCount: 4,
    date: "2026-09-04",
    time: "19:30",
    phone: "",
    notes: "Window-side preference",
    status: "CONFIRMED",
    createdAt: "2026-09-04T15:10:00",
  },
  {
    id: 502,
    tableId: 12,
    guestName: "Neha Kulkarni",
    guestCount: 5,
    date: "2026-09-04",
    time: "20:00",
    phone: "",
    notes: "",
    status: "CONFIRMED",
    createdAt: "2026-09-04T15:30:00",
  },
];


/* =========================================================
   HELPERS
   ========================================================= */

const currency = (value: number) => {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
};


const pad = (value: number) => {
  return String(value).padStart(2, "0");
};


const getToday = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
};


const getCurrentTime = () => {
  const date = new Date();

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};


const getInitials = (name?: string) => {
  if (!name) {
    return "—";
  }

  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (
    parts[0][0] +
    parts[parts.length - 1][0]
  ).toUpperCase();
};


const formatDate = (value: string) => {
  if (!value) {
    return "—";
  }

  const date = new Date(`${value}T00:00:00`);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};


const formatDateTime = (value: string) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};


const statusClass = (status: Status) => {
  return status
    .toLowerCase()
    .replace(/_/g, "-");
};


const nextId = (
  values: Array<{ id: number }>
) => {
  if (!values.length) {
    return 1;
  }

  return (
    Math.max(...values.map((item) => item.id)) +
    1
  );
};


/* =========================================================
   MAIN COMPONENT
   ========================================================= */

const ModalPortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="tables-page tables-modal-portal-root"
      style={{
        minHeight: 0,
        width: "100%",
        padding: 0,
        color: "inherit",
        fontFamily: "inherit",
      }}
    >
      {children}
    </div>,
    document.body
  );
};

const Tables: React.FC = () => {


  /* =======================================================
     CORE DATA STATE
     ======================================================= */

  const [tables, setTables] =
    useState<Table[]>(initialTables);

  const [orders, setOrders] =
    useState<Order[]>(initialOrders);

  const [reservations, setReservations] =
    useState<Reservation[]>(initialReservations);

  const [menuItems, setMenuItems] =
    useState<MenuItem[]>(initialMenuItems);


  /* =======================================================
     FILTER STATE
     ======================================================= */

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<Status | "ALL">("ALL");

  const [areaFilter, setAreaFilter] =
    useState("All Areas");


  /* =======================================================
     SELECTION STATE
     ======================================================= */

  const [selected, setSelected] =
    useState<Table | null>(null);

  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);

  const [selectedReservation, setSelectedReservation] =
    useState<Reservation | null>(null);


  /* =======================================================
     MODAL STATE
     ======================================================= */

  const [modal, setModal] =
    useState<ModalType>(null);

  const [confirmAction, setConfirmAction] =
    useState<ConfirmAction>(null);


  /* =======================================================
     FORM STATE
     ======================================================= */

  const [guest, setGuest] =
    useState("");

  const [guestCount, setGuestCount] =
    useState("2");

  const [time, setTime] =
    useState("");

  const [capacity, setCapacity] =
    useState("4");

  const [area, setArea] =
    useState("Main Dining");

  const [note, setNote] =
    useState("");


  /* =======================================================
     RESERVATION FORM
     ======================================================= */

  const [reservationDate, setReservationDate] =
    useState(getToday());

  const [reservationTime, setReservationTime] =
    useState("19:30");

  const [reservationPhone, setReservationPhone] =
    useState("");

  const [reservationNotes, setReservationNotes] =
    useState("");


  /* =======================================================
     ORDER FORM
     ======================================================= */

  const [menuSearch, setMenuSearch] =
    useState("");

  const [menuCategory, setMenuCategory] =
    useState("All");

  const [customization, setCustomization] =
    useState("");

  const [newMenuItemName, setNewMenuItemName] =
    useState("");

  const [newMenuItemPrice, setNewMenuItemPrice] =
    useState("");

  const [discountInput, setDiscountInput] =
    useState("0");

  // Temporary items selected inside Add Items.
  // These are committed only when the user clicks Confirm Items.
  const [draftItems, setDraftItems] =
    useState<OrderItem[]>([]);


  /* =======================================================
     TRANSFER / MERGE
     ======================================================= */

  const [transferTargetId, setTransferTargetId] =
    useState("");

  const [mergeTableIds, setMergeTableIds] =
    useState<number[]>([]);


  /* =======================================================
     SPLIT BILL
     ======================================================= */

  const [splitCount, setSplitCount] =
    useState("2");


  /* =======================================================
     PAYMENT
     ======================================================= */

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("UPI");

  const [paymentAmount, setPaymentAmount] =
    useState("");


  /* =======================================================
     LIVE CLOCK
     ======================================================= */

  const [currentTime, setCurrentTime] =
    useState(getCurrentTime());


  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);


  /* =======================================================
     ESCAPE KEY
     ======================================================= */

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  });


  /* =======================================================
     BASIC LOOKUPS
     ======================================================= */

  const getTable = (
    tableId: number
  ) => {
    return tables.find(
      (table) => table.id === tableId
    );
  };


  const getOrderForTable = (
    tableId: number
  ) => {
    return orders.find(
      (order) =>
        order.tableId === tableId &&
        order.status !== "PAID" &&
        order.status !== "CANCELLED"
    );
  };


  const getReservationForTable = (
    tableId: number
  ) => {
    return reservations.find(
      (reservation) =>
        reservation.tableId === tableId &&
        reservation.status === "CONFIRMED"
    );
  };


  /* =======================================================
     ORDER TOTALS
     ======================================================= */

  const calculateOrderTotals = (
    order: Order
  ) => {
    const subtotal = order.items.reduce(
      (sum, item) =>
        sum + item.price * item.qty,
      0
    );

    const discount = Math.max(
      0,
      Math.min(order.discount, subtotal)
    );

    const taxableAmount =
      subtotal - discount;

    const tax =
      taxableAmount *
      (order.taxRate / 100);

    const total =
      taxableAmount + tax;

    return {
      subtotal,
      discount,
      tax,
      total,
    };
  };


  /* =======================================================
     STATUS COUNTS
     ======================================================= */

  const count = (
    status: Status
  ) => {
    return tables.filter(
      (table) =>
        table.status === status
    ).length;
  };


  const totalGuests = useMemo(() => {
    return tables.reduce(
      (total, table) =>
        total + (table.guestCount || 0),
      0
    );
  }, [tables]);


  const activeOrders = useMemo(() => {
    return orders.filter(
      (order) =>
        order.status === "OPEN" ||
        order.status === "BILL_REQUESTED"
    ).length;
  }, [orders]);


  /* =======================================================
     FILTERED TABLES
     ======================================================= */

  const filteredTables = useMemo(() => {
    const query =
      search
        .toLowerCase()
        .trim();

    return tables.filter((table) => {
      const statusMatch =
        statusFilter === "ALL" ||
        table.status === statusFilter;

      const areaMatch =
        areaFilter === "All Areas" ||
        table.area === areaFilter;

      const searchMatch =
        !query ||
        table.name
          .toLowerCase()
          .includes(query) ||
        table.area
          .toLowerCase()
          .includes(query) ||
        table.status
          .toLowerCase()
          .includes(query) ||
        table.guest
          ?.toLowerCase()
          .includes(query);

      return (
        statusMatch &&
        areaMatch &&
        searchMatch
      );
    });
  }, [
    tables,
    search,
    statusFilter,
    areaFilter,
  ]);


  /* =======================================================
     MENU FILTERING
     ======================================================= */

  const menuCategories = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(
          menuItems.map(
            (item) => item.category
          )
        )
      ),
    ];
  }, [menuItems]);


  const filteredMenuItems =
    useMemo(() => {
      const query =
        menuSearch
          .toLowerCase()
          .trim();

      return menuItems.filter(
        (item) => {
          const categoryMatch =
            menuCategory === "All" ||
            item.category ===
              menuCategory;

          const searchMatch =
            !query ||
            item.name
              .toLowerCase()
              .includes(query) ||
            item.category
              .toLowerCase()
              .includes(query);

          return (
            categoryMatch &&
            searchMatch
          );
        }
      );
    }, [
      menuSearch,
      menuCategory,
    ]);


  /* =======================================================
     AVAILABLE TABLES
     ======================================================= */

  const availableTransferTables =
    useMemo(() => {
      return tables.filter(
        (table) =>
          table.status ===
            "AVAILABLE" &&
          table.id !== selected?.id
      );
    }, [
      tables,
      selected,
    ]);


  /* =======================================================
     OCCUPIED TABLES FOR MERGE
     ======================================================= */

  const mergeCandidates =
    useMemo(() => {
      return tables.filter(
        (table) =>
          table.status ===
            "OCCUPIED" &&
          table.id !== selected?.id
      );
    }, [
      tables,
      selected,
    ]);


  /* =======================================================
     MODAL HELPERS
     ======================================================= */

  const closeModal = () => {
    setModal(null);

    setConfirmAction(null);

    setSelected(null);

    setSelectedOrder(null);

    setSelectedReservation(null);

    setMenuSearch("");

    setMenuCategory("All");

    setCustomization("");
    setDraftItems([]);

    setNewMenuItemName("");

    setNewMenuItemPrice("");

    setTransferTargetId("");

    setMergeTableIds([]);

    setPaymentMethod("UPI");

    setPaymentAmount("");
  };


  const openTableDetails = (
    table: Table
  ) => {
    setSelected(table);

    setModal("details");
  };


  const openOrder = (
    table: Table
  ) => {
    const order =
      getOrderForTable(table.id);

    if (!order) {
      setSelected(table);

      setGuest(
        table.guest || ""
      );

      setGuestCount(
        String(
          table.guestCount ||
          Math.min(
            table.capacity,
            2
          )
        )
      );

      setModal("start-order");

      return;
    }

    setSelected(table);

    setSelectedOrder(order);

    setDiscountInput(
      String(order.discount)
    );

    setModal("order");
  };


  /* =======================================================
     TABLE UPDATE
     ======================================================= */

  const updateTable = (
    id: number,
    changes: Partial<Table>
  ) => {
    setTables((previous) =>
      previous.map((table) =>
        table.id === id
          ? {
              ...table,
              ...changes,
            }
          : table
      )
    );
  };


  /* =======================================================
     STATUS UPDATE
     ======================================================= */

  const updateStatus = (
    id: number,
    status: Status
  ) => {
    setTables((previous) =>
      previous.map((table) => {
        if (table.id !== id) {
          return table;
        }

        if (status === "AVAILABLE") {
          return {
            ...table,
            status,
            guest: undefined,
            guestCount: undefined,
            time: undefined,
            bill: undefined,
            orderId: undefined,
            seatedAt: undefined,
            reservationId: undefined,
            note: undefined,
          };
        }

        return {
          ...table,
          status,
        };
      })
    );
  };


  /* =======================================================
     ADD TABLE
     ======================================================= */

  const addTable = () => {
    const numericCapacity =
      Number(capacity);

    if (
      !numericCapacity ||
      numericCapacity < 1
    ) {
      return;
    }

    const id =
      nextId(tables);

    const newTable: Table = {
      id,
      name:
        `Table ${String(id).padStart(2, "0")}`,
      capacity:
        numericCapacity,
      area,
      status:
        "AVAILABLE",
      note:
        note.trim() ||
        undefined,
    };

    setTables((previous) => [
      ...previous,
      newTable,
    ]);

    setCapacity("4");

    setArea("Main Dining");

    setNote("");

    closeModal();
  };


  /* =======================================================
     EDIT TABLE
     ======================================================= */

  const editTable = () => {
    if (!selected) {
      return;
    }

    const numericCapacity =
      Number(capacity);

    if (
      !numericCapacity ||
      numericCapacity < 1
    ) {
      return;
    }

    updateTable(
      selected.id,
      {
        capacity:
          numericCapacity,
        area,
        note:
          note.trim() ||
          undefined,
      }
    );

    closeModal();
  };


  /* =======================================================
     DELETE TABLE
     ======================================================= */

  const deleteTable = () => {
    if (!selected) {
      return;
    }

    const table =
      getTable(selected.id);

    if (!table) {
      return;
    }

    if (
      table.status === "OCCUPIED" ||
      table.status === "BILLING"
    ) {
      return;
    }

    setTables((previous) =>
      previous.filter(
        (item) =>
          item.id !== selected.id
      )
    );

    setReservations((previous) =>
      previous.filter(
        (reservation) =>
          reservation.tableId !==
          selected.id
      )
    );

    closeModal();
  };


  /* =======================================================
     OPEN ADD TABLE MODAL
     ======================================================= */

  const openAddTable = () => {
    setCapacity("4");

    setArea("Main Dining");

    setNote("");

    setSelected(null);

    setModal("add");
  };


  /* =======================================================
     OPEN EDIT MODAL
     ======================================================= */

  const openEditTable = (
    table: Table
  ) => {
    setSelected(table);

    setCapacity(
      String(table.capacity)
    );

    setArea(table.area);

    setNote(
      table.note || ""
    );

    setModal("edit");
  };


  /* =======================================================
     RESERVATION MODAL
     ======================================================= */

  const openReserve = (
    table: Table
  ) => {
    setSelected(table);

    setGuest("");

    setGuestCount(
      String(
        Math.min(
          table.capacity,
          2
        )
      )
    );

    setReservationDate(
      getToday()
    );

    setReservationTime(
      "19:30"
    );

    setReservationPhone("");

    setReservationNotes("");

    setModal("reserve");
  };


  /* =======================================================
     CREATE RESERVATION
     ======================================================= */

  const reserveTable = () => {
    if (!selected) {
      return;
    }

    if (!guest.trim()) {
      return;
    }

    const numericGuests =
      Number(guestCount);

    if (
      numericGuests < 1 ||
      numericGuests >
        selected.capacity
    ) {
      return;
    }

    const reservationId =
      nextId(reservations);

    const reservation: Reservation = {
      id:
        reservationId,

      tableId:
        selected.id,

      guestName:
        guest.trim(),

      guestCount:
        numericGuests,

      date:
        reservationDate,

      time:
        reservationTime,

      phone:
        reservationPhone.trim(),

      notes:
        reservationNotes.trim(),

      status:
        "CONFIRMED",

      createdAt:
        new Date().toISOString(),
    };

    setReservations(
      (previous) => [
        ...previous,
        reservation,
      ]
    );

    updateTable(
      selected.id,
      {
        status:
          "RESERVED",

        guest:
          guest.trim(),

        guestCount:
          numericGuests,

        time:
          reservationTime,

        reservationId:
          reservationId,
      }
    );

    closeModal();
  };


  /* =======================================================
     SEAT RESERVED GUEST
     ======================================================= */

  const seatReservedGuest = (
    table: Table
  ) => {
    const reservation =
      getReservationForTable(
        table.id
      );

    if (!reservation) {
      updateStatus(
        table.id,
        "OCCUPIED"
      );

      return;
    }

    setReservations(
      (previous) =>
        previous.map(
          (item) =>
            item.id ===
            reservation.id
              ? {
                  ...item,
                  status:
                    "SEATED",
                }
              : item
        )
    );

    const orderId =
      nextId(orders);

    const now =
      new Date().toISOString();

    const newOrder: Order = {
      id:
        orderId,

      tableId:
        table.id,

      guestName:
        reservation.guestName,

      guestCount:
        reservation.guestCount,

      items: [],

      status:
        "OPEN",

      discount:
        0,

      taxRate:
        5,

      createdAt:
        now,

      updatedAt:
        now,
    };

    setOrders(
      (previous) => [
        ...previous,
        newOrder,
      ]
    );

    updateTable(
      table.id,
      {
        status:
          "OCCUPIED",

        guest:
          reservation.guestName,

        guestCount:
          reservation.guestCount,

        orderId,

        seatedAt:
          getCurrentTime(),

        time:
          undefined,

        reservationId:
          undefined,
      }
    );

    setSelected(table);

    setSelectedOrder(
      newOrder
    );

    setModal("order");
  };


  /* =======================================================
     START NEW ORDER
     ======================================================= */

  const startOrder = () => {
    if (!selected) {
      return;
    }

    if (guestCount.length > 25) {
      console.warn("Guest count cannot exceed 25 characters");
      return;
    }

    const numericGuests =
      Number(guestCount);

    if (
      !guest.trim() ||
      numericGuests < 1 ||
      numericGuests >
        selected.capacity
    ) {
      return;
    }

    const orderId =
      nextId(orders);

    const now =
      new Date().toISOString();

    const newOrder: Order = {
      id:
        orderId,

      tableId:
        selected.id,

      guestName:
        guest.trim(),

      guestCount:
        numericGuests,

      items: [],

      status:
        "OPEN",

      discount:
        0,

      taxRate:
        5,

      createdAt:
        now,

      updatedAt:
        now,
    };

    setOrders(
      (previous) => [
        ...previous,
        newOrder,
      ]
    );

    updateTable(
      selected.id,
      {
        status:
          "OCCUPIED",

        guest:
          guest.trim(),

        guestCount:
          numericGuests,

        orderId,

        seatedAt:
          getCurrentTime(),

        bill:
          0,
      }
    );

    setSelectedOrder(
      newOrder
    );

    setDiscountInput("0");

    // After guest confirmation, show VIEW ORDER.
    // The user can then add food items and continue the order workflow.
    setModal("order");
  };


  /* =======================================================
     ADD ITEM TO DRAFT
     ======================================================= */

  const addItemToOrder = (
    item: MenuItem
  ) => {
    const existing = draftItems.find(
      (orderItem) =>
        orderItem.name === item.name &&
        orderItem.customization ===
          (customization.trim() || undefined)
    );

    if (existing) {
      setDraftItems((previous) =>
        previous.map((orderItem) =>
          orderItem.id === existing.id
            ? { ...orderItem, qty: orderItem.qty + 1 }
            : orderItem
        )
      );
    } else {
      setDraftItems((previous) => [
        ...previous,
        {
          id: nextId(previous),
          name: item.name,
          qty: 1,
          price: item.price,
          customization: customization.trim() || undefined,
        },
      ]);
    }

    // IMPORTANT: stay on Add Items screen.
    // Do not return to the order screen after selecting one item.
    setCustomization("");
  };


  /* =======================================================
     CONFIRM ITEMS
     ======================================================= */

  const confirmItems = () => {
    if (!selectedOrder) {
      return;
    }

    const updatedOrder: Order = {
      ...selectedOrder,
      items: draftItems,
      updatedAt: new Date().toISOString(),
    };

    const totals = calculateOrderTotals(updatedOrder);

    setSelectedOrder(updatedOrder);
    setOrders((previous) =>
      previous.map((order) =>
        order.id === updatedOrder.id
          ? updatedOrder
          : order
      )
    );

    updateTable(updatedOrder.tableId, {
      bill: totals.total,
    });

    setDraftItems([]);
    setModal("order");
  };


  /* =======================================================
     CHANGE ITEM QUANTITY
     ======================================================= */

  const changeItemQuantity = (
    itemId: number,
    amount: number
  ) => {
    if (!selectedOrder) {
      return;
    }

    const updatedItems =
      selectedOrder.items
        .map((item) => {
          if (
            item.id !== itemId
          ) {
            return item;
          }

          return {
            ...item,
            qty:
              item.qty + amount,
          };
        })
        .filter(
          (item) =>
            item.qty > 0
        );

    const updatedOrder: Order = {
      ...selectedOrder,

      items:
        updatedItems,

      updatedAt:
        new Date().toISOString(),
    };

    setSelectedOrder(
      updatedOrder
    );

    setOrders(
      (previous) =>
        previous.map(
          (order) =>
            order.id ===
            updatedOrder.id
              ? updatedOrder
              : order
        )
    );

    const totals =
      calculateOrderTotals(
        updatedOrder
      );

    updateTable(
      updatedOrder.tableId,
      {
        bill:
          totals.total,
      }
    );
  };


  /* =======================================================
     REMOVE ORDER ITEM
     ======================================================= */

  const removeOrderItem = (
    itemId: number
  ) => {
    if (!selectedOrder) {
      return;
    }

    const updatedOrder: Order = {
      ...selectedOrder,

      items:
        selectedOrder.items.filter(
          (item) =>
            item.id !== itemId
        ),

      updatedAt:
        new Date().toISOString(),
    };

    setSelectedOrder(
      updatedOrder
    );

    setOrders(
      (previous) =>
        previous.map(
          (order) =>
            order.id ===
            updatedOrder.id
              ? updatedOrder
              : order
        )
    );

    const totals =
      calculateOrderTotals(
        updatedOrder
      );

    updateTable(
      updatedOrder.tableId,
      {
        bill:
          totals.total,
      }
    );
  };


  /* =======================================================
     UPDATE ORDER DISCOUNT
     ======================================================= */

  const updateOrderDiscount = (
    value: string
  ) => {
    setDiscountInput(value);

    if (!selectedOrder) {
      return;
    }

    const numericDiscount =
      Math.max(
        0,
        Number(value) || 0
      );

    const updatedOrder: Order = {
      ...selectedOrder,

      discount:
        numericDiscount,

      updatedAt:
        new Date().toISOString(),
    };

    setSelectedOrder(
      updatedOrder
    );

    setOrders(
      (previous) =>
        previous.map(
          (order) =>
            order.id ===
            updatedOrder.id
              ? updatedOrder
              : order
        )
    );

    const totals =
      calculateOrderTotals(
        updatedOrder
      );

    updateTable(
      updatedOrder.tableId,
      {
        bill:
          totals.total,
      }
    );
  };


  /* =======================================================
     SEND ORDER TO KITCHEN
     ======================================================= */

  const sendOrderToKitchen = () => {
    if (!selectedOrder || !selected) {
      return;
    }

    if (selectedOrder.items.length === 0) {
      return;
    }

    const updatedOrder: Order = {
      ...selectedOrder,
      sentToKitchen: true,
      updatedAt: new Date().toISOString(),
    };

    setOrders((previous) =>
      previous.map((order) =>
        order.id === updatedOrder.id
          ? updatedOrder
          : order
      )
    );

    setSelectedOrder(updatedOrder);

    // The confirmation is the final step. Once confirmed,
    // the order interface is closed and the user returns to Tables.
    closeModal();
  };


  /* =======================================================
     REQUEST BILL
     ======================================================= */

  const requestBill = () => {
    if (!selectedOrder || !selectedOrder.sentToKitchen) {
      return;
    }

    openConfirm("request-bill");
  };


  const confirmRequestBill = () => {
    if (!selectedOrder || !selectedOrder.sentToKitchen) {
      return;
    }

    const updatedOrder: Order = {
      ...selectedOrder,
      status: "BILL_REQUESTED",
      updatedAt: new Date().toISOString(),
    };

    setOrders((previous) =>
      previous.map((order) =>
        order.id === updatedOrder.id
          ? updatedOrder
          : order
      )
    );

    const totals = calculateOrderTotals(updatedOrder);

    updateTable(updatedOrder.tableId, {
      status: "BILLING",
      bill: totals.total,
    });

    closeModal();
  };


  /* =======================================================
     OPEN PAYMENT
     ======================================================= */

  const openPayment = (
    table: Table
  ) => {
    const order =
      getOrderForTable(
        table.id
      );

    if (!order) {
      return;
    }

    const totals =
      calculateOrderTotals(
        order
      );

    setSelected(table);

    setSelectedOrder(order);

    setPaymentAmount(
      String(
        Math.round(
          totals.total
        )
      )
    );

    setPaymentMethod("UPI");

    setModal("payment");
  };


  /* =======================================================
     COMPLETE PAYMENT
     ======================================================= */

  const completePayment = () => {
    if (
      !selected ||
      !selectedOrder
    ) {
      return;
    }

    const totals =
      calculateOrderTotals(
        selectedOrder
      );

    const paid =
      Number(
        paymentAmount
      );

    if (
      !paid ||
      paid < totals.total
    ) {
      return;
    }

    const updatedOrder: Order = {
      ...selectedOrder,

      status:
        "PAID",

      updatedAt:
        new Date().toISOString(),
    };

    setOrders(
      (previous) =>
        previous.map(
          (order) =>
            order.id ===
            updatedOrder.id
              ? updatedOrder
              : order
        )
    );

    updateTable(
      selected.id,
      {
        status:
          "CLEANING",

        bill:
          totals.total,
      }
    );

    // Keep the paid table/order selected so the success popup can show.
    // The table is already moved to CLEANING above.
    setModal("payment-success");
  };


  /* =======================================================
     MARK TABLE AVAILABLE
     ======================================================= */

  const markTableAvailable = (
    table: Table
  ) => {
    updateStatus(
      table.id,
      "AVAILABLE"
    );

    closeModal();
  };


  /* =======================================================
     OUT OF SERVICE
     ======================================================= */

  const setOutOfService = (
    table: Table
  ) => {
    if (
      table.status ===
        "OCCUPIED" ||
      table.status ===
        "BILLING"
    ) {
      return;
    }

    updateTable(
      table.id,
      {
        status:
          "OUT_OF_SERVICE",
      }
    );

    closeModal();
  };


  /* =======================================================
     ACTIVATE TABLE
     ======================================================= */

  const activateTable = (
    table: Table
  ) => {
    updateTable(
      table.id,
      {
        status:
          "AVAILABLE",
        note:
          undefined,
      }
    );

    closeModal();
  };


  /* =======================================================
     CLEANING → AVAILABLE
     ======================================================= */

  const completeCleaning = (
    table: Table
  ) => {
    if (
      table.status !==
      "CLEANING"
    ) {
      return;
    }

    updateStatus(
      table.id,
      "AVAILABLE"
    );
  };


  /* =======================================================
     TRANSFER TABLE
     ======================================================= */

  const transferTable = () => {
    if (
      !selected ||
      !transferTargetId
    ) {
      return;
    }

    const targetId =
      Number(
        transferTargetId
      );

    const target =
      getTable(targetId);

    if (!target) {
      return;
    }

    if (
      target.status !==
      "AVAILABLE"
    ) {
      return;
    }

    const order =
      getOrderForTable(
        selected.id
      );

    if (!order) {
      return;
    }

    const updatedOrder: Order = {
      ...order,

      tableId:
        target.id,

      updatedAt:
        new Date().toISOString(),
    };

    setOrders(
      (previous) =>
        previous.map(
          (item) =>
            item.id ===
            order.id
              ? updatedOrder
              : item
        )
    );

    const totals =
      calculateOrderTotals(
        updatedOrder
      );

    updateTable(
      target.id,
      {
        status:
          selected.status,

        guest:
          selected.guest,

        guestCount:
          selected.guestCount,

        bill:
          totals.total,

        orderId:
          updatedOrder.id,

        seatedAt:
          selected.seatedAt,
      }
    );

    updateTable(
      selected.id,
      {
        status:
          "CLEANING",

        guest:
          undefined,

        guestCount:
          undefined,

        bill:
          undefined,

        orderId:
          undefined,

        seatedAt:
          undefined,
      }
    );

    closeModal();
  };


  /* =======================================================
     MERGE TABLE SELECTION
     ======================================================= */

  const toggleMergeTable = (
    tableId: number
  ) => {
    setMergeTableIds(
      (previous) =>
        previous.includes(tableId)
          ? previous.filter(
              (id) =>
                id !== tableId
            )
          : [
              ...previous,
              tableId,
            ]
    );
  };


  /* =======================================================
     MERGE TABLES
     ======================================================= */

  const mergeTables = () => {
    if (
      !selected ||
      mergeTableIds.length === 0
    ) {
      return;
    }

    const selectedTable =
      getTable(
        selected.id
      );

    if (!selectedTable) {
      return;
    }

    const allIds = [
      selected.id,
      ...mergeTableIds,
    ];

    const selectedOrders =
      orders.filter(
        (order) =>
          allIds.includes(
            order.tableId
          ) &&
          order.status !==
            "PAID" &&
          order.status !==
            "CANCELLED"
      );

    if (
      selectedOrders.length ===
      0
    ) {
      return;
    }

    const primaryOrder =
      selectedOrders.find(
        (order) =>
          order.tableId ===
          selected.id
      );

    if (!primaryOrder) {
      return;
    }

    const secondaryOrders =
      selectedOrders.filter(
        (order) =>
          order.id !==
          primaryOrder.id
      );

    let mergedItems =
      [
        ...primaryOrder.items,
      ];

    secondaryOrders.forEach(
      (order) => {
        order.items.forEach(
          (item) => {
            const existing =
              mergedItems.find(
                (mergedItem) =>
                  mergedItem.name ===
                    item.name &&
                  mergedItem.customization ===
                    item.customization
              );

            if (existing) {
              mergedItems =
                mergedItems.map(
                  (mergedItem) =>
                    mergedItem.id ===
                    existing.id
                      ? {
                          ...mergedItem,
                          qty:
                            mergedItem.qty +
                            item.qty,
                        }
                      : mergedItem
                );
            } else {
              mergedItems.push({
                ...item,
                id:
                  nextId(
                    mergedItems
                  ),
              });
            }
          }
        );
      }
    );

    const mergedGuestCount =
      allIds.reduce(
        (sum, id) =>
          sum +
          (getTable(id)
            ?.guestCount || 0),
        0
      );

    const updatedPrimaryOrder:
      Order = {
        ...primaryOrder,

        items:
          mergedItems,

        guestCount:
          mergedGuestCount,

        updatedAt:
          new Date().toISOString(),
      };

    setOrders(
      (previous) =>
        previous
          .filter(
            (order) =>
              !secondaryOrders.some(
                (secondary) =>
                  secondary.id ===
                  order.id
              )
          )
          .map(
            (order) =>
              order.id ===
              updatedPrimaryOrder.id
                ? updatedPrimaryOrder
                : order
          )
    );

    const totals =
      calculateOrderTotals(
        updatedPrimaryOrder
      );

    const primaryGuest =
      selectedTable.guest ||
      primaryOrder.guestName;

    updateTable(
      selected.id,
      {
        status:
          "OCCUPIED",

        guest:
          primaryGuest,

        guestCount:
          mergedGuestCount,

        bill:
          totals.total,

        orderId:
          updatedPrimaryOrder.id,
      }
    );

    mergeTableIds.forEach(
      (tableId) => {
        updateTable(
          tableId,
          {
            status:
              "CLEANING",

            guest:
              undefined,

            guestCount:
              undefined,

            bill:
              undefined,

            orderId:
              undefined,

            seatedAt:
              undefined,
          }
        );
      }
    );

    closeModal();
  };


  /* =======================================================
     SPLIT BILL TOTAL
     ======================================================= */

  const splitBillDetails =
    useMemo(() => {
      if (!selectedOrder) {
        return {
          total: 0,
          count: 1,
          each: 0,
        };
      }

      const totals =
        calculateOrderTotals(
          selectedOrder
        );

      const count =
        Math.max(
          1,
          Number(splitCount) ||
            1
        );

      return {
        total:
          totals.total,

        count,

        each:
          totals.total /
          count,
      };
    }, [
      selectedOrder,
      splitCount,
    ]);


  /* =======================================================
     OPEN SPLIT BILL
     ======================================================= */

  const openSplitBill = (
    table: Table
  ) => {
    const order =
      getOrderForTable(
        table.id
      );

    if (!order) {
      return;
    }

    setSelected(table);

    setSelectedOrder(order);

    setSplitCount(
      String(
        Math.max(
          2,
          order.guestCount
        )
      )
    );

    setModal(
      "split-bill"
    );
  };


  /* =======================================================
     RESERVATION DETAILS
     ======================================================= */

  const openReservationDetails = (
    reservation: Reservation
  ) => {
    setSelectedReservation(
      reservation
    );

    const table =
      getTable(
        reservation.tableId
      );

    if (table) {
      setSelected(table);
    }

    setModal(
      "reservation"
    );
  };


  /* =======================================================
     CANCEL RESERVATION
     ======================================================= */

  const cancelReservation = (
    reservation: Reservation
  ) => {
    setReservations(
      (previous) =>
        previous.map(
          (item) =>
            item.id ===
            reservation.id
              ? {
                  ...item,
                  status:
                    "CANCELLED",
                }
              : item
        )
    );

    const table =
      getTable(
        reservation.tableId
      );

    if (
      table &&
      table.status ===
        "RESERVED"
    ) {
      updateTable(
        table.id,
        {
          status:
            "AVAILABLE",

          guest:
            undefined,

          guestCount:
            undefined,

          time:
            undefined,

          reservationId:
            undefined,
        }
      );
    }

    closeModal();
  };


  /* =======================================================
     GENERIC ACTION
     ======================================================= */

  const action = (
    table: Table
  ) => {
    switch (table.status) {

      case "AVAILABLE":
        // AVAILABLE starts the required guest-count flow.
        openOrder(table);
        break;

      case "RESERVED":
        seatReservedGuest(table);
        break;

      case "OCCUPIED":
        // Always enter TABLE DETAILS first.
        // The next step is VIEW ORDER or REQUEST BILL.
        openTableDetails(table);
        break;

      case "BILLING":
        openTableDetails(table);
        break;

      case "CLEANING":
        completeCleaning(table);
        break;

      case "OUT_OF_SERVICE":
        activateTable(table);
        break;

      default:
        break;
    }
  };


  /* =======================================================
     PRIMARY ACTION LABEL
     ======================================================= */

  const actionLabel = (
    table: Table
  ) => {
    switch (table.status) {

      case "AVAILABLE":
        return "Start Order";

      case "RESERVED":
        return "Seat Guest";

      case "OCCUPIED":
        return "View Details";

      case "BILLING":
        return "Proceed to Payment";

      case "CLEANING":
        return "Mark Available";

      case "OUT_OF_SERVICE":
        return "Activate";

      default:
        return "Open";
    }
  };


  /* =======================================================
     OPEN TRANSFER
     ======================================================= */

  const openTransfer = (
    table: Table
  ) => {
    const order =
      getOrderForTable(
        table.id
      );

    if (!order) {
      return;
    }

    setSelected(table);

    setSelectedOrder(order);

    setTransferTargetId("");

    setModal("transfer");
  };


  /* =======================================================
     OPEN MERGE
     ======================================================= */

  const openMerge = (
    table: Table
  ) => {
    if (
      table.status !==
      "OCCUPIED"
    ) {
      return;
    }

    setSelected(table);

    setMergeTableIds([]);

    setModal("merge");
  };


  /* =======================================================
     OPEN OUT OF SERVICE
     ======================================================= */

  const openOutOfService =
    (
      table: Table
    ) => {
      setSelected(table);

      setConfirmAction(
        "out-of-service"
      );

      setModal("confirm");
    };


  /* =======================================================
     CONFIRM ACTION HANDLER
     ======================================================= */

  const executeConfirmAction =
    () => {
      if (
        !selected &&
        !selectedReservation
      ) {
        return;
      }

      switch (
        confirmAction
      ) {

        case "delete":
          deleteTable();
          break;

        case "out-of-service":
          if (selected) {
            setOutOfService(
              selected
            );
          }
          break;

        case "activate":
          if (selected) {
            activateTable(
              selected
            );
          }
          break;

        case "cancel-reservation":
          if (
            selectedReservation
          ) {
            cancelReservation(
              selectedReservation
            );
          }
          break;

        case "clear-table":
          if (selected) {
            markTableAvailable(
              selected
            );
          }
          break;

        case "complete-bill":
          if (selected) {
            openPayment(
              selected
            );
          }
          break;

        case "send-to-kitchen":
          sendOrderToKitchen();
          closeModal();
          break;

        case "request-bill":
          confirmRequestBill();
          break;

        case "cancel-order":
          if (
            selectedOrder
          ) {
            const tableId =
              selectedOrder.tableId;

            setOrders(
              (previous) =>
                previous.map(
                  (order) =>
                    order.id ===
                    selectedOrder.id
                      ? {
                          ...order,
                          status:
                            "CANCELLED",
                        }
                      : order
                )
            );

            updateTable(
              tableId,
              {
                status:
                  "AVAILABLE",
              }
            );

            closeModal();
          }
          break;

        default:
          break;
      }
    };


  /* =======================================================
     OPEN CONFIRM
     ======================================================= */

  const openConfirm = (
    actionType: ConfirmAction
  ) => {
    setConfirmAction(
      actionType
    );

    setModal("confirm");
  };


  /* =======================================================
     CONFIRM TITLE
     ======================================================= */

  const confirmTitle =
    useMemo(() => {
      switch (
        confirmAction
      ) {
        case "delete":
          return "Delete Table";

        case "out-of-service":
          return "Set Out of Service";

        case "activate":
          return "Activate Table";

        case "cancel-reservation":
          return "Cancel Reservation";

        case "clear-table":
          return "Clear Table";

        case "complete-bill":
          return "Complete Bill";

        case "cancel-order":
          return "Cancel Order";

        case "send-to-kitchen":
          return "Send to Kitchen?";

        case "request-bill":
          return "Request Bill?";

        default:
          return "Confirm Action";
      }
    }, [
      confirmAction,
    ]);


  /* =======================================================
     CONFIRM DESCRIPTION
     ======================================================= */

  const confirmDescription =
    useMemo(() => {
      switch (
        confirmAction
      ) {
        case "delete":
          return "This table will be permanently removed from the table layout.";

        case "out-of-service":
          return "This table will no longer be available for new orders.";

        case "activate":
          return "This table will become available for service.";

        case "cancel-reservation":
          return "The reservation will be cancelled and the table will become available.";

        case "clear-table":
          return "The table will be cleared and returned to Available.";

        case "complete-bill":
          return "Continue to the payment screen to complete the bill.";

        case "cancel-order":
          return "This order will be cancelled and the table will be released.";

        case "send-to-kitchen":
          return "Send this order to the kitchen. After confirmation, the order screen will close.";

        case "request-bill":
          return "Confirm that you want to request the bill for this order. After confirmation, you will return to the tables screen.";

        default:
          return "Please confirm this action.";
      }
    }, [
      confirmAction,
    ]);


  /* =======================================================
     TABLE CLASS
     ======================================================= */

  const tableCardClass = (
    table: Table
  ) => {
    return [
      "table-card",
      statusClass(
        table.status
      ),
    ].join(" ");
  };


  /* =======================================================
     TABLE VISUAL SHAPE
     ======================================================= */

  const tableShapeClass = (
    capacityValue: number
  ) => {
    if (
      capacityValue >= 8
    ) {
      return "table-shape large";
    }

    if (
      capacityValue >= 6
    ) {
      return "table-shape medium";
    }

    return "table-shape";
  };


  /* =======================================================
     OPEN EDIT FROM DETAILS
     ======================================================= */

  const editSelectedTable =
    () => {
      if (!selected) {
        return;
      }

      openEditTable(
        selected
      );
    };


  /* =======================================================
     RESERVATION FOR SELECTED
     ======================================================= */

  const reserveSelected =
    () => {
      if (!selected) {
        return;
      }

      openReserve(
        selected
      );
    };


  /* =======================================================
     ORDER FOR SELECTED
     ======================================================= */

  const openSelectedOrder =
    () => {
      if (!selected) {
        return;
      }

      openOrder(
        selected
      );
    };


  /* =======================================================
     TABLE ACTION VALIDATION
     ======================================================= */

  const canEditTable = (
    table: Table
  ) => {
    return (
      table.status !==
        "OCCUPIED" &&
      table.status !==
        "BILLING"
    );
  };


  const canDeleteTable = (
    table: Table
  ) => {
    return (
      table.status !==
        "OCCUPIED" &&
      table.status !==
        "BILLING" &&
      table.status !==
        "RESERVED"
    );
  };


  /* =======================================================
     SELECT TABLE + PREPARE DETAILS
     ======================================================= */

  const selectTable = (
    table: Table
  ) => {
    setSelected(
      table
    );
  };


  /* =======================================================
     RESET FILTERS
     ======================================================= */

  const resetFilters = () => {
    setSearch("");

    setStatusFilter(
      "ALL"
    );

    setAreaFilter(
      "All Areas"
    );
  };


  /* =======================================================
     ACTIVE FILTER LABEL
     ======================================================= */

  const activeFilterCount =
    useMemo(() => {
      let total = 0;

      if (search.trim()) {
        total += 1;
      }

      if (
        statusFilter !==
        "ALL"
      ) {
        total += 1;
      }

      if (
        areaFilter !==
        "All Areas"
      ) {
        total += 1;
      }

      return total;
    }, [
      search,
      statusFilter,
      areaFilter,
    ]);


  /* =======================================================
     ORDER STATUS LABEL
     ======================================================= */

  const orderStatusName: Record<
    OrderStatus,
    string
  > = {
    OPEN: "Open",
    BILL_REQUESTED:
      "Bill Requested",
    PAID: "Paid",
    CANCELLED:
      "Cancelled",
  };


  /* =======================================================
     RESERVATION STATUS LABEL
     ======================================================= */

  const reservationStatusName:
    Record<
      ReservationStatus,
      string
    > = {
      CONFIRMED:
        "Confirmed",
      SEATED:
        "Seated",
      CANCELLED:
        "Cancelled",
      NO_SHOW:
        "No Show",
    };


  /* =======================================================
     CURRENT SELECTED TOTAL
     ======================================================= */

  const selectedOrderTotals =
    selectedOrder
      ? calculateOrderTotals(
          selectedOrder
        )
      : {
          subtotal: 0,
          discount: 0,
          tax: 0,
          total: 0,
        };


  /* =======================================================
     RESERVATION COUNT
     ======================================================= */

  const confirmedReservations =
    useMemo(() => {
      return reservations.filter(
        (reservation) =>
          reservation.status ===
          "CONFIRMED"
      ).length;
    }, [
      reservations,
    ]);


  /* =======================================================
     FLOOR CAPACITY
     ======================================================= */

  const totalCapacity =
    useMemo(() => {
      return tables.reduce(
        (total, table) =>
          total +
          table.capacity,
        0
      );
    }, [tables]);


  /* =======================================================
     OCCUPANCY PERCENTAGE
     ======================================================= */

  const occupancyPercent =
    useMemo(() => {
      if (
        !tables.length
      ) {
        return 0;
      }

      return Math.round(
        (count("OCCUPIED") /
          tables.length) *
          100
      );
    }, [tables]);


  /* =======================================================
     OPEN ADD ITEM MODAL
     ======================================================= */

  const openAddItem =
    () => {
      setMenuSearch("");

      setMenuCategory(
        "All"
      );

      setCustomization("");

      // Start with a copy of the current order. Changes remain
      // inside this screen until Confirm Items is clicked.
      setDraftItems(
        selectedOrder?.items.map((item) => ({ ...item })) || []
      );

      setModal(
        "add-item"
      );
    };


  /* =======================================================
     ADD MENU ITEM MANUALLY
     ======================================================= */

  const openAddMenuItem = () => {
    setNewMenuItemName("");
    setNewMenuItemPrice("");
    setModal("add-menu-item");
  };


  const addMenuItemManually = () => {
    const name = newMenuItemName.trim();
    const price = Number(newMenuItemPrice);

    if (!name || !Number.isFinite(price) || price <= 0) {
      return;
    }

    const newItem: MenuItem = {
      id: nextId(menuItems),
      name,
      category: "Custom",
      price,
    };

    setMenuItems((previous) => [
      ...previous,
      newItem,
    ]);

    setMenuSearch("");
    setMenuCategory("All");
    setNewMenuItemName("");
    setNewMenuItemPrice("");
    setModal("add-item");
  };


  /* =======================================================
     OPEN RESERVATION DETAILS FROM TABLE
     ======================================================= */

  const viewTableReservation =
    (
      table: Table
    ) => {
      const reservation =
        getReservationForTable(
          table.id
        );

      if (!reservation) {
        return;
      }

      openReservationDetails(
        reservation
      );
    };


  /* =======================================================
     START ORDER FROM DETAILS
     ======================================================= */

  const startOrderFromDetails =
    () => {
      if (!selected) {
        return;
      }

      setGuest(
        selected.guest ||
          ""
      );

      setGuestCount(
        String(
          selected.guestCount ||
            Math.min(
              selected.capacity,
              2
            )
        )
      );

      setModal(
        "start-order"
      );
    };


  /* =======================================================
     OPEN PAYMENT FROM DETAILS
     ======================================================= */

  const paymentFromDetails =
    () => {
      if (!selected) {
        return;
      }

      openPayment(
        selected
      );
    };


  /* =======================================================
     OPEN TRANSFER FROM DETAILS
     ======================================================= */

  const transferFromDetails =
    () => {
      if (!selected) {
        return;
      }

      openTransfer(
        selected
      );
    };


  /* =======================================================
     OPEN MERGE FROM DETAILS
     ======================================================= */

  const mergeFromDetails =
    () => {
      if (!selected) {
        return;
      }

      openMerge(
        selected
      );
    };


  /* =======================================================
     OPEN SPLIT BILL FROM DETAILS
     ======================================================= */

  const splitFromDetails =
    () => {
      if (!selected) {
        return;
      }

      openSplitBill(
        selected
      );
    };


  /* =======================================================
     CURRENT TABLE ACTION DESCRIPTION
     ======================================================= */

  const currentActionDescription =
    selected
      ? statusDescription[
          selected.status
        ]
      : "";


  /* =======================================================
     CONTINUE INTO PART 2
     ======================================================= */

  return (
    <>
      <style>{`

        /* =====================================================
           GLOBAL
           ===================================================== */

        * {
          box-sizing: border-box;
        }

        html,
        body {
          margin: 0;
          padding: 0;
        }

        button,
        input,
        select,
        textarea {
          font: inherit;
        }

        button {
          -webkit-tap-highlight-color: transparent;
        }


        /* =====================================================
           PAGE
           ===================================================== */

        .tables-page {
          min-height: 100vh;
          width: 100%;
          background: #fbf8f3;
          color: #251b16;
          padding: 36.04px 40.28px 58.3px;

          font-family:
            Inter,
            ui-sans-serif,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }


        /* =====================================================
           HEADER
           ===================================================== */

        .tables-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;

          gap: 21.2px;

          margin-bottom: 28.62px;
        }

        .tables-header-left {
          min-width: 0;
        }

        .eyebrow {
          color: #a64c0c;

          font-size: 10.6px;
          font-weight: 800;

          letter-spacing: 1.91px;

          margin-bottom: 7.42px;
        }

        .tables-header h1 {
          margin: 0;

          font-size: 38.16px;
          line-height: 1;

          font-weight: 800;

          letter-spacing: -1.38px;
        }

        .tables-header p {
          margin: 9.54px 0 0;

          color: #887970;

          font-size: 13.78px;

          line-height: 1.5;
        }

        .header-meta {
          display: flex;
          align-items: center;
          gap: 10.6px;

          margin-top: 12.72px;
        }

        .header-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 6.36px;

          color: #89786e;

          font-size: 10.6px;
          font-weight: 650;
        }

        .header-meta-dot {
          width: 6.36px;
          height: 6.36px;

          border-radius: 50%;

          background: #a84d0d;
        }


        /* =====================================================
           BUTTONS
           ===================================================== */

        .primary-btn {
          height: 46.64px;

          padding: 0 19.08px;

          border: 0;
          border-radius: 10.6px;

          background: #a84d0d;
          color: white;

          font-weight: 700;
          font-size: 12.72px;

          cursor: pointer;

          box-shadow:
            0 5.3px 15.9px
            rgba(168, 77, 13, .18);

          transition:
            background .18s ease,
            transform .18s ease,
            box-shadow .18s ease;
        }

        .primary-btn:hover {
          background: #903e08;

          transform: translateY(-1.06px);

          box-shadow:
            0 8.48px 19.08px
            rgba(168, 77, 13, .22);
        }

        .primary-btn:active {
          transform: translateY(0);
        }

        .primary-btn:disabled {
          opacity: .5;

          cursor: not-allowed;

          transform: none;
          box-shadow: none;
        }

        .secondary-btn {
          height: 44.52px;

          padding: 0 15.9px;

          border: 1.06px solid #e2d2c4;
          border-radius: 9.54px;

          background: #fffaf5;
          color: #62493a;

          cursor: pointer;

          font-size: 10.6px;
          font-weight: 700;

          transition:
            background .18s ease,
            border-color .18s ease;
        }

        .secondary-btn:hover {
          background: #f6e8db;
          border-color: #d6bca9;
        }

        .secondary-btn:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .danger-btn {
          height: 44.52px;

          padding: 0 15.9px;

          border: 1.06px solid #e4c7c1;
          border-radius: 9.54px;

          background: #fff9f7;
          color: #9d3d2e;

          cursor: pointer;

          font-size: 10.6px;
          font-weight: 700;
        }

        .danger-btn:hover {
          background: #faece9;
        }


        /* =====================================================
           SUMMARY
           ===================================================== */

        .summary-grid {
          display: grid;

          grid-template-columns:
            repeat(6, 1fr);

          gap: 12.72px;

          margin-bottom: 21.2px;
        }

        .summary {
          border: 1.06px solid #e9dbce;

          background: #fffdf9;

          border-radius: 13.78px;

          padding: 15.9px;

          min-height: 111.3px;

          cursor: pointer;

          text-align: left;

          transition:
            transform .18s ease,
            box-shadow .18s ease,
            border-color .18s ease;
        }

        .summary:hover {
          transform: translateY(-2.12px);

          box-shadow:
            0 9.54px 23.32px
            rgba(75, 45, 27, .07);
        }

        .summary.active {
          border-color: #ad5718;

          box-shadow:
            inset 0 0 0 1.06px #ad5718;
        }

        .summary-label {
          display: flex;

          align-items: center;

          gap: 7.42px;

          color: #806e63;

          font-size: 11.66px;

          font-weight: 650;
        }

        .summary-number {
          display: block;

          margin-top: 14.84px;

          font-size: 28.62px;

          line-height: 1;

          font-weight: 800;
        }

        .summary-sub {
          display: block;

          margin-top: 7.42px;

          color: #a18f84;

          font-size: 8.48px;
        }

        .dot {
          width: 8.48px;
          height: 8.48px;

          display: inline-block;

          flex: 0 0 8.48px;

          border-radius: 50%;
        }

        .green {
          background: #39936d;
        }

        .orange {
          background: #bb5b28;
        }

        .purple {
          background: #7869a9;
        }

        .yellow {
          background: #bb8427;
        }

        .blue {
          background: #548b9e;
        }

        .gray {
          background: #81756e;
        }


        /* =====================================================
           CONTROLS
           ===================================================== */

        .controls {
          display: flex;

          gap: 10.6px;

          margin-bottom: 12.72px;
        }

        .search {
          height: 46.64px;

          flex: 1;

          display: flex;

          align-items: center;

          gap: 9.54px;

          background: #fffdf9;

          border: 1.06px solid #e5d5c6;

          border-radius: 10.6px;

          padding: 0 13.78px;
        }

        .search-icon {
          font-size: 20.14px;

          color: #9a8172;

          line-height: 1;
        }

        .search input {
          width: 100%;

          border: 0;

          outline: 0;

          background: transparent;

          font-size: 12.72px;

          color: #3c2d25;
        }

        .search input::placeholder {
          color: #ae9d93;
        }

        .select {
          height: 46.64px;

          min-width: 174.9px;

          border: 1.06px solid #e5d5c6;

          border-radius: 10.6px;

          padding: 0 12.72px;

          background: #fffdf9;

          color: #59453a;

          outline: none;

          cursor: pointer;

          font-size: 11.66px;
        }

        .select:focus {
          border-color: #bc7040;

          box-shadow:
            0 0 0 3.18px
            rgba(188, 112, 64, .1);
        }

        .reset {
          height: 46.64px;

          padding: 0 16.96px;

          border: 1.06px solid #e5d5c6;

          border-radius: 10.6px;

          background: #fffdf9;

          color: #654b3c;

          cursor: pointer;

          font-weight: 650;

          font-size: 11.66px;
        }

        .reset:hover {
          background: #f7eee7;
        }

        .reset-count {
          display: inline-flex;

          align-items: center;

          justify-content: center;

          min-width: 18.02px;

          height: 18.02px;

          margin-left: 5.3px;

          padding: 0 4.24px;

          border-radius: 104.94px;

          background: #f0dfd0;

          color: #91430c;

          font-size: 8.48px;
        }


        /* =====================================================
           STATUS FILTERS
           ===================================================== */

        .filters {
          display: flex;

          flex-wrap: wrap;

          gap: 7.42px;

          margin-bottom: 28.62px;
        }

        .filter {
          min-height: 36.04px;

          padding: 0 12.72px;

          border: 1.06px solid #e8dbd0;

          border-radius: 8.48px;

          background: #fffdf9;

          color: #725f55;

          cursor: pointer;

          font-size: 11.66px;

          font-weight: 650;

          transition:
            background .18s ease,
            border-color .18s ease;
        }

        .filter:hover {
          background: #f8eee6;
        }

        .filter.active {
          color: #91430c;

          background: #f3dfce;

          border-color: #c07a49;
        }

        .filter-count {
          margin-left: 4.24px;

          color: #a18f84;

          font-size: 9.54px;
        }


        /* =====================================================
           SECTION HEADER
           ===================================================== */

        .section-head {
          display: flex;

          justify-content: space-between;

          align-items: flex-end;

          gap: 21.2px;

          margin-bottom: 14.84px;
        }

        .section-head h2 {
          margin: 0;

          font-size: 20.14px;

          letter-spacing: -.3px;
        }

        .section-head p {
          margin: 4.24px 0 0;

          color: #96867c;

          font-size: 11.66px;
        }

        .section-head-right {
          display: flex;

          align-items: center;

          gap: 14.84px;
        }

        .section-stat {
          color: #8f7f74;

          font-size: 10.6px;

          font-weight: 650;
        }


        /* =====================================================
           LEGEND
           ===================================================== */

        .legend {
          display: flex;

          gap: 18.02px;

          font-size: 10.6px;

          color: #7c6d64;
        }

        .legend span {
          display: flex;

          align-items: center;

          gap: 5.3px;

          white-space: nowrap;
        }


        /* =====================================================
           TABLE GRID
           ===================================================== */

        .table-grid {
          display: grid;

          grid-template-columns:
            repeat(
              4,
              minmax(233.2px, 1fr)
            );

          gap: 15.9px;
        }


        /* =====================================================
           TABLE CARD
           ===================================================== */

        .table-card {
          position: relative;

          background: #fffdf9;

          border: 1.06px solid #e8dbcf;

          border-top: 3.18px solid #39936d;

          border-radius: 15.9px;

          padding: 15.9px;

          cursor: pointer;

          transition:
            transform .18s ease,
            box-shadow .18s ease,
            border-color .18s ease;

          overflow: hidden;
        }

        .table-card:hover {
          transform:
            translateY(-3.18px);

          box-shadow:
            0 13.78px 29.68px
            rgba(66, 42, 29, .09);
        }

        .table-card.selected-card {
          border-color:
            #bc7040;

          box-shadow:
            0 0 0 2.12px
            rgba(188, 112, 64, .16);
        }

        .table-card.available {
          border-top-color:
            #39936d;
        }

        .table-card.occupied {
          border-top-color:
            #bb5b28;
        }

        .table-card.reserved {
          border-top-color:
            #7869a9;
        }

        .table-card.billing {
          border-top-color:
            #bb8427;
        }

        .table-card.cleaning {
          border-top-color:
            #548b9e;
        }

        .table-card.out-of-service {
          border-top-color:
            #81756e;

          opacity: .72;
        }


        /* =====================================================
           CARD TOP
           ===================================================== */

        .card-top {
          display: flex;

          justify-content:
            space-between;

          align-items: center;

          gap: 7.42px;
        }

        .table-name {
          font-size: 14.84px;

          font-weight: 800;

          letter-spacing: -.15px;
        }

        .table-area {
          margin-top: 3.18px;

          color: #a08e84;

          font-size: 8.48px;

          font-weight: 650;
        }

        .status {
          padding: 5.3px 7.42px;

          border-radius: 7.42px;

          font-size: 8.48px;

          font-weight: 800;

          text-transform:
            uppercase;

          letter-spacing: .2px;

          white-space: nowrap;
        }

        .status.available {
          color: #327d5e;

          background: #e5f2eb;
        }

        .status.occupied {
          color: #a64f23;

          background: #fae8dc;
        }

        .status.reserved {
          color: #665691;

          background: #eee9f7;
        }

        .status.billing {
          color: #9c701c;

          background: #f7edd8;
        }

        .status.cleaning {
          color: #47798b;

          background: #e4eff3;
        }

        .status.out-of-service {
          color: #6d625c;

          background: #eeeae7;
        }


        /* =====================================================
           TABLE VISUAL
           ===================================================== */

        .table-visual {
          height: 127.2px;

          position: relative;

          display: flex;

          justify-content: center;

          align-items: center;
        }

        .table-shape {
          width: 82.68px;

          height: 58.3px;

          display: flex;

          justify-content: center;

          align-items: center;

          border: 2.12px solid #c98d62;

          border-radius: 13.78px;

          background: #f8eee5;

          color: #9d531e;

          font-size: 16.96px;

          font-weight: 800;

          transition:
            width .18s ease,
            height .18s ease;
        }

        .table-shape.medium {
          width: 97.52px;
          height: 61.48px;
        }

        .table-shape.large {
          width: 111.3px;
          height: 66.78px;
        }

        .chair {
          position: absolute;

          width: 22.26px;

          height: 13.78px;

          border: 1.06px solid #cbb2a1;

          border-radius: 4.24px;

          background: #fffaf5;
        }

        .chair.top {
          top: 10.6px;

          left:
            calc(50% - 10.6px);
        }

        .chair.bottom {
          bottom: 10.6px;

          left:
            calc(50% - 10.6px);
        }

        .chair.left {
          left:
            calc(50% - 61.48px);

          top:
            calc(50% - 7.42px);
        }

        .chair.right {
          right:
            calc(50% - 61.48px);

          top:
            calc(50% - 7.42px);
        }

        .table-shape.medium
        ~ .chair.left {
          left:
            calc(50% - 72.08px);
        }

        .table-shape.medium
        ~ .chair.right {
          right:
            calc(50% - 72.08px);
        }

        .table-shape.large
        ~ .chair.left {
          left:
            calc(50% - 81.62px);
        }

        .table-shape.large
        ~ .chair.right {
          right:
            calc(50% - 81.62px);
        }


        /* =====================================================
           CARD INFO
           ===================================================== */

        .info {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          border-top:
            1.06px solid #eee5dd;

          padding-top: 11.66px;

          gap: 10.6px;
        }

        .info small {
          display: block;

          color: #9b8a80;

          font-size: 8.48px;

          text-transform:
            uppercase;

          margin-bottom: 4.24px;
        }

        .info strong {
          font-size: 10.6px;

          color: #49372d;
        }


        /* =====================================================
           GUEST
           ===================================================== */

        .guest {
          display: flex;

          align-items: center;

          gap: 8.48px;

          margin-top: 10.6px;

          padding: 8.48px;

          border:
            1.06px solid #f0e3d7;

          border-radius: 8.48px;

          background: #faf4ee;
        }

        .avatar {
          width: 28.62px;

          height: 28.62px;

          flex: 0 0 28.62px;

          border-radius: 50%;

          display: grid;

          place-items: center;

          background: #a84d0d;

          color: white;

          font-size: 10.6px;

          font-weight: 800;
        }

        .guest-info {
          min-width: 0;
        }

        .guest-info small,
        .guest-info strong {
          display: block;
        }

        .guest-info small {
          color: #a18f84;

          font-size: 7.42px;

          margin-bottom: 2.12px;
        }

        .guest-info strong {
          font-size: 9.54px;

          white-space: nowrap;

          overflow: hidden;

          text-overflow:
            ellipsis;
        }

        .guest-time {
          margin-left: auto;

          font-size: 9.54px;

          color: #96603c;

          font-weight: 700;

          white-space: nowrap;
        }


        /* =====================================================
           BILL
           ===================================================== */

        .bill {
          display: flex;

          justify-content:
            space-between;

          align-items: center;

          margin-top: 8.48px;

          padding: 8.48px;

          border-radius: 7.42px;

          background: #fbf2e2;

          color: #876c3d;

          font-size: 9.54px;
        }

        .bill strong {
          color: #825716;
        }


        /* =====================================================
           CARD BUTTONS
           ===================================================== */

        .card-buttons {
          display: flex;

          gap: 7.42px;

          margin-top: 11.66px;
        }

        .card-buttons button {
          flex: 1;

          height: 32.86px;

          border:
            1.06px solid #e2d2c4;

          border-radius: 8.48px;

          background: #fffaf5;

          color: #8d4515;

          cursor: pointer;

          font-size: 9.54px;

          font-weight: 750;

          transition:
            background .18s ease,
            border-color .18s ease;
        }

        .card-buttons button:hover {
          background: #f6e8db;

          border-color:
            #d7bda9;
        }

        .card-buttons .view {
          flex:
            0 0 58.3px;

          color: #77675e;
        }

        .card-buttons .quick-action {
          background:
            #a84d0d;

          border-color:
            #a84d0d;

          color: white;
        }

        .card-buttons .quick-action:hover {
          background:
            #903e08;
        }


        /* =====================================================
           EMPTY STATE
           ===================================================== */

        .empty {
          text-align: center;

          padding: 74.2px 21.2px;

          background: #fffdf9;

          border:
            1.06px dashed #dfcfc1;

          border-radius: 15.9px;

          grid-column:
            1 / -1;
        }

        .empty-icon {
          width: 50.88px;

          height: 50.88px;

          margin: 0 auto;

          display: grid;

          place-items: center;

          border-radius: 13.78px;

          background: #f4e8dd;

          color: #9c5b2f;

          font-size: 22.26px;
        }

        .empty h3 {
          margin: 10.6px 0 5.3px;

          font-size: 16.96px;
        }

        .empty p {
          margin: 0 0 15.9px;

          color: #95857b;

          font-size: 12.72px;
        }


        /* =====================================================
           SMALL STATUS BAR
           ===================================================== */

        .status-bar {
          display: flex;

          align-items: center;

          justify-content:
            space-between;

          gap: 15.9px;

          margin-bottom: 15.9px;

          padding: 10.6px 12.72px;

          border:
            1.06px solid #eadfd5;

          border-radius: 10.6px;

          background:
            rgba(255, 253, 249, .75);
        }

        .status-bar-left {
          display: flex;

          align-items: center;

          gap: 10.6px;
        }

        .live-indicator {
          width: 7.42px;
          height: 7.42px;

          border-radius: 50%;

          background: #39936d;
        }

        .status-bar-text {
          color: #7d6d63;

          font-size: 9.54px;

          font-weight: 650;
        }

        .status-bar-time {
          color: #5c473b;

          font-size: 10.6px;

          font-weight: 750;
        }


        /* =====================================================
           MODAL OVERLAY
           ===================================================== */

        .overlay {
          position: fixed !important;

          inset: 0 !important;

          width: 100vw;

          height: 100vh;

          z-index: 99999;

          display: flex;

          align-items: center;

          justify-content: center;

          padding: 21.2px;

          background:
            rgba(35, 23, 16, .45);

          backdrop-filter:
            blur(4.24px);
        }


        /* =====================================================
           MODAL
           ===================================================== */

        .modal {
          position: relative;

          width:
            min(593.6px, 100%);

          max-height:
            calc(100vh - 42.4px);

          overflow-y: auto;

          padding: 26.5px;

          border-radius: 18.02px;

          border:
            1.06px solid #e4d5c8;

          background: #fffdf9;

          box-shadow:
            0 26.5px 84.8px
            rgba(38, 25, 17, .25);

          animation:
            modalIn .18s ease;
        }

        .modal.wide {
          width:
            min(954px, 100%);
        }

        .modal.large {
          width:
            min(1113px, 100%);
        }

        @keyframes modalIn {
          from {
            opacity: 0;

            transform:
              translateY(12.72px)
              scale(.98);
          }

          to {
            opacity: 1;

            transform:
              translateY(0)
              scale(1);
          }
        }


        /* =====================================================
           CLOSE BUTTON
           ===================================================== */

        .close {
          position: absolute;

          right: 15.9px;

          top: 15.9px;

          width: 32.86px;

          height: 32.86px;

          border: 0;

          border-radius: 8.48px;

          background: #f6eee8;

          color: #765f52;

          font-size: 21.2px;

          line-height: 1;

          cursor: pointer;

          display: grid;

          place-items: center;
        }

        .close:hover {
          background:
            #eddfd5;
        }


        /* =====================================================
           MODAL HEADER
           ===================================================== */

        .modal-head {
          display: flex;

          justify-content:
            space-between;

          align-items:
            flex-start;

          gap: 15.9px;

          padding-right: 37.1px;
        }

        .modal-kicker {
          color: #a95112;

          font-size: 9.54px;

          font-weight: 800;

          letter-spacing: 1.48px;

          text-transform:
            uppercase;
        }

        .modal h2 {
          margin: 5.3px 0 0;

          font-size: 24.38px;

          line-height: 1.15;
        }

        .modal-description {
          margin-top: 7.42px;

          color: #95857b;

          font-size: 10.6px;

          line-height: 1.5;
        }

        .modal-status {
          flex: 0 0 auto;

          margin-top: 2.12px;
        }


        /* =====================================================
           DETAILS
           ===================================================== */

        .details {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 9.54px;

          margin-top: 23.32px;
        }

        .detail {
          padding: 12.72px;

          border-radius: 9.54px;

          border:
            1.06px solid #eee3da;

          background: #fffaf6;
        }

        .detail.full {
          grid-column:
            1 / -1;
        }

        .detail span {
          display: block;

          color: #6f5b50;

          font-size: 10.6px;

          text-transform:
            uppercase;

          margin-bottom: 5.3px;
        }

        .detail strong {
          font-size: 13.78px;
        }

        .detail-value-large {
          font-size: 18.02px !important;

          font-weight: 800;
        }


        /* =====================================================
           MODAL DIVIDER
           ===================================================== */

        .modal-divider {
          margin: 21.2px 0;

          border-top:
            1.06px solid #eee3da;
        }


        /* =====================================================
           ACTION GRID
           ===================================================== */

        .actions {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 8.48px;
        }

        .modal-action {
          min-height: 42.4px;

          border:
            1.06px solid #e2d2c4;

          border-radius: 9.54px;

          background: #fffaf6;

          color: #62493a;

          cursor: pointer;

          font-size: 10.6px;

          font-weight: 700;

          transition:
            background .18s ease,
            border-color .18s ease;
        }

        .modal-action:hover {
          background:
            #f5e9df;

          border-color:
            #d7bda9;
        }

        .modal-action.primary {
          background:
            #a94d0d;

          color: white;

          border-color:
            #a94d0d;
        }

        .modal-action.primary:hover {
          background:
            #913e08;
        }

        .modal-action.danger {
          color:
            #9d3d2e;

          border-color:
            #e4c7c1;
        }

        .modal-action.danger:hover {
          background:
            #faece9;
        }

        .modal-action:disabled {
          opacity: .45;

          cursor: not-allowed;
        }


        /* =====================================================
           FORM
           ===================================================== */

        .form {
          display: grid;

          gap: 14.84px;

          margin-top: 23.32px;
        }

        .form-grid {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 12.72px;
        }

        .form label {
          display: grid;

          align-content: start;

          gap: 6.36px;

          color: #3e2e26;

          font-size: 12.72px;

          font-weight: 750;
        }

        .form label.full {
          grid-column:
            1 / -1;
        }

        .form input,
        .form select,
        .form textarea {
          width: 100%;

          border:
            1.06px solid #e1d0c1;

          border-radius: 9.54px;

          padding: 0 12.72px;

          background: #fffaf6;

          outline: none;

          color: #251b16;

          font-size: 13.78px;
        }

        .form input,
        .form select {
          height: 45.58px;
        }

        .form textarea {
          min-height: 90.1px;

          padding-top: 11.66px;

          padding-bottom: 11.66px;

          resize: vertical;
        }

        .form input:focus,
        .form select:focus,
        .form textarea:focus {
          border-color:
            #bc7040;

          box-shadow:
            0 0 0 3.18px
            rgba(188, 112, 64, .1);
        }

        .form-help {
          color: #9b8a80;

          font-size: 8.48px;

          font-weight: 500;

          line-height: 1.4;
        }


        /* =====================================================
           MODAL FOOTER
           ===================================================== */

        .modal-footer {
          display: flex;

          justify-content:
            flex-end;

          gap: 8.48px;

          margin-top: 23.32px;
        }

        .modal-footer button {
          height: 43.46px;

          padding: 0 16.96px;

          border-radius: 9.54px;

          cursor: pointer;

          font-weight: 700;

          font-size: 10.6px;
        }

        .cancel {
          border:
            1.06px solid #e2d2c4;

          background: white;

          color: #62493a;
        }

        .cancel:hover {
          background:
            #f8eee7;
        }

        .submit {
          border:
            1.06px solid #a94d0d;

          background:
            #a94d0d;

          color: white;
        }

        .submit:hover {
          background:
            #913e08;
        }


        /* =====================================================
           ORDER LAYOUT
           ===================================================== */

        .order-layout {
          display: grid;

          grid-template-columns:
            minmax(0, 1.3fr)
            minmax(296.8px, .7fr);

          gap: 15.9px;

          margin-top: 21.2px;
        }

        .order-panel {
          border:
            1.06px solid #eaded4;

          border-radius: 12.72px;

          background: #fffaf6;

          overflow: hidden;
        }

        .order-panel-head {
          display: flex;

          align-items: center;

          justify-content:
            space-between;

          gap: 10.6px;

          padding: 12.72px 13.78px;

          border-bottom:
            1.06px solid #eee3da;
        }

        .order-panel-title {
          font-size: 11.66px;

          font-weight: 800;
        }

        .order-panel-subtitle {
          margin-top: 3.18px;

          color: #a18f84;

          font-size: 8.48px;
        }


        /* =====================================================
           ORDER ITEMS
           ===================================================== */

        .order-items {
          display: grid;

          gap: 7.42px;

          padding: 10.6px;
        }

        .order-item {
          display: grid;

          grid-template-columns:
            1fr
            auto
            auto;

          align-items: center;

          gap: 9.54px;

          padding: 10.6px;

          border:
            1.06px solid #eee3da;

          border-radius: 9.54px;

          background: #fffdf9;
        }

        .order-item-name {
          min-width: 0;

          font-size: 10.6px;

          font-weight: 750;
        }

        .order-item-customization {
          margin-top: 3.18px;

          color: #a18f84;

          font-size: 8.48px;
        }

        .quantity-control {
          display: flex;

          align-items: center;

          gap: 5.3px;
        }

        .quantity-control button {
          width: 26.5px;

          height: 26.5px;

          border:
            1.06px solid #e0d0c2;

          border-radius: 6.36px;

          background: #fffaf5;

          color: #674d3e;

          cursor: pointer;

          font-size: 12.72px;

          line-height: 1;
        }

        .quantity-control button:hover {
          background:
            #f4e7dc;
        }

        .quantity-value {
          min-width: 19.08px;

          text-align: center;

          font-size: 9.54px;

          font-weight: 750;
        }

        .order-item-price {
          min-width: 68.9px;

          text-align: right;

          color: #6c4f3e;

          font-size: 10.6px;

          font-weight: 750;
        }

        .remove-item {
          width: 26.5px;

          height: 26.5px;

          border:
            1.06px solid #ead1cb;

          border-radius: 6.36px;

          background: #fff8f6;

          color: #9d3d2e;

          cursor: pointer;
        }


        /* =====================================================
           ORDER SUMMARY
           ===================================================== */

        .order-summary {
          padding: 13.78px;

          border-top:
            1.06px solid #eee3da;

          background:
            #fffdf9;
        }

        .summary-row {
          display: flex;

          justify-content:
            space-between;

          align-items: center;

          gap: 12.72px;

          margin-bottom: 8.48px;

          color: #806e63;

          font-size: 9.54px;
        }

        .summary-row strong {
          color: #4a372d;

          font-size: 10.6px;
        }

        .summary-row.total {
          margin-top: 11.66px;

          padding-top: 11.66px;

          border-top:
            1.06px solid #e8dbd0;

          color: #5b4335;

          font-size: 11.66px;
        }

        .summary-row.total strong {
          color: #9a470c;

          font-size: 16.96px;
        }


        /* =====================================================
           MENU
           ===================================================== */

        .menu-tools {
          display: flex;

          gap: 7.42px;

          padding: 10.6px;

          border-bottom:
            1.06px solid #eee3da;
        }

        .menu-search {
          height: 38.16px;

          flex: 1;

          border:
            1.06px solid #e1d0c1;

          border-radius: 8.48px;

          padding: 0 10.6px;

          background: #fffdf9;

          outline: none;

          font-size: 10.6px;
        }

        .menu-category {
          height: 38.16px;

          max-width: 137.8px;

          border:
            1.06px solid #e1d0c1;

          border-radius: 8.48px;

          padding: 0 8.48px;

          background: #fffdf9;

          outline: none;

          color: #654b3c;

          font-size: 9.54px;
        }

        .draft-order-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12.72px;
          margin: 14.84px 0 10.6px;
          padding: 12.72px 14.84px;
          border: 1.06px solid #e4d5c8;
          border-radius: 10.6px;
          background: #f8eee5;
          color: #49372d;
        }

        .draft-order-bar > div:first-child {
          display: flex;
          flex-direction: column;
          gap: 3.18px;
        }

        .draft-order-bar strong {
          font-size: 11.66px;
        }

        .draft-order-bar span {
          color: #95857b;
          font-size: 9.54px;
        }

        .draft-order-total {
          color: #8d4515;
          font-size: 13.78px;
          font-weight: 800;
        }

        .menu-list {
          display: grid;

          grid-template-columns:
            1fr 1fr;

          gap: 7.42px;

          padding: 10.6px;

          max-height: 445.2px;

          overflow-y: auto;
        }

        .menu-item {
          display: flex;

          flex-direction:
            column;

          justify-content:
            space-between;

          gap: 8.48px;

          min-height: 111.3px;

          padding: 10.6px;

          border:
            1.06px solid #eee3da;

          border-radius: 9.54px;

          background: #fffdf9;
        }

        .menu-item:hover {
          border-color:
            #d8bba6;

          background:
            #fffaf5;
        }

        .menu-item-category {
          color: #a95112;

          font-size: 7.42px;

          font-weight: 800;

          text-transform:
            uppercase;

          letter-spacing: .6px;
        }

        .menu-item-name {
          margin-top: 3.18px;

          color: #49372d;

          font-size: 10.6px;

          font-weight: 800;
        }

        .menu-item-description {
          margin-top: 3.18px;

          color: #9b8a80;

          font-size: 7.42px;

          line-height: 1.35;
        }

        .menu-item-bottom {
          display: flex;

          align-items: center;

          justify-content:
            space-between;

          gap: 6.36px;
        }

        .menu-item-price {
          color: #8e481a;

          font-size: 10.6px;

          font-weight: 800;
        }

        .add-menu-item {
          height: 28.62px;

          padding: 0 9.54px;

          border:
            1.06px solid #dcbda6;

          border-radius: 7.42px;

          background: #f9eee5;

          color: #8e481a;

          cursor: pointer;

          font-size: 8.48px;

          font-weight: 750;
        }

        .add-menu-item:hover {
          background:
            #f2dfcf;
        }


        /* =====================================================
           ORDER TOOLBAR
           ===================================================== */

        .order-toolbar {
          display: flex;

          flex-wrap: wrap;

          gap: 7.42px;

          padding: 10.6px 13.78px;

          border-bottom:
            1.06px solid #eee3da;

          background:
            #fffdf9;
        }

        .order-toolbar button {
          height: 32.86px;

          padding: 0 10.6px;

          border:
            1.06px solid #e2d2c4;

          border-radius: 7.42px;

          background: #fffaf5;

          color: #735b4d;

          cursor: pointer;

          font-size: 8.48px;

          font-weight: 750;
        }

        .order-toolbar button:hover {
          background:
            #f5e8dd;
        }


        /* =====================================================
           CHECKBOX / SELECTION
           ===================================================== */

        .merge-list {
          display: grid;

          gap: 7.42px;

          margin-top: 19.08px;
        }

        .merge-option {
          display: flex;

          align-items: center;

          gap: 10.6px;

          padding: 11.66px;

          border:
            1.06px solid #eaded4;

          border-radius: 9.54px;

          background: #fffaf6;

          cursor: pointer;
        }

        .merge-option:hover {
          background:
            #f9eee6;
        }

        .merge-option input {
          accent-color:
            #a84d0d;
        }

        .merge-option-info {
          flex: 1;
        }

        .merge-option-name {
          font-size: 10.6px;

          font-weight: 800;
        }

        .merge-option-meta {
          margin-top: 3.18px;

          color: #99887e;

          font-size: 8.48px;
        }


        /* =====================================================
           SPLIT BILL
           ===================================================== */

        .split-preview {
          display: grid;

          grid-template-columns:
            repeat(3, 1fr);

          gap: 8.48px;

          margin-top: 21.2px;
        }

        .split-box {
          padding: 13.78px;

          border:
            1.06px solid #eaded4;

          border-radius: 9.54px;

          background:
            #fffaf6;

          text-align: center;
        }

        .split-box span {
          display: block;

          color: #99887e;

          font-size: 8.48px;

          text-transform:
            uppercase;

          margin-bottom: 5.3px;
        }

        .split-box strong {
          color: #49372d;

          font-size: 15.9px;
        }


        /* =====================================================
           PAYMENT
           ===================================================== */

        .payment-total {
          padding: 19.08px;

          margin-top: 21.2px;

          border:
            1.06px solid #e8d6c7;

          border-radius: 12.72px;

          background:
            #fbf1e7;

          text-align: center;
        }

        .payment-total span {
          display: block;

          color: #957b6d;

          font-size: 8.48px;

          text-transform:
            uppercase;

          letter-spacing: .7px;
        }

        .payment-total strong {
          display: block;

          margin-top: 5.3px;

          color: #92460e;

          font-size: 28.62px;

          font-weight: 850;
        }

        .payment-methods {
          display: grid;

          grid-template-columns:
            repeat(3, 1fr);

          gap: 8.48px;

          margin-top: 16.96px;
        }

        .payment-method {
          min-height: 63.6px;

          border:
            1.06px solid #e2d2c4;

          border-radius: 9.54px;

          background: #fffaf6;

          color: #735b4d;

          cursor: pointer;

          font-size: 9.54px;

          font-weight: 750;
        }

        .payment-method.active {
          border-color:
            #b96836;

          background:
            #f4e0d0;

          color:
            #8f430c;
        }


        /* =====================================================
           RESERVATION DETAILS
           ===================================================== */

        .reservation-banner {
          display: flex;

          align-items: center;

          gap: 11.66px;

          margin-top: 21.2px;

          padding: 12.72px;

          border:
            1.06px solid #e4d8ef;

          border-radius: 10.6px;

          background:
            #f4f0fa;
        }

        .reservation-icon {
          width: 36.04px;

          height: 36.04px;

          flex: 0 0 36.04px;

          display: grid;

          place-items: center;

          border-radius: 9.54px;

          background:
            #e7e0f2;

          color:
            #665691;

          font-size: 14.84px;
        }

        .reservation-banner strong {
          display: block;

          color:
            #665691;

          font-size: 10.6px;
        }

        .reservation-banner span {
          display: block;

          margin-top: 3.18px;

          color:
            #8b7b9e;

          font-size: 8.48px;
        }


        /* =====================================================
           CONFIRMATION
           ===================================================== */

        .confirm-icon {
          width: 50.88px;

          height: 50.88px;

          display: grid;

          place-items: center;

          margin: 3.18px auto 16.96px;

          border-radius: 14.84px;

          background: #111111;

          color: #ffffff;

          font-size: 23.32px;

          font-weight: 800;
        }

        .confirm-content {
          text-align: center;
        }

        .confirm-content h2 {
          margin-top: 0;
        }

        .confirm-content p {
          margin: 8.48px auto 0;

          max-width: 413.4px;

          color: #96867c;

          font-size: 10.6px;

          line-height: 1.5;
        }


        /* =====================================================
           TOAST / NOTICE
           ===================================================== */

        .inline-notice {
          display: flex;

          align-items: center;

          gap: 8.48px;

          padding: 9.54px 10.6px;

          border:
            1.06px solid #eaded4;

          border-radius: 8.48px;

          background:
            #fffaf6;

          color: #806e63;

          font-size: 8.48px;
        }


        /* =====================================================
           RESPONSIVE
           ===================================================== */

        @media (max-width: 1272px) {
          .summary-grid {
            grid-template-columns:
              repeat(3, 1fr);
          }

          .table-grid {
            grid-template-columns:
              repeat(3, 1fr);
          }

          .order-layout {
            grid-template-columns:
              1fr;
          }
        }


        @media (max-width: 954px) {
          .tables-page {
            padding:
              26.5px 21.2px;
          }

          .table-grid {
            grid-template-columns:
              repeat(2, 1fr);
          }

          .controls {
            flex-wrap: wrap;
          }

          .search {
            flex-basis:
              100%;
          }

          .order-layout {
            grid-template-columns:
              1fr;
          }
        }


        @media (max-width: 689px) {
          .tables-page {
            padding:
              21.2px 14.84px;
          }

          .tables-header {
            flex-direction:
              column;

            align-items:
              flex-start;
          }

          .tables-header h1 {
            font-size: 31.8px;
          }

          .summary-grid {
            grid-template-columns:
              repeat(2, 1fr);
          }

          .table-grid {
            grid-template-columns:
              1fr;
          }

          .section-head {
            flex-direction:
              column;

            align-items:
              flex-start;

            gap: 12.72px;
          }

          .section-head-right {
            width: 100%;

            justify-content:
              space-between;
          }

          .details {
            grid-template-columns:
              1fr;
          }

          .detail.full {
            grid-column:
              auto;
          }

          .actions {
            grid-template-columns:
              1fr;
          }

          .form-grid {
            grid-template-columns:
              1fr;
          }

          .form label.full {
            grid-column:
              auto;
          }

          .payment-methods {
            grid-template-columns:
              1fr;
          }

          .split-preview {
            grid-template-columns:
              1fr;
          }

          .menu-list {
            grid-template-columns:
              1fr;
          }
        }

        .tables-modal-portal-root {
          background: transparent !important;
        }

        /* =====================================================
           FINAL REFERENCE THEME OVERRIDES
           ===================================================== */

        .tables-page {
          background: #f8f6f3 !important;
          color: #2f211b !important;
        }

        .tables-page h1,
        .tables-page h2,
        .tables-page h3,
        .tables-page strong {
          color: #2f211b;
        }

        .tables-page .eyebrow,
        .tables-page .section-kicker,
        .tables-page .modal-kicker {
          color: #8a5b47 !important;
        }

        .tables-page .summary-card,
        .tables-page .table-section,
        .tables-page .table-card,
        .tables-page .order-panel,
        .tables-page .detail,
        .tables-page .order-item,
        .tables-page .order-summary,
        .tables-page .draft-order-bar {
          background: #fffdfa !important;
          border-color: #e8ddd5 !important;
          box-shadow: 0 1.06px 3.18px rgba(64, 42, 31, .04);
        }

        .tables-page .summary-card:first-child {
          border-color: #cfa27f !important;
        }

        .tables-page input,
        .tables-page select,
        .tables-page textarea,
        .tables-page .search,
        .tables-page .table-search {
          background: #fffdfa !important;
          color: #4b382e !important;
          border-color: #e3d6cc !important;
        }

        .tables-page input::placeholder,
        .tables-page textarea::placeholder {
          color: #a5968c !important;
        }

        .tables-page .submit,
        .tables-page .modal-action.primary,
        .tables-page .primary {
          background: #7b4b39 !important;
          color: #fffdfa !important;
          border-color: #7b4b39 !important;
        }

        .tables-page .submit:hover,
        .tables-page .modal-action.primary:hover,
        .tables-page .primary:hover {
          background: #673b2d !important;
        }

        .tables-page .cancel,
        .tables-page .modal-action,
        .tables-page .order-toolbar button,
        .tables-page .quantity-control button {
          background: #fffdfa !important;
          color: #62483b !important;
          border-color: #dfd0c5 !important;
        }

        .tables-page .cancel:hover,
        .tables-page .modal-action:hover,
        .tables-page .order-toolbar button:hover,
        .tables-page .quantity-control button:hover {
          background: #f5eee8 !important;
          border-color: #cdb6a7 !important;
        }

        .tables-page .table-card {
          color: #34251e;
        }

        .tables-page .table-card:hover {
          box-shadow: 0 5.3px 16.96px rgba(70, 45, 33, .08);
        }

        .tables-page .table-card.available {
          border-color: #61b88b !important;
        }

        .tables-page .table-card.occupied {
          border-color: #79a9df !important;
        }

        .tables-page .table-card.billing {
          border-color: #b58ad2 !important;
        }

        .tables-page .table-card.cleaning {
          border-color: #69b8bb !important;
        }

        .tables-page .table-card.out-of-service {
          border-color: #aaa7a4 !important;
        }

        .tables-page .order-panel-head,
        .tables-page .order-summary {
          border-color: #e8ddd5 !important;
        }

        .tables-page .order-item {
          background: #fffdfa !important;
        }

        .tables-page .draft-order-bar {
          background: #f7f0ea !important;
        }

        .tables-page .overlay {
          background: rgba(49, 34, 27, .32) !important;
          backdrop-filter: blur(3.18px);
        }

        .tables-page .modal {
          background: #fffdfa !important;
          border-color: #e4d8cf !important;
          box-shadow: 0 23.32px 63.6px rgba(52, 35, 26, .18) !important;
        }

        .tables-page .close {
          background: #f4ece6 !important;
          color: #725446 !important;
        }

        .tables-page .close:hover {
          background: #eaded5 !important;
        }

        .tables-page .inline-notice {
          background: #fbf5ef !important;
          border-color: #eaded4 !important;
          color: #7b685d !important;
        }

      `}</style>

      {/* =====================================================
          PART 2 CONTINUES HERE
          ===================================================== */}
            {/* =====================================================
          PART 2 — PAGE UI + MODALS
          ===================================================== */}

      <div className="tables-page">
        {/* =====================================================
            HEADER
            ===================================================== */}
        <div className="tables-header">
          <div className="tables-header-left">
            <div className="eyebrow">
              RESTAURANT FLOOR MANAGEMENT
            </div>

            <h1>Tables</h1>

            <p>
              Manage tables, guests, orders, reservations and
              payments from one place.
            </p>

            <div className="header-meta">
              <span className="header-meta-item">
                <span className="header-meta-dot" />
                Live floor status
              </span>

              <span className="header-meta-item">
                •
              </span>

              <span className="header-meta-item">
                {tables.length} tables
              </span>

              <span className="header-meta-item">
                •
              </span>

              <span className="header-meta-item">
                {totalCapacity} seats
              </span>
            </div>
          </div>

          <button
            className="primary-btn"
            onClick={openAddTable}
          >
            + Add Table
          </button>
        </div>

        {/* =====================================================
            SUMMARY CARDS
            ===================================================== */}
        <div className="summary-grid">
          <button
            className={`summary ${
              statusFilter === "ALL"
                ? "active"
                : ""
            }`}
            onClick={() => {
              setStatusFilter("ALL");
              setAreaFilter("All Areas");
            }}
          >
            <span className="summary-label">
              <span className="dot gray" />
              Total Tables
            </span>

            <strong className="summary-number">
              {tables.length}
            </strong>

            <span className="summary-sub">
              All floor tables
            </span>
          </button>

          <button
            className={`summary ${
              statusFilter === "AVAILABLE"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setStatusFilter("AVAILABLE")
            }
          >
            <span className="summary-label">
              <span className="dot green" />
              Available
            </span>

            <strong className="summary-number">
              {count("AVAILABLE")}
            </strong>

            <span className="summary-sub">
              Ready for guests
            </span>
          </button>

          <button
            className={`summary ${
              statusFilter === "OCCUPIED"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setStatusFilter("OCCUPIED")
            }
          >
            <span className="summary-label">
              <span className="dot orange" />
              Occupied
            </span>

            <strong className="summary-number">
              {count("OCCUPIED")}
            </strong>

            <span className="summary-sub">
              Guests dining
            </span>
          </button>

          <button
            className={`summary ${
              statusFilter === "RESERVED"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setStatusFilter("RESERVED")
            }
          >
            <span className="summary-label">
              <span className="dot purple" />
              Reserved
            </span>

            <strong className="summary-number">
              {count("RESERVED")}
            </strong>

            <span className="summary-sub">
              Upcoming bookings
            </span>
          </button>

          <button
            className={`summary ${
              statusFilter === "BILLING"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setStatusFilter("BILLING")
            }
          >
            <span className="summary-label">
              <span className="dot yellow" />
              Billing
            </span>

            <strong className="summary-number">
              {count("BILLING")}
            </strong>

            <span className="summary-sub">
              Payment pending
            </span>
          </button>

          <button
            className="summary"
            onClick={() =>
              setStatusFilter("CLEANING")
            }
          >
            <span className="summary-label">
              <span className="dot blue" />
              Occupancy
            </span>

            <strong className="summary-number">
              {occupancyPercent}%
            </strong>

            <span className="summary-sub">
              Current floor occupancy
            </span>
          </button>
        </div>

        {/* =====================================================
            SEARCH / FILTER CONTROLS
            ===================================================== */}
        <div className="controls">
          <div className="search">
            <span className="search-icon">
              ⌕
            </span>

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search table, guest, area or status..."
            />
          </div>

          <select
            className="select"
            value={areaFilter}
            onChange={(event) =>
              setAreaFilter(event.target.value)
            }
          >
            {areas.map((item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}
          </select>

          <button
            className="reset"
            onClick={resetFilters}
          >
            Reset
            {activeFilterCount > 0 && (
              <span className="reset-count">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* =====================================================
            STATUS FILTERS
            ===================================================== */}
        <div className="filters">
          {(
            [
              "ALL",
              "AVAILABLE",
              "OCCUPIED",
              "RESERVED",
              "BILLING",
              "CLEANING",
              "OUT_OF_SERVICE",
            ] as const
          ).map((status) => {
            const filterCount =
              status === "ALL"
                ? tables.length
                : count(status);

            return (
              <button
                key={status}
                className={`filter ${
                  statusFilter === status
                    ? "active"
                    : ""
                }`}
                onClick={() =>
                  setStatusFilter(status)
                }
              >
                {status === "ALL"
                  ? "All"
                  : statusName[status]}

                <span className="filter-count">
                  {filterCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* =====================================================
            FLOOR STATUS
            ===================================================== */}
        <div className="status-bar">
          <div className="status-bar-left">
            <span className="live-indicator" />

            <span className="status-bar-text">
              Floor status is updating live
            </span>
          </div>

          <span className="status-bar-time">
            {formatDateTime(currentTime)}
          </span>
        </div>

        {/* =====================================================
            SECTION HEADER
            ===================================================== */}
        <div className="section-head">
          <div>
            <h2>
              Floor tables
            </h2>

            <p>
              Select a table to view details or perform
              an action.
            </p>
          </div>

          <div className="section-head-right">
            <div className="legend">
              <span>
                <span className="dot green" />
                Available
              </span>

              <span>
                <span className="dot orange" />
                Occupied
              </span>

              <span>
                <span className="dot purple" />
                Reserved
              </span>

              <span>
                <span className="dot yellow" />
                Billing
              </span>

              <span>
                <span className="dot blue" />
                Cleaning
              </span>
            </div>

            <span className="section-stat">
              Showing {filteredTables.length} of{" "}
              {tables.length}
            </span>
          </div>
        </div>

        {/* =====================================================
            TABLE GRID
            ===================================================== */}
        <div className="table-grid">
          {filteredTables.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">
                ⌕
              </div>

              <h3>
                No tables found
              </h3>

              <p>
                Try changing your search or filters.
              </p>

              <button
                className="secondary-btn"
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredTables.map((table) => {
              const reservation =
                getReservationForTable(
                  table.id
                );

              const order =
                getOrderForTable(
                  table.id
                );

              const isSelected =
                selected?.id === table.id;

              return (
                <div
                  key={table.id}
                  className={`${tableCardClass(
                    table
                  )} ${
                    isSelected
                      ? "selected-card"
                      : ""
                  }`}
                  onClick={() =>
                    selectTable(table)
                  }
                >
                  {/* CARD TOP */}
                  <div className="card-top">
                    <div>
                      <div className="table-name">
                        {table.name}
                      </div>

                      <div className="table-area">
                        {table.area}
                      </div>
                    </div>

                    <span
                      className={`status ${statusClass(
                        table.status
                      )}`}
                    >
                      {statusName[
                        table.status
                      ]}
                    </span>
                  </div>

                  {/* TABLE VISUAL */}
                  <div className="table-visual">
                    <span className="chair top" />

                    <span className="chair bottom" />

                    <span className="chair left" />

                    <span className="chair right" />

                    <div
                      className={tableShapeClass(
                        table.capacity
                      )}
                    >
                      {table.capacity}
                    </div>
                  </div>

                  {/* CARD INFO */}
                  <div className="info">
                    <div>
                      <small>
                        Capacity
                      </small>

                      <strong>
                        {table.capacity} seats
                      </strong>
                    </div>

                    <div>
                      <small>
                        Area
                      </small>

                      <strong>
                        {table.area}
                      </strong>
                    </div>
                  </div>

                  {/* GUEST */}
                  {table.guest && (
                    <div className="guest">
                      <div className="avatar">
                        {getInitials(
                          table.guest
                        )}
                      </div>

                      <div className="guest-info">
                        <small>
                          Current guest
                        </small>

                        <strong>
                          {table.guest}
                        </strong>
                      </div>

                      <div className="guest-time">
                        {table.guestCount || 0}{" "}
                        guests
                      </div>
                    </div>
                  )}

                  {/* RESERVATION */}
                  {table.status ===
                    "RESERVED" &&
                    reservation && (
                      <div className="guest">
                        <div className="avatar">
                          {getInitials(
                            reservation.guestName
                          )}
                        </div>

                        <div className="guest-info">
                          <small>
                            Reservation
                          </small>

                          <strong>
                            {
                              reservation.guestName
                            }
                          </strong>
                        </div>

                        <div className="guest-time">
                          {reservation.time}
                        </div>
                      </div>
                    )}

                  {/* BILL */}
                  {typeof table.bill ===
                    "number" && (
                    <div className="bill">
                      <span>
                        Current bill
                      </span>

                      <strong>
                        ₹
                        {table.bill.toLocaleString(
                          "en-IN"
                        )}
                      </strong>
                    </div>
                  )}

                  {/* CARD BUTTONS */}
                  <div
                    className="card-buttons"
                    onClick={(event) =>
                      event.stopPropagation()
                    }
                  >
                    <button
                      className="view"
                      onClick={() =>
                        openTableDetails(
                          table
                        )
                      }
                    >
                      View
                    </button>

                    <button
                      className="quick-action"
                      onClick={() =>
                        action(table)
                      }
                    >
                      {actionLabel(
                        table
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <ModalPortal>
        {/* =====================================================
            DETAILS MODAL
            ===================================================== */}
        {modal === "details" &&
          selected && (
            <div
              className="overlay"
              onMouseDown={(event) => {
                if (
                  event.target ===
                  event.currentTarget
                ) {
                  closeModal();
                }
              }}
            >
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                  aria-label="Close"
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      TABLE DETAILS
                    </div>

                    <h2>
                      {selected.name}
                    </h2>

                    <div className="modal-description">
                      {currentActionDescription}
                    </div>
                  </div>

                  <div className="modal-status">
                    <span
                      className={`status ${statusClass(
                        selected.status
                      )}`}
                    >
                      {
                        statusName[
                          selected.status
                        ]
                      }
                    </span>
                  </div>
                </div>

                <div className="details">
                  <div className="detail">
                    <span>
                      Table
                    </span>

                    <strong>
                      {selected.name}
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Capacity
                    </span>

                    <strong>
                      {selected.capacity} seats
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Area
                    </span>

                    <strong>
                      {selected.area}
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Guest count
                    </span>

                    <strong>
                      {selected.guestCount ||
                        "—"}
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Guest
                    </span>

                    <strong>
                      {selected.guest ||
                        "No guest"}
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Seated at
                    </span>

                    <strong>
                      {selected.seatedAt ||
                        "—"}
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Current bill
                    </span>

                    <strong className="detail-value-large">
                      {typeof selected.bill ===
                      "number"
                        ? `₹${selected.bill.toLocaleString(
                            "en-IN"
                          )}`
                        : "—"}
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Order
                    </span>

                    <strong>
                      {selected.orderId
                        ? `#${selected.orderId}`
                        : "No active order"}
                    </strong>
                  </div>

                  {selected.note && (
                    <div className="detail full">
                      <span>
                        Note
                      </span>

                      <strong>
                        {selected.note}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="modal-divider" />

                <div className="actions">
                  {selected.status ===
                    "AVAILABLE" && (
                    <>
                      <button
                        className="modal-action primary"
                        onClick={
                          startOrderFromDetails
                        }
                      >
                        Start Order
                      </button>

                      <button
                        className="modal-action"
                        onClick={
                          reserveSelected
                        }
                      >
                        Reserve Table
                      </button>
                    </>
                  )}

                  {selected.status ===
                    "OCCUPIED" && (
                    <>
                      {(() => {
                        const tableOrder = getOrderForTable(selected.id);

                        return (
                          <>
                            <button
                              className="modal-action primary"
                              onClick={() => {
                                if (!tableOrder) {
                                  return;
                                }

                                setSelectedOrder(tableOrder);
                                setDiscountInput(String(tableOrder.discount));

                                if (tableOrder.sentToKitchen) {
                                  requestBill();
                                } else {
                                  setModal("order");
                                }
                              }}
                              disabled={!tableOrder}
                            >
                              {tableOrder?.sentToKitchen
                                ? "Request Bill"
                                : "View Order"}
                            </button>

                            <button
                              className="modal-action"
                              onClick={
                                transferFromDetails
                              }
                            >
                              Transfer Table
                            </button>

                            <button
                              className="modal-action"
                              onClick={
                                mergeFromDetails
                              }
                            >
                              Merge Tables
                            </button>

                          </>
                        );
                      })()}
                    </>
                  )}



                  {selected.status ===
                    "RESERVED" && (
                    <>
                      <button
                        className="modal-action primary"
                        onClick={() =>
                          viewTableReservation(
                            selected
                          )
                        }
                      >
                        View Reservation
                      </button>

                      <button
                        className="modal-action"
                        onClick={() =>
                          openOrder(selected)
                        }
                      >
                        Seat Guest
                      </button>

                      <button
                        className="modal-action danger"
                        onClick={() =>
                          openConfirm(
                            "cancel-reservation"
                          )
                        }
                      >
                        Cancel Reservation
                      </button>
                    </>
                  )}

                  {selected.status ===
                    "CLEANING" && (
                    <button
                      className="modal-action primary"
                      onClick={() =>
                        completeCleaning(
                          selected
                        )
                      }
                    >
                      Mark Available
                    </button>
                  )}

                  {selected.status ===
                    "OUT_OF_SERVICE" && (
                    <button
                      className="modal-action primary"
                      onClick={() =>
                        openConfirm(
                          "activate"
                        )
                      }
                    >
                      Activate Table
                    </button>
                  )}

                  {canEditTable(
                    selected
                  ) && (
                    <button
                      className="modal-action"
                      onClick={
                        editSelectedTable
                      }
                    >
                      Edit Table
                    </button>
                  )}

                  {selected.status !==
                    "OUT_OF_SERVICE" &&
                    selected.status !==
                      "OCCUPIED" &&
                    selected.status !==
                      "BILLING" && (
                      <button
                        className="modal-action"
                        onClick={() =>
                          openConfirm(
                            "out-of-service"
                          )
                        }
                      >
                        Out of Service
                      </button>
                    )}

                  {canDeleteTable(
                    selected
                  ) && (
                    <button
                      className="modal-action danger"
                      onClick={() =>
                        openConfirm(
                          "delete"
                        )
                      }
                    >
                      Delete Table
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            ADD / EDIT TABLE MODAL
            ===================================================== */}
        {(modal === "add" ||
          modal === "edit") && (
          <div className="overlay">
            <div className="modal">
              <button
                className="close"
                onClick={closeModal}
              >
                ×
              </button>

              <div className="modal-head">
                <div>
                  <div className="modal-kicker">
                    TABLE SETUP
                  </div>

                  <h2>
                    {modal === "add"
                      ? "Add Table"
                      : "Edit Table"}
                  </h2>

                  <div className="modal-description">
                    Configure the table capacity,
                    area and internal note.
                  </div>
                </div>
              </div>

              <div className="form">
                <div className="form-grid">
                  <label>
                    Capacity
                    <input
                      type="number"
                      min="1"
                      value={capacity}
                      onChange={(event) =>
                        setCapacity(
                          event.target.value
                        )
                      }
                      placeholder="e.g. 4"
                    />
                  </label>

                  <label>
                    Area
                    <select
                      value={area}
                      onChange={(event) =>
                        setArea(
                          event.target.value
                        )
                      }
                    >
                      {tableAreas.map(
                        (item) => (
                          <option
                            key={item}
                            value={item}
                          >
                            {item}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  <label className="full">
                    Note
                    <textarea
                      value={note}
                      onChange={(event) =>
                        setNote(
                          event.target.value
                        )
                      }
                      placeholder="Optional table note..."
                    />
                  </label>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  className="cancel"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  className="submit"
                  onClick={
                    modal === "add"
                      ? addTable
                      : editTable
                  }
                >
                  {modal === "add"
                    ? "Add Table"
                    : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================
            RESERVE TABLE MODAL
            ===================================================== */}
        {modal === "reserve" &&
          selected && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      RESERVATION
                    </div>

                    <h2>
                      Reserve{" "}
                      {selected.name}
                    </h2>

                    <div className="modal-description">
                      Add the guest and reservation
                      details.
                    </div>
                  </div>
                </div>

                <div className="form">
                  <div className="form-grid">
                    <label>
                      Guest name
                      <input
                        value={guest}
                        onChange={(event) =>
                          setGuest(
                            event.target.value
                          )
                        }
                        placeholder="Guest name"
                      />
                    </label>

                    <label>
                      Guest count
                      <input
                        type="number"
                        min="1"
                        max={selected.capacity}
                        value={guestCount}
                        onChange={(event) =>
                          setGuestCount(
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Date
                      <input
                        type="date"
                        value={
                          reservationDate
                        }
                        onChange={(event) =>
                          setReservationDate(
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Time
                      <input
                        type="time"
                        value={
                          reservationTime
                        }
                        onChange={(event) =>
                          setReservationTime(
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label className="full">
                      Phone
                      <input
                        value={
                          reservationPhone
                        }
                        onChange={(event) =>
                          setReservationPhone(
                            event.target.value
                          )
                        }
                        placeholder="Phone number"
                      />
                    </label>

                    <label className="full">
                      Notes
                      <textarea
                        value={
                          reservationNotes
                        }
                        onChange={(event) =>
                          setReservationNotes(
                            event.target.value
                          )
                        }
                        placeholder="Reservation notes..."
                      />
                    </label>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    className="submit"
                    onClick={reserveTable}
                  >
                    Confirm Reservation
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            START ORDER MODAL
            ===================================================== */}
        {modal === "start-order" &&
          selected && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      NEW ORDER
                    </div>

                    <h2>
                      Start Order
                    </h2>

                    <div className="modal-description">
                      Seat the guest and begin the
                      table order.
                    </div>
                  </div>
                </div>

                <div className="form">
                  <div className="form-grid">
                    <label>
                      Guest name
                      <input
                        value={guest}
                        onChange={(event) =>
                          setGuest(
                            event.target.value
                          )
                        }
                        placeholder="Guest name"
                      />
                    </label>

                    <label>
                      Guest count
                      <input
                        type="number"
                        min="1"
                        max={selected.capacity}
                        maxLength={25}
                        value={guestCount}
                        onChange={(event) =>
                          setGuestCount(
                            event.target.value.slice(0, 25)
                          )
                        }
                      />

                      <span className="form-help">
                        Maximum 25 characters • Capacity: {selected.capacity}
                      </span>

                      <span className="form-help">
                        Maximum capacity:{" "}
                        {selected.capacity}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    className="submit"
                    onClick={startOrder}
                  >
                    Start Order
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            ORDER MODAL
            ===================================================== */}
        {modal === "order" &&
          selected &&
          selectedOrder && (
            <div className="overlay">
              <div className="modal wide">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      {selectedOrder.status === "BILL_REQUESTED"
                        ? "BILL / INVOICE"
                        : "TABLE ORDER"}
                    </div>

                    <h2>
                      {selectedOrder.status === "BILL_REQUESTED"
                        ? "Bill / Invoice"
                        : <>Order #{selectedOrder.id}</>}
                    </h2>

                    <div className="modal-description">
                      {selected.name} •{" "}
                      {selectedOrder.guestName} •{" "}
                      {
                        selectedOrder.guestCount
                      }{" "}
                      guests
                    </div>
                  </div>

                  <div className="modal-status">
                    <span className="status">
                      {
                        orderStatusName[
                          selectedOrder.status
                        ]
                      }
                    </span>
                  </div>
                </div>

                <div className="order-layout">
                  {/* ORDER ITEMS */}
                  <div className="order-panel">
                    <div className="order-panel-head">
                      <div>
                        <div className="order-panel-title">
                          Order items
                        </div>

                        <div className="order-panel-subtitle">
                          Add items and adjust
                          quantities.
                        </div>
                      </div>

                      <button
                        className="secondary-btn"
                        onClick={openAddItem}
                      >
                        + Add Item
                      </button>
                    </div>

                    <div className="order-items">
                      {selectedOrder.items.length ===
                      0 ? (
                        <div className="empty">
                          <div className="empty-icon">
                            +
                          </div>

                          <h3>
                            No items
                          </h3>

                          <p>
                            Add food items to
                            this order.
                          </p>

                          <button
                            className="secondary-btn"
                            onClick={
                              openAddItem
                            }
                          >
                            Add Item
                          </button>
                        </div>
                      ) : (
                        selectedOrder.items.map(
                          (item) => (
                            <div
                              key={item.id}
                              className="order-item"
                            >
                              <div>
                                <div className="order-item-name">
                                  {item.name}
                                </div>

                                {item.customization && (
                                  <div className="order-item-customization">
                                    {
                                      item.customization
                                    }
                                  </div>
                                )}
                              </div>

                              <div className="quantity-control">
                                <button
                                  onClick={() =>
                                    changeItemQuantity(
                                      item.id,
                                      -1
                                    )
                                  }
                                  disabled={
                                    item.qty <= 1
                                  }
                                >
                                  −
                                </button>

                                <span className="quantity-value">
                                  {item.qty}
                                </span>

                                <button
                                  onClick={() =>
                                    changeItemQuantity(
                                      item.id,
                                      1
                                    )
                                  }
                                >
                                  +
                                </button>
                              </div>

                              <div className="order-item-price">
                                ₹
                                {(
                                  item.price *
                                  item.qty
                                ).toLocaleString(
                                  "en-IN"
                                )}
                              </div>

                              <button
                                className="remove-item"
                                onClick={() =>
                                  removeOrderItem(
                                    item.id
                                  )
                                }
                                title="Remove item"
                              >
                                ×
                              </button>
                            </div>
                          )
                        )
                      )}
                    </div>

                    <div className="order-summary">
                      <div className="summary-row">
                        <span>
                          Subtotal
                        </span>

                        <strong>
                          ₹
                          {selectedOrderTotals.subtotal.toLocaleString(
                            "en-IN"
                          )}
                        </strong>
                      </div>

                      <div className="summary-row">
                        <span>
                          Discount
                        </span>

                        <strong>
                          - ₹
                          {selectedOrderTotals.discount.toLocaleString(
                            "en-IN"
                          )}
                        </strong>
                      </div>

                      <div className="summary-row">
                        <span>
                          Tax (
                          {
                            selectedOrder.taxRate
                          }
                          %)
                        </span>

                        <strong>
                          ₹
                          {selectedOrderTotals.tax.toLocaleString(
                            "en-IN"
                          )}
                        </strong>
                      </div>

                      <div className="summary-row total">
                        <span>
                          Payable Total
                        </span>

                        <strong>
                          ₹
                          {selectedOrderTotals.total.toLocaleString(
                            "en-IN"
                          )}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* ORDER SIDE PANEL */}
                  <div className="order-panel">
                    <div className="order-panel-head">
                      <div>
                        <div className="order-panel-title">
                          Order controls
                        </div>

                        <div className="order-panel-subtitle">
                          Update discount and
                          order status.
                        </div>
                      </div>
                    </div>

                    <div className="form">
                      <label>
                        Discount
                        <input
                          type="number"
                          min="0"
                          value={
                            discountInput
                          }
                          onChange={(event) => {
                            const value = event.target.value;
                            setDiscountInput(value);

                            if (selectedOrder) {
                              const discount = Math.max(0, Number(value) || 0);
                              const updatedOrder: Order = {
                                ...selectedOrder,
                                discount,
                                updatedAt: new Date().toISOString(),
                              };

                              setSelectedOrder(updatedOrder);
                              setOrders((previous) =>
                                previous.map((order) =>
                                  order.id === updatedOrder.id
                                    ? updatedOrder
                                    : order
                                )
                              );

                              const totals = calculateOrderTotals(updatedOrder);
                              updateTable(updatedOrder.tableId, {
                                bill: totals.total,
                              });
                            }
                          }}
                        />
                      </label>

                      {selectedOrder.status === "OPEN" && !selectedOrder.sentToKitchen ? (
                        <button
                          className="submit"
                          style={{
                            height: "41px",
                            borderRadius: "9px",
                            cursor: selectedOrder.items.length > 0 ? "pointer" : "not-allowed",
                            fontWeight: 700,
                            fontSize: "10px",
                            opacity: selectedOrder.items.length > 0 ? 1 : 0.55,
                          }}
                          onClick={() => openConfirm("send-to-kitchen")}
                          disabled={selectedOrder.items.length === 0}
                        >
                          Send to Kitchen
                        </button>
                      ) : selectedOrder.status === "OPEN" && selectedOrder.sentToKitchen ? (
                        <button
                          className="submit"
                          style={{
                            height: "41px",
                            borderRadius: "9px",
                            cursor: "pointer",
                            fontWeight: 700,
                            fontSize: "10px",
                          }}
                          onClick={() => requestBill()}
                        >
                          Request Bill
                        </button>
                      ) : null}
                    </div>

                    <div className="order-toolbar">
                      {selectedOrder.status === "OPEN" && !selectedOrder.sentToKitchen && (
                        <>
                          <button
                            onClick={
                              openAddItem
                            }
                          >
                            + Add Food Items
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            ADD ITEM MODAL
            ===================================================== */}
        {modal === "add-item" &&
          selectedOrder && (
            <div className="overlay">
              <div className="modal wide">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      MENU
                    </div>

                    <h2>
                      Add Food Items
                    </h2>

                    <div className="modal-description">
                      Select all required items, adjust quantities, then confirm.
                      Your order will not change until you click Confirm Items.
                    </div>
                  </div>
                </div>

                <div className="menu-tools">
                  <input
                    className="menu-search"
                    value={menuSearch}
                    onChange={(event) =>
                      setMenuSearch(
                        event.target.value
                      )
                    }
                    placeholder="Search menu..."
                  />

                  <select
                    className="menu-category"
                    value={menuCategory}
                    onChange={(event) =>
                      setMenuCategory(
                        event.target.value
                      )
                    }
                  >
                    {menuCategories.map(
                      (category) => (
                        <option
                          key={category}
                          value={category}
                        >
                          {category}
                        </option>
                      )
                    )}
                  </select>
                  <button
                    className="add-menu-item"
                    onClick={openAddMenuItem}
                    type="button"
                  >
                    + Add Menu Item
                  </button>
                </div>

                <div className="menu-list">
                  {filteredMenuItems.map(
                    (item) => (
                      <div
                        key={item.id}
                        className="menu-item"
                      >
                        <div>
                          <div className="menu-item-category">
                            {item.category}
                          </div>

                          <div className="menu-item-name">
                            {item.name}
                          </div>

                          <div className="menu-item-description">
                            {
                              item.description
                            }
                          </div>
                        </div>

                        <div className="menu-item-bottom">
                          <span className="menu-item-price">
                            ₹
                            {item.price.toLocaleString(
                              "en-IN"
                            )}
                          </span>

                          <button
                            className="add-menu-item"
                            onClick={() =>
                              addItemToOrder(
                                item
                              )
                            }
                          >
                            Select
                          </button>
                        </div>
                      </div>
                    )
                  )}

                  {filteredMenuItems.length ===
                    0 && (
                    <div className="empty">
                      <div className="empty-icon">
                        ⌕
                      </div>

                      <h3>
                        No menu items found
                      </h3>

                      <p>
                        Try another search or
                        category.
                      </p>
                    </div>
                  )}
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={() => setModal("order")}
                    type="button"
                  >
                    Back
                  </button>

                  <button
                    className="submit"
                    onClick={confirmItems}
                    type="button"
                  >
                    Confirm Items
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            ADD MENU ITEM MODAL
            ===================================================== */}
        {modal === "add-menu-item" && (
          <div className="overlay">
            <div className="modal">
              <button
                className="close"
                onClick={closeModal}
              >
                ×
              </button>

              <div className="modal-head">
                <div>
                  <div className="modal-kicker">
                    MENU
                  </div>

                  <h2>
                    Add Menu Item
                  </h2>

                  <div className="modal-description">
                    Add a new item and its price manually.
                  </div>
                </div>
              </div>

              <div className="form">
                <label>
                  Item Name
                  <input
                    type="text"
                    value={newMenuItemName}
                    onChange={(event) =>
                      setNewMenuItemName(event.target.value)
                    }
                    placeholder="Enter item name"
                    autoFocus
                  />
                </label>

                <label>
                  Price
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={newMenuItemPrice}
                    onChange={(event) =>
                      setNewMenuItemPrice(event.target.value)
                    }
                    placeholder="Enter price"
                  />
                </label>

                <button
                  className="submit"
                  onClick={addMenuItemManually}
                  type="button"
                  disabled={!newMenuItemName.trim() || Number(newMenuItemPrice) <= 0}
                >
                  Save Menu Item
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================
            TRANSFER MODAL
            ===================================================== */}
        {modal === "transfer" &&
          selected && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      TRANSFER TABLE
                    </div>

                    <h2>
                      Move{" "}
                      {selected.name}
                    </h2>

                    <div className="modal-description">
                      Select an available table
                      for the active order.
                    </div>
                  </div>
                </div>

                <div className="form">
                  <label>
                    Available table
                    <select
                      value={
                        transferTargetId
                      }
                      onChange={(event) =>
                        setTransferTargetId(
                          event.target.value
                        )
                      }
                    >
                      <option value="">
                        Select table
                      </option>

                      {availableTransferTables.map(
                        (table) => (
                          <option
                            key={table.id}
                            value={table.id}
                          >
                            {table.name} •{" "}
                            {table.capacity} seats •{" "}
                            {table.area}
                          </option>
                        )
                      )}
                    </select>
                  </label>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    className="submit"
                    onClick={
                      transferTable
                    }
                    disabled={
                      !transferTargetId
                    }
                  >
                    Transfer
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            MERGE MODAL
            ===================================================== */}
        {modal === "merge" &&
          selected && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      MERGE TABLES
                    </div>

                    <h2>
                      Merge with{" "}
                      {selected.name}
                    </h2>

                    <div className="modal-description">
                      Select one or more occupied
                      tables to combine their orders.
                    </div>
                  </div>
                </div>

                <div className="merge-list">
                  {mergeCandidates.length ===
                  0 ? (
                    <div className="inline-notice">
                      No other occupied tables are
                      available for merging.
                    </div>
                  ) : (
                    mergeCandidates.map(
                      (table) => (
                        <label
                          key={table.id}
                          className="merge-option"
                        >
                          <input
                            type="checkbox"
                            checked={mergeTableIds.includes(
                              table.id
                            )}
                            onChange={() =>
                              toggleMergeTable(
                                table.id
                              )
                            }
                          />

                          <div className="merge-option-info">
                            <div className="merge-option-name">
                              {table.name}
                            </div>

                            <div className="merge-option-meta">
                              {table.guest ||
                                "Guest"}{" "}
                              •{" "}
                              {table.guestCount ||
                                0}{" "}
                              guests • ₹
                              {(
                                table.bill ||
                                0
                              ).toLocaleString(
                                "en-IN"
                              )}
                            </div>
                          </div>
                        </label>
                      )
                    )
                  )}
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    className="submit"
                    onClick={mergeTables}
                    disabled={
                      mergeTableIds.length ===
                      0
                    }
                  >
                    Merge Tables
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            SPLIT BILL MODAL
            ===================================================== */}
        {modal === "split-bill" &&
          selectedOrder && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      SPLIT BILL
                    </div>

                    <h2>
                      Split Order #
                      {selectedOrder.id}
                    </h2>

                    <div className="modal-description">
                      Divide the final bill equally
                      between guests.
                    </div>
                  </div>
                </div>

                <div className="form">
                  <label>
                    Number of people
                    <input
                      type="number"
                      min="2"
                      value={splitCount}
                      onChange={(event) =>
                        setSplitCount(
                          event.target.value
                        )
                      }
                    />
                  </label>
                </div>

                <div className="split-preview">
                  <div className="split-box">
                    <span>
                      Total bill
                    </span>

                    <strong>
                      ₹
                      {splitBillDetails.total.toLocaleString(
                        "en-IN"
                      )}
                    </strong>
                  </div>

                  <div className="split-box">
                    <span>
                      People
                    </span>

                    <strong>
                      {splitBillDetails.count}
                    </strong>
                  </div>

                  <div className="split-box">
                    <span>
                      Each person
                    </span>

                    <strong>
                      ₹
                      {splitBillDetails.each.toLocaleString(
                        "en-IN",
                        {
                          maximumFractionDigits: 2,
                        }
                      )}
                    </strong>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Close
                  </button>

                  <button
                    className="submit"
                    onClick={closeModal}
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            PAYMENT MODAL
            ===================================================== */}
        {modal === "payment" &&
          selectedOrder && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      PAYMENT
                    </div>

                    <h2>
                      Complete Payment
                    </h2>

                    <div className="modal-description">
                      Order #
                      {selectedOrder.id} •{" "}
                      {selectedOrder.guestName}
                    </div>
                  </div>
                </div>

                <div className="payment-total">
                  <span>
                    Amount due
                  </span>

                  <strong>
                    ₹
                    {selectedOrderTotals.total.toLocaleString(
                      "en-IN"
                    )}
                  </strong>
                </div>

                <div className="payment-methods">
                  {paymentMethods.map(
                    (method) => (
                      <button
                        key={method}
                        className={`payment-method ${
                          paymentMethod ===
                          method
                            ? "active"
                            : ""
                        }`}
                        onClick={() =>
                          setPaymentMethod(
                            method
                          )
                        }
                      >
                        {method === "CASH"
                          ? "💵 Cash"
                          : method === "CARD"
                          ? "💳 Card"
                          : "📱 UPI"}
                      </button>
                    )
                  )}
                </div>

                <div className="form">
                  <label>
                    Payment amount
                    <input
                      type="number"
                      min="0"
                      value={
                        paymentAmount
                      }
                      onChange={(event) =>
                        setPaymentAmount(
                          event.target.value
                        )
                      }
                      placeholder={String(
                        selectedOrderTotals.total
                      )}
                    />
                  </label>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    className="secondary-btn"
                    onClick={() => splitFromDetails()}
                  >
                    Split Bill
                  </button>

                  <button
                    className="submit"
                    onClick={completePayment}
                  >
                    Confirm Payment
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            PAYMENT SUCCESS MODAL
            ===================================================== */}
        {modal === "payment-success" &&
          selected &&
          selectedOrder && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="confirm-content" style={{ textAlign: "center" }}>
                  <div
                    className="confirm-icon"
                    style={{ margin: "0 auto 12px" }}
                  >
                    ✓
                  </div>

                  <div className="modal-kicker">
                    PAYMENT SUCCESSFUL
                  </div>

                  <h2>Payment Successful</h2>

                  <p>
                    Payment for Order #{selectedOrder.id} has been confirmed.
                    The table is now ready for cleaning.
                  </p>

                  <div className="payment-total">
                    <span>Amount Paid</span>
                    <strong>
                      ₹
                      {calculateOrderTotals(selectedOrder).total.toLocaleString(
                        "en-IN"
                      )}
                    </strong>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="submit"
                    onClick={closeModal}
                  >
                    Continue to Cleaning
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            RESERVATION DETAILS MODAL
            ===================================================== */}
        {modal === "reservation" &&
          selectedReservation && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="modal-head">
                  <div>
                    <div className="modal-kicker">
                      RESERVATION
                    </div>

                    <h2>
                      {
                        selectedReservation.guestName
                      }
                    </h2>

                    <div className="modal-description">
                      Reservation #
                      {
                        selectedReservation.id
                      }
                    </div>
                  </div>

                  <div className="modal-status">
                    <span className="status reserved">
                      {
                        reservationStatusName[
                          selectedReservation
                            .status
                        ]
                      }
                    </span>
                  </div>
                </div>

                <div className="reservation-banner">
                  <div className="reservation-icon">
                    ◷
                  </div>

                  <div>
                    <strong>
                      {
                        selectedReservation.date
                      }{" "}
                      at{" "}
                      {
                        selectedReservation.time
                      }
                    </strong>

                    <span>
                      Table #
                      {
                        selectedReservation
                          .tableId
                      }{" "}
                      •{" "}
                      {
                        selectedReservation
                          .guestCount
                      }{" "}
                      guests
                    </span>
                  </div>
                </div>

                <div className="details">
                  <div className="detail">
                    <span>
                      Guest
                    </span>

                    <strong>
                      {
                        selectedReservation.guestName
                      }
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Guests
                    </span>

                    <strong>
                      {
                        selectedReservation.guestCount
                      }
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Date
                    </span>

                    <strong>
                      {
                        selectedReservation.date
                      }
                    </strong>
                  </div>

                  <div className="detail">
                    <span>
                      Time
                    </span>

                    <strong>
                      {
                        selectedReservation.time
                      }
                    </strong>
                  </div>

                  <div className="detail full">
                    <span>
                      Phone
                    </span>

                    <strong>
                      {
                        selectedReservation.phone ||
                        "—"
                      }
                    </strong>
                  </div>

                  <div className="detail full">
                    <span>
                      Notes
                    </span>

                    <strong>
                      {
                        selectedReservation.notes ||
                        "—"
                      }
                    </strong>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Close
                  </button>

                  {selectedReservation.status ===
                    "CONFIRMED" && (
                    <button
                      className="danger-btn"
                      onClick={() =>
                        openConfirm(
                          "cancel-reservation"
                        )
                      }
                    >
                      Cancel Reservation
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        {/* =====================================================
            CONFIRMATION MODAL
            ===================================================== */}
        {modal === "confirm" &&
          confirmAction && (
            <div className="overlay">
              <div className="modal">
                <button
                  className="close"
                  onClick={closeModal}
                >
                  ×
                </button>

                <div className="confirm-content">
                  <div
                    className="confirm-icon"
                    style={
                      (confirmAction === "send-to-kitchen" || confirmAction === "request-bill")
                        ? {
                            width: "50px",
                            height: "50px",
                            borderRadius: "12px",
                            background: "#000000",
                            color: "#ffffff",
                            fontSize: "25px",
                            fontWeight: 900,
                          }
                        : undefined
                    }
                  >
                    {confirmAction === "send-to-kitchen" || confirmAction === "request-bill" ? "✓" : "!"}
                  </div>

                  <div className="modal-kicker">
                    CONFIRM ACTION
                  </div>

                  <h2>
                    {confirmTitle}
                  </h2>

                  <p>
                    {confirmDescription}
                  </p>
                </div>

                <div className="modal-footer">
                  <button
                    className="cancel"
                    onClick={closeModal}
                  >
                    Go Back
                  </button>

                  <button
                    className={
                      confirmAction ===
                        "delete" ||
                      confirmAction ===
                        "cancel-order" ||
                      confirmAction ===
                        "cancel-reservation"
                        ? "danger-btn"
                        : "submit"
                    }
                    onClick={
                      executeConfirmAction
                    }
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          )}
        </ModalPortal>
      </div>
    </>
  );
};

export { Tables, Tables as TableLayout };
export default Tables;