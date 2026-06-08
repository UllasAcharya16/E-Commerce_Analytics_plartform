import { NextResponse } from 'next/server';
import sqliteDb from '@/lib/db.js';
import { writeCloudLog } from '@/lib/gcp.js';

export async function POST() {
  try {
    // Check Email Not Null on customers
    const custEmailNull = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM bq_fallback_customers WHERE email IS NULL OR email = ''").get().cnt;
    const custTotal = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM bq_fallback_customers").get().cnt;
    const emailPass = custTotal - custEmailNull;
    
    // Check Customer ID Unique
    const custIdDupes = sqliteDb.prepare("SELECT COUNT(customer_id) - COUNT(DISTINCT customer_id) as cnt FROM bq_fallback_customers").get().cnt;
    const custIdPass = custTotal - custIdDupes;

    // Check Revenue > 0 on orders
    const ordersRevFail = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM bq_fallback_orders WHERE amount <= 0").get().cnt;
    const ordersTotal = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM bq_fallback_orders").get().cnt;
    const revPass = ordersTotal - ordersRevFail;

    // Check Order ID Unique
    const orderIdDupes = sqliteDb.prepare("SELECT COUNT(order_id) - COUNT(DISTINCT order_id) as cnt FROM bq_fallback_orders").get().cnt;
    const orderIdPass = ordersTotal - orderIdDupes;

    // Check Stock >= 0 on products
    const prodStockFail = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM bq_fallback_products WHERE stock < 0").get().cnt;
    const prodTotal = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM bq_fallback_products").get().cnt;
    const stockPass = prodTotal - prodStockFail;

    // Update SQLite database state
    const updateRule = sqliteDb.prepare(`
      UPDATE quality_rules 
      SET pass_count = ?, fail_count = ?, status = ? 
      WHERE rule_name = ?
    `);

    updateRule.run(emailPass, custEmailNull, custEmailNull === 0 ? 'Passed' : 'Failed', 'Email Not Null');
    updateRule.run(custIdPass, custIdDupes, custIdDupes === 0 ? 'Passed' : 'Failed', 'Customer ID Unique');
    updateRule.run(revPass, ordersRevFail, ordersRevFail === 0 ? 'Passed' : 'Failed', 'Revenue > 0');
    updateRule.run(orderIdPass, orderIdDupes, orderIdDupes === 0 ? 'Passed' : 'Failed', 'Order ID Unique');
    updateRule.run(stockPass, prodStockFail, prodStockFail === 0 ? 'Passed' : 'Failed', 'Stock >= 0');

    // Re-calculate average quality score for dataset metadata
    const custScore = parseFloat((((emailPass + custIdPass) / (custTotal * 2)) * 100).toFixed(1));
    const salesScore = parseFloat((((revPass + orderIdPass) / (ordersTotal * 2)) * 100).toFixed(1));
    const prodScore = parseFloat(((stockPass / prodTotal) * 100).toFixed(1));

    sqliteDb.prepare("UPDATE datasets SET quality_score = ? WHERE id = 'customer_master'").run(custScore);
    sqliteDb.prepare("UPDATE datasets SET quality_score = ? WHERE id = 'sales_transactions'").run(salesScore);
    sqliteDb.prepare("UPDATE datasets SET quality_score = ? WHERE id = 'product_catalog'").run(prodScore);

    await writeCloudLog(
      'Quality Checks',
      `Data Quality scan completed: customer_master (${custScore}%), sales_transactions (${salesScore}%), product_catalog (${prodScore}%)`,
      ordersRevFail > 0 ? 'Warning' : 'Success'
    );

    // Fetch updated rules to return
    const rules = sqliteDb.prepare("SELECT * FROM quality_rules").all();
    return NextResponse.json({ success: true, rules });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
export async function GET() {
  try {
    const rules = sqliteDb.prepare("SELECT * FROM quality_rules").all();
    return NextResponse.json(rules);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
