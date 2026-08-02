import { Capacitor } from "@capacitor/core";
import { CapacitorSQLite, SQLiteConnection } from "@capacitor-community/sqlite";

const DB_NAME = "gg_gaming_hub_inventory";
const STORAGE_KEY = "gg-inventory-offline-v1";
const native = Capacitor.isNativePlatform();
const sqlite = native ? new SQLiteConnection(CapacitorSQLite) : null;
let database;

const schema = `
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    product TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    buying_price REAL NOT NULL CHECK (buying_price >= 0),
    qty_bought INTEGER NOT NULL CHECK (qty_bought >= 0),
    selling_price REAL NOT NULL CHECK (selling_price >= 0),
    qty_sold INTEGER NOT NULL DEFAULT 0 CHECK (qty_sold >= 0 AND qty_sold <= qty_bought),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price REAL NOT NULL CHECK (unit_price >= 0),
    sold_at TEXT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_products_date ON products(date);
  CREATE INDEX IF NOT EXISTS idx_products_name ON products(product);
  CREATE INDEX IF NOT EXISTS idx_sales_product ON sales(product_id);
`;

function browserStore() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { products: [], sales: [], nextProductId: 1, nextSaleId: 1 };
  } catch {
    return { products: [], sales: [], nextProductId: 1, nextSaleId: 1 };
  }
}

function saveBrowserStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function calculated(record) {
  const buying = Number(record.buying_price);
  const selling = Number(record.selling_price);
  const bought = Number(record.qty_bought);
  const sold = Number(record.qty_sold);
  const totalCost = buying * bought;
  const revenue = selling * sold;
  return {
    ...record,
    buying_price: buying,
    selling_price: selling,
    qty_bought: bought,
    qty_sold: sold,
    qty_remaining: bought - sold,
    total_cost: totalCost,
    revenue,
    profit: revenue - totalCost,
  };
}

async function getDatabase() {
  if (!native) return null;
  if (database) return database;
  const consistency = await sqlite.checkConnectionsConsistency();
  const connected = await sqlite.isConnection(DB_NAME, false);
  if (consistency.result && connected.result) {
    database = await sqlite.retrieveConnection(DB_NAME, false);
  } else {
    database = await sqlite.createConnection(DB_NAME, false, "no-encryption", 1, false);
  }
  await database.open();
  await database.execute("PRAGMA foreign_keys = ON;");
  await database.execute(schema);
  return database;
}

export async function initializeDatabase() {
  await getDatabase();
}

const orderSql = {
  "-date": "date DESC, created_at DESC",
  date: "date ASC, created_at ASC",
  product: "product COLLATE NOCASE ASC",
  "-profit": "((selling_price * qty_sold) - (buying_price * qty_bought)) DESC",
};

export async function listRecords({ search = "", ordering = "-date" } = {}) {
  if (!native) {
    const needle = search.trim().toLowerCase();
    const records = browserStore().products.map(calculated).filter((r) => !needle || r.product.toLowerCase().includes(needle) || r.category.toLowerCase().includes(needle));
    const comparators = {
      "-date": (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
      date: (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
      product: (a, b) => a.product.localeCompare(b.product),
      "-profit": (a, b) => b.profit - a.profit,
    };
    return records.sort(comparators[ordering] || comparators["-date"]);
  }
  const db = await getDatabase();
  const needle = `%${search.trim()}%`;
  const result = await db.query(`SELECT *, qty_bought - qty_sold AS qty_remaining,
    buying_price * qty_bought AS total_cost, selling_price * qty_sold AS revenue,
    (selling_price * qty_sold) - (buying_price * qty_bought) AS profit
    FROM products WHERE product LIKE ? OR category LIKE ? ORDER BY ${orderSql[ordering] || orderSql["-date"]}`, [needle, needle]);
  return result.values || [];
}

export async function getRecord(id) {
  if (!native) {
    const record = browserStore().products.find((r) => r.id === Number(id));
    return record ? calculated(record) : null;
  }
  const db = await getDatabase();
  const result = await db.query("SELECT * FROM products WHERE id = ?", [Number(id)]);
  return result.values?.[0] ? calculated(result.values[0]) : null;
}

function cleanValues(values) {
  return {
    date: values.date,
    product: values.product.trim(),
    category: values.category?.trim() || "General",
    buying_price: Number(values.buying_price),
    qty_bought: Number(values.qty_bought),
    selling_price: Number(values.selling_price),
    qty_sold: Number(values.qty_sold),
  };
}

export async function createRecord(values) {
  const data = cleanValues(values);
  const now = new Date().toISOString();
  if (!native) {
    const store = browserStore();
    const record = { id: store.nextProductId++, ...data, created_at: now, updated_at: now };
    store.products.push(record);
    if (data.qty_sold > 0) store.sales.push({ id: store.nextSaleId++, product_id: record.id, quantity: data.qty_sold, unit_price: data.selling_price, sold_at: now });
    saveBrowserStore(store);
    return calculated(record);
  }
  const db = await getDatabase();
  const result = await db.run(`INSERT INTO products
    (date, product, category, buying_price, qty_bought, selling_price, qty_sold, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...Object.values(data), now, now]);
  const id = result.changes?.lastId;
  if (data.qty_sold > 0) await db.run("INSERT INTO sales (product_id, quantity, unit_price, sold_at) VALUES (?, ?, ?, ?)", [id, data.qty_sold, data.selling_price, now]);
  return getRecord(id);
}

export async function updateRecord(id, values) {
  const data = cleanValues(values);
  const current = await getRecord(id);
  if (!current) throw new Error("Record not found");
  const additionalSale = data.qty_sold - Number(current.qty_sold);
  const now = new Date().toISOString();
  if (!native) {
    const store = browserStore();
    const index = store.products.findIndex((r) => r.id === Number(id));
    store.products[index] = { ...store.products[index], ...data, updated_at: now };
    if (additionalSale > 0) store.sales.push({ id: store.nextSaleId++, product_id: Number(id), quantity: additionalSale, unit_price: data.selling_price, sold_at: now });
    saveBrowserStore(store);
    return calculated(store.products[index]);
  }
  const db = await getDatabase();
  await db.run(`UPDATE products SET date=?, product=?, category=?, buying_price=?, qty_bought=?, selling_price=?, qty_sold=?, updated_at=? WHERE id=?`, [...Object.values(data), now, Number(id)]);
  if (additionalSale > 0) await db.run("INSERT INTO sales (product_id, quantity, unit_price, sold_at) VALUES (?, ?, ?, ?)", [Number(id), additionalSale, data.selling_price, now]);
  return getRecord(id);
}

export async function deleteRecordById(id) {
  if (!native) {
    const store = browserStore();
    store.products = store.products.filter((r) => r.id !== Number(id));
    store.sales = store.sales.filter((s) => s.product_id !== Number(id));
    saveBrowserStore(store);
    return;
  }
  const db = await getDatabase();
  await db.run("DELETE FROM products WHERE id = ?", [Number(id)]);
}

export async function getSalesHistory(productId) {
  if (!native) return browserStore().sales.filter((s) => s.product_id === Number(productId)).sort((a, b) => b.sold_at.localeCompare(a.sold_at));
  const db = await getDatabase();
  const result = await db.query("SELECT * FROM sales WHERE product_id = ? ORDER BY sold_at DESC", [Number(productId)]);
  return result.values || [];
}

export function summarize(records) {
  return records.reduce((total, record) => ({
    total_investment: total.total_investment + Number(record.total_cost),
    total_revenue: total.total_revenue + Number(record.revenue),
    total_profit: total.total_profit + Number(record.profit),
    total_qty_bought: total.total_qty_bought + Number(record.qty_bought),
    total_qty_sold: total.total_qty_sold + Number(record.qty_sold),
    total_qty_remaining: total.total_qty_remaining + Number(record.qty_remaining),
  }), { total_investment: 0, total_revenue: 0, total_profit: 0, total_qty_bought: 0, total_qty_sold: 0, total_qty_remaining: 0 });
}
