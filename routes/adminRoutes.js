const express = require("express");
const router = express.Router();

const jwt = require("jsonwebtoken");
const roleAuth = require("../middleware/roleAuth");

const {
  createProduct,
  deleteProduct,
  getOrders
} = require("../controllers/adminController");

const SECRET = process.env.JWT_SECRET;

// ================= ADMIN LOGIN =================
router.post("/login", (req, res) => {
  let { email, password } = req.body;

  email = email.trim().toLowerCase();
  password = password.trim();

  const db = require("../db");

  db.query(
    "SELECT * FROM admins WHERE LOWER(email)=?",
    [email],
    (err, result) => {
      if (err) return res.status(500).json(err);

      if (result.length === 0) {
        return res.status(401).json({ message: "Invalid Email" });
      }

      const admin = result[0];

      if (admin.password !== password) {
        return res.status(401).json({ message: "Wrong Password" });
      }

      const token = jwt.sign(
        {
          id: admin.id,
          email: admin.email,
          role: "admin"
        },
        SECRET,
        { expiresIn: "1d" }
      );

      res.json({
  token,
  admin: {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: "admin"
  }
});
    }
  );
});

// ================= PROTECTED ROUTES =================
router.post("/create-product", roleAuth, createProduct);

router.delete("/product/:id", roleAuth, deleteProduct);

router.get("/orders", roleAuth, getOrders);

module.exports = router;