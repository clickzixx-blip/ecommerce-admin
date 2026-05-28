const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");



/* ================= REGISTER ================= */
router.post("/register", async (req, res) => {

  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "Name, email, password required"
    });
  }

  const checkSql = "SELECT id FROM customers WHERE email=?";

  db.query(checkSql, [email], async (err, result) => {

    if (err) return res.status(500).json(err);

    if (result.length > 0) {
      return res.status(400).json({
        message: "Email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = `
      INSERT INTO customers
      (name,email,phone,password,status)
      VALUES (?,?,?,?, 'Active')
    `;

    db.query(
      sql,
      [name, email, phone || null, hashedPassword],
      (err) => {

        if (err) return res.status(500).json(err);

        res.json({
          message: "User registered successfully"
        });

      }
    );

  });

});

/* ================= LOGIN ================= */
router.post("/login", (req, res) => {

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password required"
    });
  }

  const sql = "SELECT * FROM customers WHERE email=?";

  db.query(sql, [email], async (err, result) => {

    if (err) return res.status(500).json(err);

    if (result.length === 0) {
      return res.status(400).json({
        message: "User not found"
      });
    }

    const user = result[0];

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid password"
      });
    }

    const token = jwt.sign(
      { id: user.id },
      "secretkey",
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  });

});



/* ================= GET ALL CUSTOMERS (ADMIN) ================= */
router.get("/", (req, res) => {

  const sql = `
    SELECT
      c.id,
      c.name,
      c.email,
      c.phone,
      c.status,
      COUNT(o.id) AS orders,
      COALESCE(SUM(o.amount),0) AS spent,
      MAX(o.date) AS last_order
    FROM customers c
    LEFT JOIN orders o ON c.id = o.customer_id
    GROUP BY c.id
    ORDER BY c.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

});



/* ================= STATS ================= */
router.get("/stats", (req, res) => {

  const sql = `
    SELECT
      COUNT(*) AS totalCustomers,
      SUM(CASE WHEN status='Active' THEN 1 ELSE 0 END) AS activeCustomers,
      SUM(CASE WHEN status='Blocked' THEN 1 ELSE 0 END) AS blockedCustomers
    FROM customers
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result[0]);
  });

});



/* ================= SINGLE CUSTOMER ================= */
router.get("/:id", (req, res) => {

  const sql = `
    SELECT
      c.id,
      c.name,
      c.email,
      c.phone,
      c.status,
      COUNT(o.id) AS orders,
      COALESCE(SUM(o.amount),0) AS spent,
      MAX(o.date) AS last_order
    FROM customers c
    LEFT JOIN orders o ON c.id = o.customer_id
    WHERE c.id = ?
    GROUP BY c.id, c.name, c.email, c.phone, c.status
  `;

  db.query(sql, [req.params.id], (err, result) => {
    if (err) return res.status(500).json(err);

    if (result.length === 0) {
      return res.status(404).json({
        message: "Customer not found"
      });
    }

    res.json(result[0]);
  });

});



/* ================= BLOCK / UNBLOCK ================= */
router.patch("/:id/block", (req, res) => {

  const sql = `
    UPDATE customers
    SET status =
      CASE
        WHEN status='Active' THEN 'Blocked'
        ELSE 'Active'
      END
    WHERE id=?
  `;

  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json(err);

    res.json({ message: "Status updated" });
  });

});



module.exports = router;