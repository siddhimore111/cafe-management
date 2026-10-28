-- V12__seed_cafe_purchase_dummy_data.sql
-- Comprehensive dummy seed data for Cafe Purchases & Orders Procurement

-- 1. Insert Cafe Suppliers
INSERT INTO cafe_suppliers (business_id, name, contact, phone, email, category, status)
VALUES 
(1, 'Blue Tokai Coffee Roasters', 'Vikram Sen', '+91 98201 45892', 'supply@bluetokai.in', 'Coffee & Beans', 'Active'),
(1, 'Amul Dairy & Creamery', 'Ramesh Patel', '+91 94251 77890', 'b2b@amul.coop', 'Dairy Products', 'Active'),
(1, 'Monin Syrups & Gourmet Purees', 'Sandeep Roy', '+91 98112 33445', 'orders@monin-india.com', 'Syrups & Flavors', 'Active'),
(1, 'Artisan Bakery & Croissant Co.', 'Ananya Deshmukh', '+91 98334 55667', 'dispatch@artisanbakery.in', 'Bakery & Pastry', 'Active'),
(1, 'EcoPack Solutions', 'Deepak Verma', '+91 97110 88990', 'accounts@ecopack.co.in', 'Packaging Supplies', 'Active'),
(1, 'La Marzocco Spares & Barista Tools', 'Priya Nair', '+91 99204 11223', 'support@marzocco-barista.in', 'Barista Equipment', 'Active');

-- 2. Insert Cafe Purchase Orders
INSERT INTO cafe_purchase_orders (business_id, po_number, supplier, order_date, expected_delivery, status, total_amount, tax_amount, discount_amount, notes, items_json)
VALUES 
(1, 'PO-2026-001', 'Blue Tokai Coffee Roasters', '2026-10-01', '2026-10-03', 'Received', 34500.00, 1642.86, 1000.00, 'Monthly specialty green & roasted coffee bean batch', 
'[{"id":1,"name":"Estate Blend Arabica Beans","unit":"Kg","qty":15,"rate":1200.00,"tax":5,"discount":5,"amount":17100.00},{"id":2,"name":"Single Origin Espresso Roast","unit":"Kg","qty":12,"rate":1350.00,"tax":5,"discount":0,"amount":17010.00},{"id":3,"name":"Coarse Cold Brew Grind","unit":"Kg","qty":3,"rate":400.00,"tax":5,"discount":0,"amount":1260.00}]'),

(1, 'PO-2026-002', 'Amul Dairy & Creamery', '2026-10-05', '2026-10-06', 'Received', 14250.00, 678.57, 0.00, 'Weekly dairy batch for espresso bar and cafe pastry prep', 
'[{"id":1,"name":"Full Cream Barista Milk","unit":"L","qty":120,"rate":70.00,"tax":5,"discount":0,"amount":8820.00},{"id":2,"name":"Fresh Whipping Cream 35%","unit":"L","qty":20,"rate":190.00,"tax":5,"discount":0,"amount":3990.00},{"id":3,"name":"Unsalted Butter Blocks","unit":"Kg","qty":3,"rate":480.00,"tax":5,"discount":0,"amount":1512.00}]'),

(1, 'PO-2026-003', 'Monin Syrups & Gourmet Purees', '2026-10-10', '2026-10-16', 'Approved', 18400.00, 876.19, 500.00, 'Specialty syrups restock for seasonal festive drinks', 
'[{"id":1,"name":"Madagascar Vanilla Syrup 1L","unit":"Bottle","qty":6,"rate":850.00,"tax":18,"discount":5,"amount":5719.00},{"id":2,"name":"Salted Caramel Puree 1L","unit":"Bottle","qty":6,"rate":920.00,"tax":18,"discount":5,"amount":6190.00},{"id":3,"name":"Roasted Hazelnut Syrup 1L","unit":"Bottle","qty":4,"rate":850.00,"tax":18,"discount":0,"amount":4012.00},{"id":4,"name":"Dark Chocolate Fudge Sauce","unit":"Bottle","qty":3,"rate":750.00,"tax":18,"discount":0,"amount":2655.00}]'),

(1, 'PO-2026-004', 'Artisan Bakery & Croissant Co.', '2026-10-14', '2026-10-16', 'Pending', 12850.00, 611.90, 200.00, 'Fresh daily bake order: sourdough, croissants, and dessert muffins', 
'[{"id":1,"name":"French Butter Croissants","unit":"Pcs","qty":50,"rate":85.00,"tax":5,"discount":0,"amount":4462.50},{"id":2,"name":"Artisan Sourdough Loaves","unit":"Pcs","qty":20,"rate":140.00,"tax":5,"discount":0,"amount":2940.00},{"id":3,"name":"Pain au Chocolat","unit":"Pcs","qty":35,"rate":95.00,"tax":5,"discount":0,"amount":3491.25},{"id":4,"name":"Blueberry Crumble Muffins","unit":"Pcs","qty":25,"rate":80.00,"tax":5,"discount":5,"amount":2000.00}]'),

(1, 'PO-2026-005', 'EcoPack Solutions', '2026-10-12', '2026-10-17', 'Approved', 16900.00, 804.76, 300.00, 'Eco-friendly kraft takeaway cups, lids, and compostable straws', 
'[{"id":1,"name":"8oz Double-Wall Kraft Hot Cups","unit":"Box (500)","qty":2,"rate":3200.00,"tax":12,"discount":0,"amount":7168.00},{"id":2,"name":"12oz Cold Tumbler Cups + Lids","unit":"Box (500)","qty":2,"rate":3600.00,"tax":12,"discount":0,"amount":8064.00},{"id":3,"name":"Biodegradable Bagasse Straws","unit":"Pack (1000)","qty":2,"rate":850.00,"tax":12,"discount":5,"amount":1808.80}]'),

(1, 'PO-2026-006', 'La Marzocco Spares & Barista Tools', '2026-10-15', '2026-10-18', 'Pending', 9800.00, 466.67, 0.00, 'Grouphead gaskets, Cafiza backflush detergent, and 600ml milk frothing pitchers', 
'[{"id":1,"name":"Cafiza Espresso Machine Cleaner 900g","unit":"Tub","qty":3,"rate":1400.00,"tax":18,"discount":0,"amount":4956.00},{"id":2,"name":"Teflon Coated Milk Pitcher 600ml","unit":"Pcs","qty":2,"rate":1650.00,"tax":18,"discount":0,"amount":3894.00},{"id":3,"name":"Silicone 8.5mm Grouphead Gasket","unit":"Pcs","qty":3,"rate":270.00,"tax":18,"discount":0,"amount":955.80}]');

-- 3. Insert Cafe Goods Receipts (GRN)
INSERT INTO cafe_goods_receipts (business_id, grn_number, po_number, supplier, received_date, challan_number, received_by, quality_status, total_received_amount, notes, items_json)
VALUES 
(1, 'GRN-2026-001', 'PO-2026-001', 'Blue Tokai Coffee Roasters', '2026-10-03', 'DC-BT-8942', 'Rajesh (Head Barista)', 'Approved', 34500.00, 'Bean aroma, roast freshness, and degassing valves verified in perfect order.', 
'[{"id":1,"name":"Estate Blend Arabica Beans","orderedQty":15,"receivedQty":15,"acceptedQty":15,"rejectedQty":0,"unit":"Kg","condition":"Sealed Fresh Roast"},{"id":2,"name":"Single Origin Espresso Roast","orderedQty":12,"receivedQty":12,"acceptedQty":12,"rejectedQty":0,"unit":"Kg","condition":"Sealed Fresh Roast"},{"id":3,"name":"Coarse Cold Brew Grind","orderedQty":3,"receivedQty":3,"acceptedQty":3,"rejectedQty":0,"unit":"Kg","condition":"Hermetic Seal OK"}]'),

(1, 'GRN-2026-002', 'PO-2026-002', 'Amul Dairy & Creamery', '2026-10-06', 'DC-AM-5512', 'Karan (Store Incharge)', 'Approved', 14250.00, 'Chilled milk crates received at 4 degrees C temperature. Quality verified.', 
'[{"id":1,"name":"Full Cream Barista Milk","orderedQty":120,"receivedQty":120,"acceptedQty":100,"rejectedQty":20,"unit":"L","condition":"20L returned due to minor leaking crate"},{"id":2,"name":"Fresh Whipping Cream 35%","orderedQty":20,"receivedQty":20,"acceptedQty":20,"rejectedQty":0,"unit":"L","condition":"Chilled 4C Good"},{"id":3,"name":"Unsalted Butter Blocks","orderedQty":3,"receivedQty":3,"acceptedQty":3,"rejectedQty":0,"unit":"Kg","condition":"Solid Fresh"}]'),

(1, 'GRN-2026-003', 'PO-2026-005', 'EcoPack Solutions', '2026-10-14', 'DC-EP-1090', 'Sunil (Pantry Lead)', 'Partial', 9500.00, 'Cups and tumblers received. Straw packs delayed to next courier dispatch.', 
'[{"id":1,"name":"8oz Double-Wall Kraft Hot Cups","orderedQty":2,"receivedQty":2,"acceptedQty":2,"rejectedQty":0,"unit":"Box (500)","condition":"Undamaged Cartons"},{"id":2,"name":"12oz Cold Tumbler Cups + Lids","orderedQty":2,"receivedQty":2,"acceptedQty":2,"rejectedQty":0,"unit":"Box (500)","condition":"Undamaged Cartons"},{"id":3,"name":"Biodegradable Bagasse Straws","orderedQty":2,"receivedQty":0,"acceptedQty":0,"rejectedQty":0,"unit":"Pack (1000)","condition":"Awaiting Supplier Dispatch"}]');

-- 4. Insert Cafe Supplier Invoices
INSERT INTO cafe_supplier_invoices (business_id, invoice_number, grn_number, po_number, supplier, invoice_date, due_date, total_amount, paid_amount, balance_due, payment_status)
VALUES 
(1, 'INV-BT-9901', 'GRN-2026-001', 'PO-2026-001', 'Blue Tokai Coffee Roasters', '2026-10-03', '2026-10-18', 34500.00, 34500.00, 0.00, 'Paid'),
(1, 'INV-AM-4421', 'GRN-2026-002', 'PO-2026-002', 'Amul Dairy & Creamery', '2026-10-06', '2026-10-20', 14250.00, 10000.00, 4250.00, 'Partial'),
(1, 'INV-MN-3312', NULL, 'PO-2026-003', 'Monin Syrups & Gourmet Purees', '2026-10-10', '2026-10-25', 18400.00, 0.00, 18400.00, 'Unpaid'),
(1, 'INV-EP-2104', 'GRN-2026-003', 'PO-2026-005', 'EcoPack Solutions', '2026-10-14', '2026-10-29', 9500.00, 0.00, 9500.00, 'Unpaid');

-- 5. Insert Cafe Purchase Returns
INSERT INTO cafe_purchase_returns (business_id, return_number, grn_number, supplier, return_date, reason, credit_amount, status, items_json)
VALUES 
(1, 'RET-2026-001', 'GRN-2026-002', 'Amul Dairy & Creamery', '2026-10-07', 'Transit leakage and souring in 1 crate (20L) during delivery', 1400.00, 'Credit Note Received', 
'[{"id":1,"name":"Full Cream Barista Milk","qty":20,"unit":"L","rate":70.00,"amount":1400.00}]'),

(1, 'RET-2026-002', 'GRN-2026-001', 'Blue Tokai Coffee Roasters', '2026-10-04', '1 bag (2kg) test roast tasted off-profile / broken vacuum seal', 2400.00, 'Pending', 
'[{"id":1,"name":"Single Origin Espresso Roast","qty":2,"unit":"Kg","rate":1200.00,"amount":2400.00}]');
