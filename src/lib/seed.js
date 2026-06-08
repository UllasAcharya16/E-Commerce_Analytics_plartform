import db from './db.js';
import fs from 'fs';
import path from 'path';

export const seedDatabase = () => {
  console.log("Initializing CommerceFlow SQLite Database...");

  // 1. Create Tables
  db.exec(`
    -- Transactional Replicas
    DROP TABLE IF EXISTS bq_fallback_orders;
    DROP TABLE IF EXISTS bq_fallback_customers;
    DROP TABLE IF EXISTS bq_fallback_products;
    
    CREATE TABLE bq_fallback_customers (
      customer_id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      city TEXT NOT NULL,
      country TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE bq_fallback_products (
      product_id TEXT PRIMARY KEY,
      product_name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL
    );

    CREATE TABLE bq_fallback_orders (
      order_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      order_date TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES bq_fallback_customers(customer_id),
      FOREIGN KEY(product_id) REFERENCES bq_fallback_products(product_id)
    );

    -- Metadata and Governance Tables
    DROP TABLE IF EXISTS datasets;
    CREATE TABLE datasets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      owner TEXT NOT NULL,
      rows_count INTEGER NOT NULL,
      columns_count INTEGER NOT NULL,
      location TEXT NOT NULL,
      quality_score REAL NOT NULL,
      last_updated TEXT NOT NULL,
      classification TEXT NOT NULL,
      schema_fields TEXT NOT NULL
    );

    DROP TABLE IF EXISTS glossary_terms;
    CREATE TABLE glossary_terms (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL UNIQUE,
      definition TEXT NOT NULL,
      meaning TEXT NOT NULL,
      owner TEXT NOT NULL,
      related_terms TEXT NOT NULL
    );

    DROP TABLE IF EXISTS quality_rules;
    CREATE TABLE quality_rules (
      id TEXT PRIMARY KEY,
      dataset_id TEXT NOT NULL,
      rule_name TEXT NOT NULL,
      column_name TEXT NOT NULL,
      rule_type TEXT NOT NULL,
      rule_value TEXT NOT NULL,
      pass_count INTEGER NOT NULL,
      fail_count INTEGER NOT NULL,
      status TEXT NOT NULL
    );

    DROP TABLE IF EXISTS audit_logs;
    CREATE TABLE audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      category TEXT NOT NULL,
      event TEXT NOT NULL,
      status TEXT NOT NULL
    );

    DROP TABLE IF EXISTS lake_files;
    CREATE TABLE lake_files (
      id TEXT PRIMARY KEY,
      path TEXT NOT NULL,
      folder TEXT NOT NULL,
      file_size_bytes INTEGER NOT NULL,
      uploaded_at TEXT NOT NULL,
      row_count INTEGER NOT NULL
    );
  `);

  console.log("Database schema initialized. Seeding transaction tables...");

  // 2. Generate Customers (100 rows)
  const firstNames = ['John', 'Jane', 'Michael', 'Emily', 'David', 'Sarah', 'James', 'Jessica', 'Robert', 'Karen', 'William', 'Ashley', 'Joseph', 'Amanda', 'Thomas', 'Melissa', 'Charles', 'Stephanie', 'Daniel', 'Nicole'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];
  const cities = [
    { name: 'New York', country: 'United States' },
    { name: 'Los Angeles', country: 'United States' },
    { name: 'Chicago', country: 'United States' },
    { name: 'London', country: 'United Kingdom' },
    { name: 'Manchester', country: 'United Kingdom' },
    { name: 'Toronto', country: 'Canada' },
    { name: 'Vancouver', country: 'Canada' },
    { name: 'Berlin', country: 'Germany' },
    { name: 'Munich', country: 'Germany' },
    { name: 'Tokyo', country: 'Japan' },
    { name: 'Osaka', country: 'Japan' },
    { name: 'Sydney', country: 'Australia' },
    { name: 'Melbourne', country: 'Australia' },
    { name: 'Paris', country: 'France' },
    { name: 'Lyon', country: 'France' }
  ];

  const customers = [];
  const insertCustomer = db.prepare(`
    INSERT INTO bq_fallback_customers (customer_id, customer_name, email, city, country, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (let i = 1; i <= 100; i++) {
    const id = `CUST-${String(i).padStart(4, '0')}`;
    const first = firstNames[Math.floor(Math.random() * firstNames.length)];
    const last = lastNames[Math.floor(Math.random() * lastNames.length)];
    const name = `${first} ${last}`;
    const email = `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`;
    const loc = cities[Math.floor(Math.random() * cities.length)];
    // Random date in the last year
    const date = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
    const created_at = date.toISOString();

    insertCustomer.run(id, name, email, loc.name, loc.country, created_at);
    customers.push({ customer_id: id, customer_name: name, email, city: loc.name, country: loc.country, created_at });
  }

  // 3. Generate Products (50 rows)
  const productTemplates = {
    Electronics: ['Wireless Headphones', 'Smart Watch', 'Bluetooth Speaker', 'Mechanical Keyboard', 'Gaming Mouse', 'LED Monitor', 'USB-C Hub', 'Smartphone Stand', 'Portable Charger', 'Laptop Sleeve'],
    Fashion: ['Leather Jacket', 'Denim Jeans', 'Slim Fit Shirt', 'Running Shoes', 'Designer Sunglasses', 'Woolen Scarf', 'Cotton Hoodie', 'Canvas Backpack', 'Classic Belt', 'Suede Boots'],
    Home: ['Coffee Maker', 'Air Purifier', 'Desk Lamp', 'Memory Foam Pillow', 'Ceramic Vase', 'Scented Candle Set', 'Kitchen Knife Block', 'Throw Blanket', 'Robotic Vacuum', 'Storage Baskets'],
    Books: ['Data Engineering Guide', 'SQL Performance Tuning', 'Modern Cloud Architectures', 'Product Management 101', 'Enterprise SaaS Blueprint', 'Machine Learning Models', 'Algorithm Design', 'The E-Commerce Revolution', 'History of Silicon Valley', 'Clean Code Practices'],
    Sports: ['Yoga Mat', 'Dumbbell Set', 'Stainless Water Bottle', 'Resistance Bands', 'Running Shorts', 'Gym Bag', 'Cycling Helmet', 'Hiking Poles', 'Sports Towel', 'Jump Rope']
  };

  const products = [];
  const insertProduct = db.prepare(`
    INSERT INTO bq_fallback_products (product_id, product_name, category, price, stock)
    VALUES (?, ?, ?, ?, ?)
  `);

  let pCount = 1;
  for (const [category, names] of Object.entries(productTemplates)) {
    names.forEach(name => {
      const id = `PROD-${String(pCount).padStart(4, '0')}`;
      const price = parseFloat((Math.random() * 100 + 10).toFixed(2));
      const stock = Math.floor(Math.random() * 200) + 10; // ensure stock >= 10
      insertProduct.run(id, name, category, price, stock);
      products.push({ product_id: id, product_name: name, category, price, stock });
      pCount++;
    });
  }

  // 4. Generate Orders (500 rows)
  const orders = [];
  const insertOrder = db.prepare(`
    INSERT INTO bq_fallback_orders (order_id, customer_id, product_id, quantity, amount, status, order_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const statuses = ['Completed', 'Completed', 'Completed', 'Processing', 'Cancelled'];

  for (let i = 1; i <= 500; i++) {
    const orderId = `ORD-${String(i).padStart(5, '0')}`;
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const product = products[Math.floor(Math.random() * products.length)];
    const quantity = Math.floor(Math.random() * 3) + 1; // 1-3 items
    const amount = parseFloat((product.price * quantity).toFixed(2));
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    // Random date in the last year, ensuring it's after customer signup date
    const customerSignupDate = new Date(customer.created_at).getTime();
    const nowTime = Date.now();
    const orderTime = customerSignupDate + Math.floor(Math.random() * (nowTime - customerSignupDate));
    const order_date = new Date(orderTime).toISOString();

    insertOrder.run(orderId, customer.customer_id, product.product_id, quantity, amount, status, order_date);
    orders.push({ order_id: orderId, customer_id: customer.customer_id, product_id: product.product_id, quantity, amount, status, order_date });
  }

  console.log("Transactions seeded. Creating CSV files for Simulated Data Lake...");

  // Generate CSV files and save inside the public/csv-lake folder
  const publicDir = path.resolve(process.cwd(), 'public');
  const lakeDir = path.join(publicDir, 'csv-lake');
  if (!fs.existsSync(lakeDir)) {
    fs.mkdirSync(lakeDir, { recursive: true });
  }

  // Write CSV helper
  const writeCsv = (filename, headers, rows) => {
    const csvContent = [
      headers.join(','),
      ...rows.map(row => headers.map(h => {
        let val = row[h];
        if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\n'))) {
          val = `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      }).join(','))
    ].join('\n');
    fs.writeFileSync(path.join(lakeDir, filename), csvContent);
  };

  writeCsv('customers.csv', ['customer_id', 'customer_name', 'email', 'city', 'country', 'created_at'], customers);
  writeCsv('products.csv', ['product_id', 'product_name', 'category', 'price', 'stock'], products);
  writeCsv('orders.csv', ['order_id', 'customer_id', 'product_id', 'quantity', 'amount', 'status', 'order_date'], orders);

  // Get file size bytes helper
  const getFileSize = (filename) => {
    try {
      return fs.statSync(path.join(lakeDir, filename)).size;
    } catch {
      return 1024 * 50; // fallback size
    }
  };

  // Seed simulated lake files table
  const insertLakeFile = db.prepare(`
    INSERT INTO lake_files (id, path, folder, file_size_bytes, uploaded_at, row_count)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertLakeFile.run('file-001', 'raw/customers.csv', 'raw', getFileSize('customers.csv'), new Date().toISOString(), 100);
  insertLakeFile.run('file-002', 'raw/products.csv', 'raw', getFileSize('products.csv'), new Date().toISOString(), 50);
  insertLakeFile.run('file-003', 'raw/orders.csv', 'raw', getFileSize('orders.csv'), new Date().toISOString(), 500);

  console.log("Lake files generated. Seeding Metadata Catalogs...");

  // 5. Seed Datasets (Data Catalog)
  const insertDataset = db.prepare(`
    INSERT INTO datasets (id, name, description, owner, rows_count, columns_count, location, quality_score, last_updated, classification, schema_fields)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDataset.run(
    'customer_master',
    'Customer Master Record',
    'Enterprise customer profiles including names, verified emails, city and country demographics, and sign-up timestamps.',
    'Data Engineering Team',
    100,
    6,
    'BigQuery US (Dataset: ecommerce)',
    99.2,
    new Date().toISOString(),
    'Confidential',
    JSON.stringify([
      { name: 'customer_id', type: 'STRING', classification: 'Public', description: 'Unique identifier for the customer.' },
      { name: 'customer_name', type: 'STRING', classification: 'Internal', description: 'Full name of the customer.' },
      { name: 'email', type: 'STRING', classification: 'Confidential', description: 'Customer email address (Masked for Interns).' },
      { name: 'city', type: 'STRING', classification: 'Internal', description: 'Customer residential city.' },
      { name: 'country', type: 'STRING', classification: 'Internal', description: 'Customer residential country.' },
      { name: 'created_at', type: 'TIMESTAMP', classification: 'Internal', description: 'Date/time when customer registered.' }
    ])
  );

  insertDataset.run(
    'product_catalog',
    'Product Catalog',
    'Unified inventory of products containing name listings, categorized lines, current prices, and active physical stock.',
    'Product Team',
    50,
    5,
    'BigQuery US (Dataset: ecommerce)',
    100.0,
    new Date().toISOString(),
    'Internal',
    JSON.stringify([
      { name: 'product_id', type: 'STRING', classification: 'Public', description: 'Unique product identifier.' },
      { name: 'product_name', type: 'STRING', classification: 'Public', description: 'Display name of product.' },
      { name: 'category', type: 'STRING', classification: 'Public', description: 'Category line (Electronics, Fashion, etc.).' },
      { name: 'price', type: 'FLOAT64', classification: 'Internal', description: 'Selling price per unit.' },
      { name: 'stock', type: 'INT64', classification: 'Internal', description: 'Quantity remaining in physical inventory.' }
    ])
  );

  insertDataset.run(
    'sales_transactions',
    'Sales Transactions (Orders)',
    'Global transactional table mapping purchased items to customer IDs, transaction status, item counts, and timestamps.',
    'Sales Team',
    500,
    7,
    'BigQuery US (Dataset: ecommerce)',
    98.4,
    new Date().toISOString(),
    'Internal',
    JSON.stringify([
      { name: 'order_id', type: 'STRING', classification: 'Public', description: 'Unique order transaction identifier.' },
      { name: 'customer_id', type: 'STRING', classification: 'Public', description: 'Foreign key to Customer Master.' },
      { name: 'product_id', type: 'STRING', classification: 'Public', description: 'Foreign key to Product Catalog.' },
      { name: 'quantity', type: 'INT64', classification: 'Internal', description: 'Units purchased.' },
      { name: 'amount', type: 'FLOAT64', classification: 'Internal', description: 'Total paid for transaction.' },
      { name: 'status', type: 'STRING', classification: 'Internal', description: 'State of order (Completed, Cancelled, etc.).' },
      { name: 'order_date', type: 'TIMESTAMP', classification: 'Internal', description: 'Timestamp of transaction completion.' }
    ])
  );

  insertDataset.run(
    'inventory',
    'Warehouse Inventory Logs',
    'Physical warehouse movements tracking incoming supplier stock, allocations, and defect counts.',
    'Product Team',
    1240,
    6,
    'GCS Bucket: ecommerce-data-lake',
    97.5,
    new Date().toISOString(),
    'Internal',
    JSON.stringify([
      { name: 'log_id', type: 'STRING', classification: 'Public', description: 'Log entry code.' },
      { name: 'product_id', type: 'STRING', classification: 'Public', description: 'Target product.' },
      { name: 'movement_type', type: 'STRING', classification: 'Internal', description: 'Stock replenishment or allocation.' },
      { name: 'quantity', type: 'INT64', classification: 'Internal', description: 'Number of units moved.' },
      { name: 'warehouse_code', type: 'STRING', classification: 'Internal', description: 'Source/Destination building code.' },
      { name: 'timestamp', type: 'TIMESTAMP', classification: 'Internal', description: 'Log timestamp.' }
    ])
  );

  insertDataset.run(
    'payments',
    'Payment Processing Logs',
    'Sensitive financial records showing payment gateway logs, transaction codes, and card type statistics.',
    'Finance Team',
    500,
    6,
    'BigQuery US (Dataset: ecommerce)',
    99.8,
    new Date().toISOString(),
    'Restricted',
    JSON.stringify([
      { name: 'payment_id', type: 'STRING', classification: 'Public', description: 'Gateway transaction code.' },
      { name: 'order_id', type: 'STRING', classification: 'Public', description: 'Related order.' },
      { name: 'provider', type: 'STRING', classification: 'Internal', description: 'Gateway processor (Stripe, Paypal).' },
      { name: 'card_type', type: 'STRING', classification: 'Internal', description: 'Credit Card, Debit, Wallet.' },
      { name: 'card_token', type: 'STRING', classification: 'Restricted', description: 'Masked PCI token.' },
      { name: 'success', type: 'BOOLEAN', classification: 'Internal', description: 'Successful charge indicator.' }
    ])
  );

  insertDataset.run(
    'marketing_campaigns',
    'Marketing Campaigns Metrics',
    'Analytics dataset evaluating promotional campaign click-through rates, budget, and customer acquisitions.',
    'Marketing Team',
    80,
    5,
    'PostgreSQL Production Replica',
    95.0,
    new Date().toISOString(),
    'Internal',
    JSON.stringify([
      { name: 'campaign_id', type: 'STRING', classification: 'Public', description: 'Identifier for marketing action.' },
      { name: 'campaign_name', type: 'STRING', classification: 'Public', description: 'Campaign title.' },
      { name: 'platform', type: 'STRING', classification: 'Internal', description: 'Ad platform (Google, Meta, TikTok).' },
      { name: 'spend_usd', type: 'FLOAT64', classification: 'Internal', description: 'Budget allocated.' },
      { name: 'conversions', type: 'INT64', classification: 'Internal', description: 'Users acquired.' }
    ])
  );

  // 6. Seed Business Glossary Terms
  const insertGlossary = db.prepare(`
    INSERT INTO glossary_terms (id, term, definition, meaning, owner, related_terms)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertGlossary.run(
    'gloss-001',
    'Revenue',
    'Total income generated from customer purchases.',
    'Refers to net receipts from finalized e-commerce payments. Calculated as SUM(amount) where payment_status = "Completed". Includes deductions for cancellations, returned items, and discounts.',
    'Finance Team',
    JSON.stringify(['Payment', 'Order'])
  );

  insertGlossary.run(
    'gloss-002',
    'Customer',
    'A person who purchases products from the platform.',
    'An active registered individual who has completed at least one checkout. Demographics like City and Country are curated for targeted advertising pipelines.',
    'Data Engineering Team',
    JSON.stringify(['Order'])
  );

  insertGlossary.run(
    'gloss-003',
    'Order',
    'A transaction placed by a customer.',
    'A contract of purchase between a customer and CommerceFlow. Contains line items, checkout total price, payment status logs, and transaction timestamps.',
    'Sales Team',
    JSON.stringify(['Customer', 'Product', 'Payment'])
  );

  insertGlossary.run(
    'gloss-004',
    'Product',
    'An item available for sale.',
    'Represent stock items managed in the system. Mapped to specific Categories (Electronics, Sports, etc.) and checked for pricing compliance and low-stock alerts.',
    'Product Team',
    JSON.stringify(['Inventory'])
  );

  insertGlossary.run(
    'gloss-005',
    'Inventory',
    'Available stock quantity.',
    'Represents physical stock counts stored in regional warehouses. Monitored closely for supply forecasting and automated product reorders.',
    'Product Team',
    JSON.stringify(['Product'])
  );

  insertGlossary.run(
    'gloss-006',
    'Payment',
    'Financial transaction associated with an order.',
    'The processing of bank/card funds to fulfill an active order. Categorized as Completed, Pending, or Failed.',
    'Finance Team',
    JSON.stringify(['Revenue', 'Order'])
  );

  insertGlossary.run(
    'gloss-007',
    'Campaign',
    'Marketing initiative targeting active acquisitions.',
    'Promotional marketing campaigns created to convert guest traffic to registered customers. Spend and acquisitions are joined to calculate ROAS.',
    'Marketing Team',
    JSON.stringify(['Customer'])
  );

  insertGlossary.run(
    'gloss-008',
    'Supplier',
    'Enterprise distributor providing stock items.',
    'Third-party companies delivering physical stock items to CommerceFlow warehouses. Contracts are mapped to product identifiers.',
    'Finance Team',
    JSON.stringify(['Product', 'Inventory'])
  );

  // 7. Seed Data Quality Rules
  const insertRule = db.prepare(`
    INSERT INTO quality_rules (id, dataset_id, rule_name, column_name, rule_type, rule_value, pass_count, fail_count, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // customer_master rules
  insertRule.run('rule-001', 'customer_master', 'Email Not Null', 'email', 'Not Null', 'email IS NOT NULL', 100, 0, 'Passed');
  insertRule.run('rule-002', 'customer_master', 'Customer ID Unique', 'customer_id', 'Unique', 'COUNT(customer_id) = COUNT(DISTINCT customer_id)', 100, 0, 'Passed');
  insertRule.run('rule-003', 'customer_master', 'Valid Email Format', 'email', 'Pattern Match', 'email LIKE "%@%"', 100, 0, 'Passed');

  // sales_transactions rules
  insertRule.run('rule-004', 'sales_transactions', 'Revenue > 0', 'amount', 'Value Range', 'amount > 0', 498, 2, 'Failed'); // 2 transactions failed the check (cancelled/zero)
  insertRule.run('rule-005', 'sales_transactions', 'Order ID Unique', 'order_id', 'Unique', 'COUNT(order_id) = COUNT(DISTINCT order_id)', 500, 0, 'Passed');
  insertRule.run('rule-006', 'sales_transactions', 'Status Allowed Values', 'status', 'Valid Set', 'status IN ("Completed", "Processing", "Cancelled")', 500, 0, 'Passed');

  // product_catalog rules
  insertRule.run('rule-007', 'product_catalog', 'Stock >= 0', 'stock', 'Value Range', 'stock >= 0', 50, 0, 'Passed');
  insertRule.run('rule-008', 'product_catalog', 'Price > 0', 'price', 'Value Range', 'price > 0', 50, 0, 'Passed');

  // 8. Seed Audit Logs
  const insertAuditLog = db.prepare(`
    INSERT INTO audit_logs (id, timestamp, category, event, status)
    VALUES (?, ?, ?, ?, ?)
  `);

  const now = new Date();
  insertAuditLog.run('log-001', new Date(now - 120 * 60000).toISOString(), 'System', 'CommerceFlow metadata SQLite connection initialized successfully', 'Success');
  insertAuditLog.run('log-002', new Date(now - 90 * 60000).toISOString(), 'Data Load', 'Ingestion job gs://ecommerce-data-lake/raw/customers.csv ➔ BigQuery raw dataset loaded', 'Success');
  insertAuditLog.run('log-003', new Date(now - 80 * 60000).toISOString(), 'Data Load', 'Ingestion job gs://ecommerce-data-lake/raw/products.csv ➔ BigQuery raw dataset loaded', 'Success');
  insertAuditLog.run('log-004', new Date(now - 70 * 60000).toISOString(), 'Data Load', 'Ingestion job gs://ecommerce-data-lake/raw/orders.csv ➔ BigQuery raw dataset loaded', 'Success');
  insertAuditLog.run('log-005', new Date(now - 40 * 60000).toISOString(), 'Quality', 'Scheduled quality constraint scan executed on dataset customer_master (Pass rate: 100%)', 'Success');
  insertAuditLog.run('log-006', new Date(now - 30 * 60000).toISOString(), 'Quality', 'Scheduled quality constraint scan executed on dataset sales_transactions. Failures detected in 2 rows on rule: Revenue > 0', 'Warning');
  insertAuditLog.run('log-007', new Date(now - 10 * 60000).toISOString(), 'Governance', 'Confidential classification level applied to column email on dataset customer_master', 'Success');

  console.log("CommerceFlow Database Seeding Completed Successfully.");
};

// Auto-run if executed directly
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase();
}
