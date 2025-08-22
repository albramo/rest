import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";
import nodemailer from "nodemailer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });
const app = express();
app.use(cors());
app.use(express.json());

// MySQL pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "resdb",
  port: Number(process.env.DB_PORT || 3306),
  connectionLimit: 10,
});

// Test database connection
pool.getConnection()
  .then(connection => {
    console.log("✅ Database connected successfully");
    connection.release();
  })
  .catch(err => {
    console.error("❌ Database connection failed:", err.message);
  });

async function ensureSchema() {
  console.log("🏗️ Ensuring database schema...");
  
  // Check if table exists and has required columns
  let conn = await pool.getConnection();
  try {
    const [columns] = await conn.query("SHOW COLUMNS FROM menu_items LIKE 'isFeatured'");
    if (columns.length === 0) {
      console.log("⚠️ Adding missing isFeatured column...");
      await conn.query("ALTER TABLE menu_items ADD COLUMN isFeatured TINYINT(1) DEFAULT 0");
      console.log("✅ isFeatured column added");
    }

    // Ensure orders table has tracking-related columns
    const [orderCodeCol] = await conn.query("SHOW COLUMNS FROM orders LIKE 'orderCode'");
    if (orderCodeCol.length === 0) {
      console.log("⚠️ Adding missing orderCode column to orders...");
      await conn.query("ALTER TABLE orders ADD COLUMN orderCode VARCHAR(16) UNIQUE AFTER id");
      console.log("✅ orderCode column added");
    }

    const [orderCodeExpCol] = await conn.query("SHOW COLUMNS FROM orders LIKE 'orderCodeExpiresAt'");
    if (orderCodeExpCol.length === 0) {
      console.log("⚠️ Adding missing orderCodeExpiresAt column to orders...");
      await conn.query("ALTER TABLE orders ADD COLUMN orderCodeExpiresAt DATETIME NULL AFTER orderCode");
      console.log("✅ orderCodeExpiresAt column added");
    }

    const [customerEmailCol] = await conn.query("SHOW COLUMNS FROM orders LIKE 'customerEmail'");
    if (customerEmailCol.length === 0) {
      console.log("⚠️ Adding missing customerEmail column to orders...");
      await conn.query("ALTER TABLE orders ADD COLUMN customerEmail VARCHAR(255) NULL AFTER customerPhone");
      console.log("✅ customerEmail column added");
    }

    const [customerAddressCol] = await conn.query("SHOW COLUMNS FROM orders LIKE 'customerAddress'");
    if (customerAddressCol.length === 0) {
      console.log("⚠️ Adding missing customerAddress column to orders...");
      await conn.query("ALTER TABLE orders ADD COLUMN customerAddress TEXT NULL AFTER customerEmail");
      console.log("✅ customerAddress column added");
    }
  } catch (err) {
    console.log("📋 Creating new menu_items table...");
  } finally {
    conn.release();
  }
  
  const createMenuTable = `
    CREATE TABLE IF NOT EXISTS menu_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      price DECIMAL(10,2) NOT NULL,
      image VARCHAR(512) DEFAULT '/placeholder.svg',
      category VARCHAR(128) DEFAULT 'General',
      isVegetarian TINYINT(1) DEFAULT 0,
      isSpicy TINYINT(1) DEFAULT 0,
      isFeatured TINYINT(1) DEFAULT 0,
      rating DECIMAL(3,1) DEFAULT 4.8,
      prepTime VARCHAR(64) DEFAULT '15-20 min',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  
  const createOrdersTable = `
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      orderCode VARCHAR(16) UNIQUE,
      orderCodeExpiresAt DATETIME NULL,
      customerName VARCHAR(255) NOT NULL,
      customerPhone VARCHAR(20) NOT NULL,
      customerEmail VARCHAR(255) NULL,
      customerAddress TEXT NULL,
      totalAmount DECIMAL(10,2) NOT NULL,
      status ENUM('pending', 'preparing', 'ready', 'delivering', 'delivered', 'cancelled') DEFAULT 'pending',
      orderType ENUM('dine-in', 'takeaway', 'delivery') DEFAULT 'dine-in',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  
  const createOrderItemsTable = `
    CREATE TABLE IF NOT EXISTS order_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      orderId INT NOT NULL,
      menuItemId INT NULL,
      name VARCHAR(255) NOT NULL,
      quantity INT NOT NULL DEFAULT 1,
      price DECIMAL(10,2) NOT NULL,
      FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (menuItemId) REFERENCES menu_items(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  const createSettingsTable = `
    CREATE TABLE IF NOT EXISTS settings (
      skey VARCHAR(64) PRIMARY KEY,
      svalue VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  
  const createDiningTablesTable = `
    CREATE TABLE IF NOT EXISTS dining_tables (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(16) NOT NULL UNIQUE,
      floor VARCHAR(32) NOT NULL DEFAULT 'ground',
      seats INT NOT NULL DEFAULT 4
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  const createReservationsTable = `
    CREATE TABLE IF NOT EXISTS reservations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tableId INT NOT NULL,
      customerName VARCHAR(255) NOT NULL,
      customerPhone VARCHAR(20) NOT NULL,
      partySize INT NOT NULL DEFAULT 2,
      startTime DATETIME NOT NULL,
      endTime DATETIME NOT NULL,
      status ENUM('reserved','seated','completed','cancelled') DEFAULT 'reserved',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tableId) REFERENCES dining_tables(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  const createNewsletterSubscribersTable = `
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      isActive TINYINT(1) DEFAULT 1,
      subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  
  conn = await pool.getConnection();
  try {
    console.log("📋 Creating menu_items table...");
    await conn.query(createMenuTable);
    console.log("📋 Creating orders table...");
    await conn.query(createOrdersTable);
    // Ensure orders.status enum includes 'delivering'
    try {
      const [statusCol] = await conn.query("SHOW COLUMNS FROM orders LIKE 'status'");
      const type = statusCol[0]?.Type || '';
      if (!type.includes("'delivering'")) {
        console.log("⚠️ Migrating orders.status enum to include 'delivering'...");
        await conn.query("ALTER TABLE orders MODIFY COLUMN status ENUM('pending','preparing','ready','delivering','delivered','cancelled') DEFAULT 'pending'");
        console.log("✅ orders.status enum updated");
      }
    } catch (e) {
      console.warn("Could not verify/alter orders.status enum:", e?.message || e);
    }
    console.log("📋 Creating order_items table...");
    await conn.query(createOrderItemsTable);
    console.log("📋 Creating settings table...");
    await conn.query(createSettingsTable);
    console.log("📋 Creating dining_tables table...");
    await conn.query(createDiningTablesTable);
    console.log("📋 Creating reservations table...");
    await conn.query(createReservationsTable);
    console.log("📋 Creating newsletter_subscribers table...");
    await conn.query(createNewsletterSubscribersTable);
    console.log("✅ Database schema ensured successfully");
  } catch (err) {
    console.error("❌ Error ensuring schema:", err);
    throw err;
  } finally {
    conn.release();
  }
}

function mapRowToItem(row) {
  return {
    id: String(row.id),
    name: row.name,
    description: row.description || "",
    price: Number(row.price),
    image: row.image || "/placeholder.svg",
    category: row.category || "General",
    isVegetarian: Boolean(row.isVegetarian),
    isSpicy: Boolean(row.isSpicy),
    isFeatured: Boolean(row.isFeatured),
    rating: row.rating != null ? Number(row.rating) : 4.8,
    prepTime: row.prepTime || "15-20 min",
  };
}

function mapRowToOrder(row, items = []) {
  return {
    id: String(row.id),
    orderCode: row.orderCode || undefined,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail || undefined,
    customerAddress: row.customerAddress || undefined,
    items: items,
    totalAmount: Number(row.totalAmount),
    status: row.status,
    orderType: row.orderType,
    createdAt: row.created_at,
    notes: row.notes,
  };
}

function generateRandomOrderCode() {
  const random = Math.floor(Math.random() * 100000); // 0..99999
  const padded = String(random).padStart(5, '0');
  return `ORD${padded}`; // e.g., ORD12345
}

async function generateUniqueOrderCode(conn) {
  // Try a few times to avoid collision
  for (let i = 0; i < 10; i++) {
    const code = generateRandomOrderCode();
    const [rows] = await conn.query("SELECT id FROM orders WHERE orderCode = ? LIMIT 1", [code]);
    if (rows.length === 0) return code;
  }
  // Fallback to timestamp-based
  return `ORD${Date.now().toString().slice(-5)}`;
}

function mapRowToTable(row) {
  return {
    id: String(row.id),
    name: row.name,
    floor: row.floor,
    seats: Number(row.seats)
  };
}

// Email configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'your-app-password'
  }
});

async function sendNewsletterEmail(subscribers, subject, htmlContent) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: subscribers.join(', '),
      subject: subject,
      html: htmlContent
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Newsletter email sent successfully');
    return result;
  } catch (error) {
    console.error('❌ Error sending newsletter email:', error);
    throw error;
  }
}

function mapRowToReservation(row) {
  return {
    id: String(row.id),
    tableId: String(row.tableId),
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    partySize: Number(row.partySize),
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at
  };
}

async function ensureDefaultTablesSeeded() {
  const conn = await pool.getConnection();
  try {
    const [countRows] = await conn.query("SELECT COUNT(*) AS cnt FROM dining_tables");
    if (countRows[0].cnt > 0) return; // already seeded
    console.log("🌱 Seeding default dining tables...");
    const tables = [
      // ground floor
      ['T1','ground',2], ['T2','ground',4], ['T3','ground',2], ['T4','ground',4],
      ['T5','ground',2], ['T6','ground',6], ['T7','ground',2], ['T8','ground',2], ['T9','ground',2],
      ['T10','ground',2], ['T11','ground',4], ['T12','ground',4], ['T13','ground',4]
    ];
    for (const [name, floor, seats] of tables) {
      await conn.query("INSERT INTO dining_tables (name, floor, seats) VALUES (?, ?, ?)", [name, floor, seats]);
    }
    console.log("✅ Default tables seeded");
  } finally {
    conn.release();
  }
}

async function loadSettings() {
  await ensureSchema();
  const defaults = { openingTime: 12, closingTime: 22, intervalMinutes: 30, defaultDuration: 90 };
  const [rows] = await pool.query("SELECT skey, svalue FROM settings");
  const acc = { ...defaults };
  for (const r of rows) {
    if (r.skey === 'openingTime' || r.skey === 'closingTime' || r.skey === 'intervalMinutes' || r.skey === 'defaultDuration') {
      acc[r.skey] = Number(r.svalue);
    }
  }
  return acc;
}

async function saveSettings(partial) {
  await ensureSchema();
  const entries = Object.entries(partial).filter(([k,v]) => ['openingTime','closingTime','intervalMinutes','defaultDuration'].includes(k) && typeof v !== 'undefined');
  if (entries.length === 0) return;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const [k,v] of entries) {
      await conn.query("REPLACE INTO settings (skey, svalue) VALUES (?, ?)", [k, String(v)]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// Menu API endpoints
app.get("/api/menu", async (req, res) => {
  console.log("🍽️ GET /api/menu requested");
  try {
    console.log("📋 Ensuring database schema...");
    await ensureSchema();
    console.log("🔍 Querying menu items...");
    const [rows] = await pool.query("SELECT * FROM menu_items ORDER BY id DESC");
    console.log(`✅ Found ${rows?.length || 0} menu items`);
    const items = (rows || []).map(mapRowToItem);
    res.json(items);
  } catch (err) {
    console.error("❌ Error in /api/menu:", err);
    res.status(500).json({ 
      message: "Failed to load menu",
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

// Featured menu endpoint - returns exactly 3 items
app.get("/api/menu/featured", async (req, res) => {
  console.log("🌟 GET /api/menu/featured requested");
  try {
    await ensureSchema();
    
    // First: Get featured items (max 3)
    let [featuredRows] = await pool.query(`
      SELECT * FROM menu_items 
      WHERE isFeatured = 1 
      ORDER BY rating DESC, id DESC 
      LIMIT 3
    `);
    console.log(`⭐ Found ${featuredRows.length} featured items`);
    
    // If we don't have 3 featured items, fill with highest rated
    if (featuredRows.length < 3) {
      const remainingCount = 3 - featuredRows.length;
      console.log(`🔍 Need ${remainingCount} more items, getting top rated...`);
      
      const [topRatedRows] = await pool.query(`
        SELECT * FROM menu_items 
        WHERE isFeatured = 0 
        ORDER BY rating DESC, id DESC 
        LIMIT ?
      `, [remainingCount]);
      
      console.log(`🏆 Found ${topRatedRows.length} top rated items`);
      featuredRows = [...featuredRows, ...topRatedRows];
    }
    
    console.log(`🎯 Total items to return: ${featuredRows.length}`);
    const items = featuredRows.map(mapRowToItem);
    res.json(items);
  } catch (err) {
    console.error("❌ Error in /api/menu/featured:", err);
    res.status(500).json({ message: "Failed to load featured menu" });
  }
});

// Get featured items count for admin
app.get("/api/menu/featured/count", async (req, res) => {
  try {
    await ensureSchema();
    const [rows] = await pool.query(`
      SELECT COUNT(*) as count FROM menu_items WHERE isFeatured = 1
    `);
    res.json({ count: rows[0].count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get featured count" });
  }
});

// Get all featured items for admin
app.get("/api/menu/featured/admin", async (req, res) => {
  try {
    await ensureSchema();
    const [rows] = await pool.query(`
      SELECT * FROM menu_items 
      WHERE isFeatured = 1 
      ORDER BY rating DESC, id DESC
    `);
    const items = rows.map(mapRowToItem);
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get featured items" });
  }
});

app.post("/api/menu", async (req, res) => {
  const { name, description = "", price, image = "/placeholder.svg", category = "General", isVegetarian = false, isSpicy = false, isFeatured = false, rating = 4.8, prepTime = "15-20 min" } = req.body || {};
  if (!name || typeof price !== "number") {
    return res.status(400).json({ message: "name and numeric price are required" });
  }
  
  // Check if trying to add featured item when we already have 3
  if (isFeatured) {
    console.log("🔒 Checking featured items limit...");
    try {
      await ensureSchema();
      const [countRows] = await pool.query(`
        SELECT COUNT(*) as count FROM menu_items WHERE isFeatured = 1
      `);
      const currentCount = countRows[0].count;
      console.log(`📊 Current featured items: ${currentCount}`);
      
      if (currentCount >= 3) {
        console.log("❌ Featured items limit reached!");
        return res.status(400).json({ 
          message: "Cannot add more featured items. Maximum 3 featured items allowed.",
          currentCount: currentCount,
          maxAllowed: 3
        });
      }
      console.log("✅ Featured items limit check passed");
    } catch (err) {
      console.error("❌ Error checking featured count:", err);
      return res.status(500).json({ message: "Failed to validate featured count" });
    }
  }
  
  try {
    await ensureSchema();
    const [result] = await pool.query(
      `INSERT INTO menu_items (name, description, price, image, category, isVegetarian, isSpicy, isFeatured, rating, prepTime)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, price, image, category, isVegetarian ? 1 : 0, isSpicy ? 1 : 0, isFeatured ? 1 : 0, rating, prepTime]
    );
    const insertId = result.insertId;
    const [rows] = await pool.query("SELECT * FROM menu_items WHERE id = ?", [insertId]);
    const created = mapRowToItem(rows[0]);
    
    // Send newsletter notification to subscribers
    try {
      await notifySubscribersAboutNewMenuItem(created);
    } catch (error) {
      console.error("Failed to send newsletter notification:", error);
      // Don't fail the request if newsletter fails
    }
    
    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create item" });
  }
});

app.put("/api/menu/:id", async (req, res) => {
  const { id } = req.params;
  const allowed = ["name", "description", "price", "image", "category", "isVegetarian", "isSpicy", "isFeatured", "rating", "prepTime"];
  const entries = Object.entries(req.body || {}).filter(([k, v]) => allowed.includes(k));
  if (entries.length === 0) return res.status(400).json({ message: "No valid fields to update" });
  
  // Check if trying to make item featured when we already have 3
  const isFeaturedUpdate = entries.find(([k, v]) => k === "isFeatured" && v === true);
  if (isFeaturedUpdate) {
    console.log("🔒 Checking featured items limit for update...");
    try {
      await ensureSchema();
      const [countRows] = await pool.query(`
        SELECT COUNT(*) as count FROM menu_items WHERE isFeatured = 1 AND id != ?
      `, [id]);
      const currentCount = countRows[0].count;
      console.log(`📊 Current featured items (excluding current): ${currentCount}`);
      
      if (currentCount >= 3) {
        console.log("❌ Featured items limit reached for update!");
        return res.status(400).json({ 
          message: "Cannot make this item featured. Maximum 3 featured items allowed.",
          currentCount: currentCount,
          maxAllowed: 3
        });
      }
      console.log("✅ Featured items limit check passed for update");
    } catch (err) {
      console.error("❌ Error checking featured count for update:", err);
      return res.status(500).json({ message: "Failed to validate featured count" });
    }
  }
  
  const sets = [];
  const values = [];
  for (const [key, value] of entries) {
    if (key === "isVegetarian" || key === "isSpicy" || key === "isFeatured") {
      sets.push(`${key} = ?`);
      values.push(value ? 1 : 0);
    } else {
      sets.push(`${key} = ?`);
      values.push(value);
    }
  }
  values.push(id);
  try {
    await ensureSchema();
    const [result] = await pool.query(`UPDATE menu_items SET ${sets.join(", ")} WHERE id = ?`, values);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Item not found" });
    const [rows] = await pool.query("SELECT * FROM menu_items WHERE id = ?", [id]);
    res.json(mapRowToItem(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update item" });
  }
});

app.delete("/api/menu/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await ensureSchema();
    const [result] = await pool.query("DELETE FROM menu_items WHERE id = ?", [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Item not found" });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete item" });
  }
});

// Orders API endpoints
app.get("/api/orders", async (req, res) => {
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    const [orderRows] = await pool.query("SELECT * FROM orders ORDER BY created_at DESC");
    const orders = [];
    
    for (const orderRow of orderRows) {
      const [itemRows] = await pool.query(
        "SELECT * FROM order_items WHERE orderId = ?",
        [orderRow.id]
      );
      const items = itemRows.map(item => ({
        id: String(item.id),
        menuItemId: String(item.menuItemId),
        name: item.name,
        quantity: item.quantity,
        price: Number(item.price),
      }));
      orders.push(mapRowToOrder(orderRow, items));
    }
    
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load orders" });
  }
});

app.post("/api/orders", async (req, res) => {
  const { customerName, customerPhone, customerEmail, customerAddress, items, totalAmount, orderType = "dine-in", notes } = req.body || {};
  if (!customerName || !customerPhone || !items || !Array.isArray(items) || items.length === 0 || typeof totalAmount !== "number") {
    return res.status(400).json({ message: "customerName, customerPhone, items array, and numeric totalAmount are required" });
  }
  
  const conn = await pool.getConnection();
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    await conn.beginTransaction();
    
    // Generate order code and expiry (valid for 1 day)
    const orderCode = await generateUniqueOrderCode(conn);
    const [expiryRow] = await conn.query("SELECT NOW() + INTERVAL 1 DAY AS expiresAt");
    const expiresAt = expiryRow[0].expiresAt;

    // Create order
    const [orderResult] = await conn.query(
      `INSERT INTO orders (orderCode, orderCodeExpiresAt, customerName, customerPhone, customerEmail, customerAddress, totalAmount, orderType, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderCode, expiresAt, customerName, customerPhone, customerEmail || null, customerAddress || null, totalAmount, orderType, notes]
    );
    const orderId = orderResult.insertId;
    
    // Create order items
    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items (orderId, menuItemId, name, quantity, price)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.menuItemId, item.name, item.quantity, item.price]
      );
    }
    
    await conn.commit();
    
    // Return created order
    const [orderRows] = await conn.query("SELECT * FROM orders WHERE id = ?", [orderId]);
    const [itemRows] = await conn.query("SELECT * FROM order_items WHERE orderId = ?", [orderId]);
    const orderItems = itemRows.map(item => ({
      id: String(item.id),
      menuItemId: String(item.menuItemId),
      name: item.name,
      quantity: item.quantity,
      price: Number(item.price),
    }));
    
    const created = mapRowToOrder(orderRows[0], orderItems);
    res.status(201).json(created);
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: "Failed to create order" });
  } finally {
    conn.release();
  }
});

app.put("/api/orders/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  
  if (!status || !["pending", "preparing", "ready", "delivering", "delivered", "cancelled"].includes(status)) {
    return res.status(400).json({ message: "Valid status is required" });
  }
  
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    const [result] = await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Order not found" });
    
    // Return updated order
    const [orderRows] = await pool.query("SELECT * FROM orders WHERE id = ?", [id]);
    const [itemRows] = await pool.query("SELECT * FROM order_items WHERE orderId = ?", [id]);
    const orderItems = itemRows.map(item => ({
      id: String(item.id),
      menuItemId: String(item.menuItemId),
      name: item.name,
      quantity: item.quantity,
      price: Number(item.price),
    }));
    
    const updated = mapRowToOrder(orderRows[0], orderItems);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update order" });
  }
});

// Track order by orderCode (only valid if not expired)
app.get("/api/orders/track/:code", async (req, res) => {
  const { code } = req.params;
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    const [orderRows] = await pool.query(
      "SELECT * FROM orders WHERE orderCode = ? AND (orderCodeExpiresAt IS NULL OR orderCodeExpiresAt >= NOW()) LIMIT 1",
      [code]
    );
    if (!orderRows || orderRows.length === 0) {
      return res.status(404).json({ message: "Order not found or code expired" });
    }
    const order = orderRows[0];
    const [itemRows] = await pool.query("SELECT * FROM order_items WHERE orderId = ?", [order.id]);
    const items = itemRows.map(item => ({
      id: String(item.id),
      menuItemId: String(item.menuItemId),
      name: item.name,
      quantity: item.quantity,
      price: Number(item.price),
    }));
    res.json(mapRowToOrder(order, items));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to track order" });
  }
});

// Tables availability endpoint
app.get("/api/tables", async (req, res) => {
  const at = req.query.at ? new Date(String(req.query.at)) : new Date();
  const atIso = new Date(at.getTime() - at.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' ');
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    const settings = await loadSettings();
    const [rows] = await pool.query("SELECT * FROM dining_tables ORDER BY id ASC");
    const tables = rows.map(mapRowToTable);
    const [occRows] = await pool.query(
      `SELECT tableId, COUNT(*) AS cnt FROM reservations 
       WHERE status IN ('reserved','seated') AND startTime <= ? AND endTime > ?
       GROUP BY tableId`, [atIso, atIso]
    );
    const occupiedByTable = new Map(occRows.map(r => [String(r.tableId), Number(r.cnt)]));
    const result = tables.map(t => ({
      ...t,
      status: occupiedByTable.get(t.id) ? 'occupied' : 'available'
    }));
    res.json({ at: atIso, tables: result, settings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load tables" });
  }
});

// List reservations
app.get("/api/reservations", async (req, res) => {
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    let sql = "SELECT * FROM reservations ORDER BY startTime DESC LIMIT 200";
    const params = [];
    if (req.query.date) {
      sql = "SELECT * FROM reservations WHERE DATE(startTime) = ? ORDER BY startTime DESC";
      params.push(String(req.query.date));
    }
    const [rows] = await pool.query(sql, params);
    const reservations = rows.map(mapRowToReservation);
    res.json(reservations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load reservations" });
  }
});

// Settings endpoints
app.get("/api/settings", async (req, res) => {
  try {
    const settings = await loadSettings();
    res.json(settings);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to load settings" });
  }
});

app.put("/api/settings", async (req, res) => {
  try {
    await saveSettings(req.body || {});
    const settings = await loadSettings();
    res.json(settings);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to save settings" });
  }
});

// Create reservation
app.post("/api/reservations", async (req, res) => {
  const { tableId, customerName, customerPhone, partySize = 2, startTime, durationMinutes = 90, notes } = req.body || {};
  if (!tableId || !customerName || !customerPhone || !startTime) {
    return res.status(400).json({ message: "tableId, customerName, customerPhone, startTime are required" });
  }
  const conn = await pool.getConnection();
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    await conn.beginTransaction();

    const [endRow] = await conn.query("SELECT (TIMESTAMP(?) + INTERVAL ? MINUTE) AS endTime", [startTime, durationMinutes]);
    const endTime = endRow[0].endTime;

    // Conflict check
    const [conflictRows] = await conn.query(
      `SELECT id FROM reservations WHERE tableId = ? AND status IN ('reserved','seated')
       AND NOT (endTime <= ? OR startTime >= ?) LIMIT 1`,
      [tableId, startTime, endTime]
    );
    if (conflictRows.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: "Time slot not available for this table" });
    }

    const [result] = await conn.query(
      `INSERT INTO reservations (tableId, customerName, customerPhone, partySize, startTime, endTime, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, 'reserved', ?)`,
      [tableId, customerName, customerPhone, partySize, startTime, endTime, notes || null]
    );

    await conn.commit();

    const [rows] = await conn.query("SELECT * FROM reservations WHERE id = ?", [result.insertId]);
    res.status(201).json(mapRowToReservation(rows[0]));
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: "Failed to create reservation" });
  } finally {
    conn.release();
  }
});

// Update reservation status or details
app.put("/api/reservations/:id", async (req, res) => {
  const { id } = req.params;
  const { status, tableId, startTime, endTime, partySize, notes } = req.body || {};
  const allowedStatuses = ['reserved','seated','completed','cancelled'];
  try {
    await ensureSchema();
    await ensureDefaultTablesSeeded();
    const sets = [];
    const values = [];
    if (status) {
      if (!allowedStatuses.includes(status)) return res.status(400).json({ message: "Invalid status" });
      sets.push("status = ?");
      values.push(status);
    }
    if (tableId) { sets.push("tableId = ?"); values.push(tableId); }
    if (startTime) { sets.push("startTime = ?"); values.push(startTime); }
    if (endTime) { sets.push("endTime = ?"); values.push(endTime); }
    if (partySize) { sets.push("partySize = ?"); values.push(partySize); }
    if (notes !== undefined) { sets.push("notes = ?"); values.push(notes); }
    if (sets.length === 0) return res.status(400).json({ message: "No fields to update" });
    values.push(id);
    const [result] = await pool.query(`UPDATE reservations SET ${sets.join(', ')} WHERE id = ?`, values);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Reservation not found" });
    const [rows] = await pool.query("SELECT * FROM reservations WHERE id = ?", [id]);
    res.json(mapRowToReservation(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update reservation" });
  }
});

// Newsletter subscription endpoints
app.post("/api/newsletter/subscribe", async (req, res) => {
  const { email } = req.body || {};
  if (!email || !email.includes('@')) {
    return res.status(400).json({ message: "Valid email is required" });
  }
  
  const conn = await pool.getConnection();
  try {
    await ensureSchema();
    await conn.query(
      "INSERT INTO newsletter_subscribers (email) VALUES (?) ON DUPLICATE KEY UPDATE isActive = 1",
      [email]
    );
    res.json({ message: "Successfully subscribed to newsletter" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to subscribe" });
  } finally {
    conn.release();
  }
});

app.post("/api/newsletter/unsubscribe", async (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }
  
  const conn = await pool.getConnection();
  try {
    await ensureSchema();
    await conn.query(
      "UPDATE newsletter_subscribers SET isActive = 0 WHERE email = ?",
      [email]
    );
    res.json({ message: "Successfully unsubscribed from newsletter" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to unsubscribe" });
  } finally {
    conn.release();
  }
});

// Function to send newsletter when new menu item is added
async function notifySubscribersAboutNewMenuItem(menuItem) {
  try {
    const conn = await pool.getConnection();
    const [subscribers] = await conn.query(
      "SELECT email FROM newsletter_subscribers WHERE isActive = 1"
    );
    conn.release();
    
    if (subscribers.length === 0) {
      console.log("No active subscribers to notify");
      return;
    }
    
    const subscriberEmails = subscribers.map(s => s.email);
    const subject = `🍽️ New Dish Alert: ${menuItem.name} at TasteHub!`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d97706;">🍽️ New Dish Alert!</h2>
        <p>Hello from TasteHub!</p>
        <p>We're excited to announce our newest addition to the menu:</p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #1f2937; margin-top: 0;">${menuItem.name}</h3>
          <p style="color: #6b7280;">${menuItem.description}</p>
          <p style="color: #d97706; font-weight: bold; font-size: 18px;">$${menuItem.price.toFixed(2)}</p>
          ${menuItem.category ? `<p style="color: #6b7280;"><strong>Category:</strong> ${menuItem.category}</p>` : ''}
        </div>
        
        <p>Come and try this delicious new dish! We can't wait to see you.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 14px;">
            Best regards,<br>
            The TasteHub Team
          </p>
        </div>
      </div>
    `;
    
    await sendNewsletterEmail(subscriberEmails, subject, htmlContent);
  } catch (error) {
    console.error("Failed to notify subscribers about new menu item:", error);
  }
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 API server listening on http://localhost:${PORT}`);
  console.log(`📊 Database connection pool created`);
  console.log(`🔗 Proxy configured: /api -> http://localhost:${PORT}`);
});


