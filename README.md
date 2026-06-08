# CommerceFlow - Enterprise E-Commerce Data Platform

CommerceFlow is a production-grade simulated Enterprise E-Commerce Data Platform built with **Next.js App Router, JavaScript, Tailwind CSS, SQLite, and Recharts**. It showcases real-world Data Engineering, Analytics, and Data Governance workflows mapped directly to Google Cloud Platform (GCP) equivalents.

---

## 🚀 Key Features

* **Dual-Mode Data Layer**: Built to run out-of-the-box on a pre-seeded local SQLite replica (100 customers, 50 products, 500 orders) with a zero-config onboarding interface, while natively supporting direct API connections to GCP BigQuery and Google Cloud Storage.
* **SQL Playground**: A sandboxed SQL editor to query analytics aggregates directly using SELECT statements with cost-control limits and query caching.
* **Interactive Data Lineage**: A responsive node dependency chart illustrating flows from raw GCS CSV files, through BQ tables, to BI dashboards and prediction engines.
* **Constraint Quality scans**: Executes constraint scans against transaction tables (uniqueness checks, null checks, range validations) and adjusts compliance scores.
* **PII & Column-Level Security (CLS)**: Simulated column-level masking policies (Confidential tags) mapping user roles (Admin, Analyst, Intern) dynamically.
* **GCP Learning Center**: Detailed maps detailing Business Case, Architecture Position, and GCP service mappings for Storage, BigQuery, Dataplex, Looker, and Cloud Monitoring.

---

## 🛠️ GCP Integration Setup Instructions

To transition the platform from simulated Local Replica mode to **Real GCP mode**, follow these configuration steps:

### 1. GCP Project & Dataset Setup
1. Log in to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project named: `ecommerce-governance-platform` (or copy your active Project ID).
3. Open the **BigQuery Console**, create a dataset named `ecommerce` in region `US`.
4. Open the **Cloud Storage Console** and create a bucket named `ecommerce-data-lake` in region `US`.

### 2. Local Authentication via Application Default Credentials (ADC)
1. Install the [Google Cloud SDK (gcloud CLI)](https://cloud.google.com/sdk/docs/install) on your local machine.
2. Open your terminal and run the following command to authenticate locally:
   ```bash
   gcloud auth application-default login
   ```
3. This opens a browser window where you can log in with your Google Cloud account credentials.
4. Once completed, the SDK will automatically save your Application Default Credentials locally. No Service Account JSON key files (`gcp-key.json`) or `GOOGLE_APPLICATION_CREDENTIALS` environment variables are required.

### 3. Load Datasets to BigQuery
You can run automated scripts using the GCP SDKs or upload via BigQuery Console:
* **Customers**: Load `public/csv-lake/customers.csv` into table `ecommerce.customers` (Autodetect schema, skip first row).
* **Products**: Load `public/csv-lake/products.csv` into table `ecommerce.products`.
* **Orders**: Load `public/csv-lake/orders.csv` into table `ecommerce.orders`.

Alternatively, use the Data Lake interface in the CommerceFlow UI to click **"Load Table"** which executes a BQ Load job dynamically using `@google-cloud/bigquery`.

### 4. Configure Environment Variables
Create a `.env.local` file in the root of this project and add:
```env
GOOGLE_CLOUD_PROJECT_ID="your-gcp-project-id"
BIGQUERY_DATASET="ecommerce"
GCS_BUCKET_NAME="ecommerce-data-lake"
```

Restart the dev server. The platform header status banner will turn green: **GCP Connected**.

---

## 📊 Looker Studio Connection Guide

To visualize warehouse metrics inside **Looker Studio**:
1. Open [Looker Studio](https://lookerstudio.google.com/).
2. Click **Create > Data Source** and select the **BigQuery** connector.
3. Select your Project (`ecommerce-governance-platform`), Dataset (`ecommerce`), and choose the target view or write a Custom Query.
4. Drag and drop dimensions to plot **Revenue Trend (Area)**, **Sales by Category (Pie)**, and **Top Sellers (Bar)**.

---

## 🧠 BigQuery ML (BQML) Forecast Code

Use the SQL Playground or BQ Console to train a forecasting model:

```sql
-- 1. Create a Linear Regression Model to predict sales amounts
CREATE OR REPLACE MODEL `ecommerce.sales_forecast_model`
OPTIONS(model_type='linear_reg', input_label_cols=['amount']) AS
SELECT 
  quantity, 
  amount, 
  SUBSTR(order_date, 1, 7) as month
FROM `ecommerce.orders`
WHERE status = 'Completed';

-- 2. Run Predictions on new datasets
SELECT * FROM ML.PREDICT(
  MODEL `ecommerce.sales_forecast_model`,
  (SELECT 2 as quantity, '2026-07' as month)
);
```

---

## 💻 Local Development Run Instructions

### 1. Install dependencies
```bash
npm install
```

### 2. Seed SQLite database
Generate local transaction tables replicas, governance meta-catalogs, glossary terms, and physical CSV templates inside `public/csv-lake/`:
```bash
node src/lib/seed.js
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 🗄️ Relational Database Schema (SQLite)

```sql
-- Customers Fallback
CREATE TABLE bq_fallback_customers (
  customer_id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Products Fallback
CREATE TABLE bq_fallback_products (
  product_id TEXT PRIMARY KEY,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  stock INTEGER NOT NULL
);

-- Orders Fallback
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
```
