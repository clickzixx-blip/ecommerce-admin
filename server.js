require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./db");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const bannerRoutes = require("./routes/bannerRoutes");
const couponRoutes = require("./routes/couponRoutes");
const customerRoutes = require("./routes/customerRoutes");
const adminRoutes = require("./routes/adminRoutes");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const saleBannerRoutes = require("./routes/saleBanner.routes");
const auth = require("./middleware/auth");
const orderRoutes = require("./routes/orderRoutes");
const app = express();
app.use("/gallery", express.static(path.join(__dirname, "public/gallery")));

app.use(
  "/instagram",
  express.static(path.join(__dirname, "public/instagram"))
);
/* ================= UPLOAD FOLDER ================= */
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads", { recursive: true });
}

/* ================= MULTER ================= */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(
      null,
      Date.now() +
        "-" +
        Math.round(Math.random() * 1e9) +
        path.extname(file.originalname)
    ),
});

const upload = multer({ storage });
const categoryStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/categories");
  },
  filename: (req, file, cb) => {
    cb(
      null,
      "cat-" +
        Date.now() +
        path.extname(file.originalname)
    );
  },
});

const categoryUpload = multer({ storage: categoryStorage });
if (!fs.existsSync("uploads/categories")) {
  fs.mkdirSync("uploads/categories", { recursive: true });
}
/* ================= MIDDLEWARE ================= */
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use("/uploads", express.static("uploads"));
app.use(express.static("public"));
/* ================= ROUTES ================= */
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/banners", bannerRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/users", userRoutes);
app.use("/api/sale-banner", saleBannerRoutes);

/* ================= CREATE PRODUCT ================= */
app.post("/api/products", auth, upload.array("images", 5), (req, res) => {
  const { name, price, category_id, subcategory_id, description } = req.body;

  if (!name || !price || !category_id) {
    return res.status(400).json({ message: "Required fields missing" });
  }

  db.query(
    `INSERT INTO products (name, price, category_id, subcategory_id, description)
     VALUES (?,?,?,?,?)`,
    [name, price, category_id, subcategory_id || null, description],
    (err, result) => {
      if (err) return res.status(500).json(err);

      const productId = result.insertId;

      if (req.files && req.files.length > 0) {
        const values = req.files.map((file) => [
          productId,
          `/uploads/${file.filename}`,
        ]);

        db.query(
          "INSERT INTO product_images (product_id, image_url) VALUES ?",
          [values],
          (err2) => {
            if (err2) return res.status(500).json(err2);

            res.json({
              message: "Product created with images",
              productId,
            });
          }
        );
      } else {
        res.json({
          message: "Product created without images",
          productId,
        });
      }
    }
  );
});

/* ================= GET ALL PRODUCTS ================= */
app.get("/api/products", (req, res) => {
  db.query(
    `SELECT 
      p.*,
      c.name AS category_name,
      s.name AS subcategory_name,
      (SELECT image_url FROM product_images WHERE product_id = p.id LIMIT 1) AS image
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     LEFT JOIN subcategories s ON p.subcategory_id = s.id
     ORDER BY p.id DESC`,
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

/* ================= SINGLE PRODUCT ================= */
app.get("/api/products/:id", (req, res) => {
  const id = req.params.id;

  db.query(
    `SELECT p.*, c.name AS category_name, s.name AS subcategory_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     LEFT JOIN subcategories s ON p.subcategory_id = s.id
     WHERE p.id = ?`,
    [id],
    (err, productResult) => {
      if (err) return res.status(500).json(err);

      if (!productResult.length) {
        return res.status(404).json({ message: "Product not found" });
      }

      db.query(
        `SELECT image_url FROM product_images WHERE product_id = ?`,
        [id],
        (err2, images) => {
          if (err2) return res.status(500).json(err2);

          res.json({
            product: productResult[0],
            images: images.map((i) => i.image_url),
          });
        }
      );
    }
  );
});

/* ================= DELETE PRODUCT ================= */
app.delete("/api/products/:id", auth, (req, res) => {
  const id = req.params.id;

  db.query("DELETE FROM product_images WHERE product_id=?", [id], () => {
    db.query("DELETE FROM products WHERE id=?", [id], (err) => {
      if (err) return res.status(500).json(err);

      res.json({ message: "Product deleted successfully" });
    });
  });
});
/* ================= CATEGORY FILTER ================= */
app.get("/api/products/category/:id", (req, res) => {

  const sql = `
    SELECT 
      p.*,
      c.name AS category_name,
      s.name AS subcategory_name,

      (
        SELECT image_url
        FROM product_images
        WHERE product_id = p.id
        LIMIT 1
      ) AS image

    FROM products p

    LEFT JOIN categories c
    ON p.category_id = c.id

    LEFT JOIN subcategories s
    ON p.subcategory_id = s.id

    WHERE p.category_id = ?

    ORDER BY p.id DESC
  `;

  db.query(sql, [req.params.id], (err, result) => {

    if (err) {
      return res.status(500).json(err);
    }

    res.json(result);

  });

});



/* UPDATE PRODUCT */
app.put("/api/products/:id", auth, upload.array("images", 5), (req, res) => {
  const id = req.params.id;

  const {
    name,
    price,
    category_id,
    subcategory_id,
    description,
  } = req.body;

  const sql = `
    UPDATE products
    SET name=?, price=?, category_id=?, subcategory_id=?, description=?
    WHERE id=?
  `;

  db.query(
    sql,
    [name, price, category_id, subcategory_id || null, description, id],
    (err) => {
      if (err) return res.status(500).json(err);

      if (req.files && req.files.length > 0) {
        const values = req.files.map((file) => [
          id,
          `/uploads/${file.filename}`,
        ]);

        db.query(
          "INSERT INTO product_images (product_id, image_url) VALUES ?",
          [values],
          (err2) => {
            if (err2) return res.status(500).json(err2);

            return res.json({
              message: "Product updated with new images",
            });
          }
        );
      } else {
        return res.json({
          message: "Product updated without image change",
        });
      }
    }
  );
});
/* ================= REVIEWS ================= */

/* ADD REVIEW */
app.post("/api/reviews", (req, res) => {

  const { product_id, customer_name, rating, comment } = req.body;

  if (!product_id || !rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Invalid rating" });
  }

  if (!customer_name) {
    return res.status(400).json({ message: "Required fields missing" });
  }

  const sql = `
    INSERT INTO reviews (product_id, customer_name, rating, comment)
    VALUES (?,?,?,?)
  `;

  db.query(sql,
    [product_id, customer_name, rating, comment],
    (err, result) => {
      if (err) return res.status(500).json(err);

      res.json({
        message: "Review added",
        id: result.insertId
      });
    }
  );
});
/* GET AVG FIRST (IMPORTANT) */
app.get("/api/reviews/avg/:productId", (req, res) => {

  const sql = `
    SELECT 
      COUNT(*) as totalReviews,
      AVG(rating) as avgRating
    FROM reviews
    WHERE product_id = ?
  `;

  db.query(sql, [req.params.productId], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result[0]);
  });

});

/* THEN GET REVIEWS */
app.get("/api/reviews/:productId", (req, res) => {

  const sql = `
    SELECT *
    FROM reviews
    WHERE product_id = ?
    ORDER BY id DESC
  `;

  db.query(sql, [req.params.productId], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });

});
/* ================= CATEGORIES ================= */
app.post(
  "/api/categories",
  auth,
  categoryUpload.single("image"),
  (req, res) => {
    const { name } = req.body;

    const imagePath = req.file
      ? `/uploads/categories/${req.file.filename}`
      : null;

    db.query(
      "INSERT INTO categories(name, image) VALUES(?,?)",
      [name, imagePath],
      (err, result) => {
        if (err) return res.status(500).json(err);

        res.json({
          id: result.insertId,
          name,
          image: imagePath,
        });
      }
    );
  }
);

app.get("/api/categories", (req, res) => {
  db.query(
    "SELECT * FROM categories ORDER BY id DESC",
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});
app.put(
  "/api/categories/:id",
  auth,
  categoryUpload.single("image"),
  (req, res) => {

    const { name } = req.body;

    let sql="";
    let values=[];

    if(req.file){

      const image=
      `/uploads/categories/${req.file.filename}`;

      sql=
      "UPDATE categories SET name=?, image=? WHERE id=?";

      values=[
        name,
        image,
        req.params.id
      ];

    }else{

      sql=
      "UPDATE categories SET name=? WHERE id=?";

      values=[
        name,
        req.params.id
      ];

    }

    db.query(sql,values,(err)=>{

      if(err){
        return res.status(500).json(err);
      }

      res.json({
        message:"Category updated"
      });

    });

  }
);
/* DELETE CATEGORY */
app.delete("/api/categories/:id", auth, (req, res) => {

  db.query(
    "DELETE FROM categories WHERE id=?",
    [req.params.id],
    (err) => {

      if (err) {
        return res.status(500).json(err);
      }

      res.json({
        message: "Category deleted"
      });

    }
  );

});
/* ================= SUBCATEGORIES ================= */

app.post("/api/subcategories", auth, (req, res) => {
  const { name, category_id } = req.body;

  db.query(
    "INSERT INTO subcategories(name,category_id) VALUES(?,?)",
    [name, category_id],
    (err, result) => {
      if (err) return res.status(500).json(err);

      res.json({
        id: result.insertId,
        name,
        category_id
      });
    }
  );
});

app.get("/api/subcategories", (req, res) => {
  const sql = `
    SELECT sc.*, c.name AS category_name
    FROM subcategories sc
    LEFT JOIN categories c ON sc.category_id=c.id
    ORDER BY sc.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

app.get("/api/subcategories/category/:categoryId", (req, res) => {
  const sql = `
    SELECT *
    FROM subcategories
    WHERE category_id=?
    ORDER BY name ASC
  `;

  db.query(sql, [req.params.categoryId], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

/* ================= ORDERS ================= */

/* CREATE ORDER */

app.post("/api/orders", auth, (req, res) => {
  const {
    customer,
    phone,
    address,
    amount,
    payment_method,
    customer_id,
    items
  } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: "Cart items missing" });
  }
 if (!customer || !phone || !address) {
  return res.status(400).json({ message: "Customer details missing" });
}
  const finalAmount = parseFloat(amount) || 0;
const payment = payment_method || "COD";
  console.log("New Order:", {
    customer,
    phone,
    itemsCount: items.length,
    amount: finalAmount
  });

  const orderSql = `
    INSERT INTO orders
    (customer, phone, address, amount, status, payment_method, customer_id)
    VALUES (?,?,?,?,?,?,?)
  `;

  db.query(orderSql, [
    customer,
    phone,
    address,
    finalAmount,
    "Pending",
    payment,
    customer_id || null
  ], (err, result) => {
    if (err) return res.status(500).json(err);

    const orderId = result.insertId;

    const itemSql = `
      INSERT INTO order_items
      (order_id, product_id, product_name, price, quantity, color, size)
      VALUES ?
    `;

    const values = items.map(i => [
      orderId,
      i.product_id || i.id,
      i.product_name || i.name,
      i.price,
      i.quantity,
      i.color,
      i.size
    ]);

    db.query(itemSql, [values], (err2) => {
      if (err2) return res.status(500).json(err2);

      res.json({
        message: "Order placed successfully",
        orderId
      });
    });
  });
});
/* GET ORDERS (WITH AUTH) */
app.get("/api/orders", auth, (req, res) => {
  const sql = `
    SELECT
    o.*,
    c.name AS customer_name,
    c.email AS customer_email
    FROM orders o
    LEFT JOIN customers c
    ON o.customer_id = c.id
    ORDER BY o.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

/* UPDATE STATUS */
app.patch("/api/orders/:id/status", auth, (req, res) => {
  const { status } = req.body;

  db.query(
    "UPDATE orders SET status=? WHERE id=?",
    [status, req.params.id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Status updated" });
    }
  );
});

/* DELETE ORDER */
app.delete("/api/orders/:id", auth, (req, res) => {
  db.query(
    "DELETE FROM orders WHERE id=?",
    [req.params.id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Order deleted" });
    }
  );
});
/* GET SINGLE ORDER WITH ITEMS */
app.get("/api/orders/:id", auth, (req, res) => {

  const orderSql = `
    SELECT *
    FROM orders
    WHERE id = ?
  `;

  db.query(orderSql, [req.params.id], (err, orderResult) => {

    if (err) {
      return res.status(500).json(err);
    }

    if (orderResult.length === 0) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    const itemsSql = `
      SELECT *
      FROM order_items
      WHERE order_id = ?
    `;

    db.query(itemsSql, [req.params.id], (err2, itemResult) => {

      if (err2) {
        return res.status(500).json(err2);
      }

      res.json({
        order: orderResult[0],
        items: itemResult
      });

    });

  });

});
app.get("/api/orders/customer/:phone", auth, (req, res) => {
  const phone = req.params.phone;

  const sql = `
    SELECT * FROM orders
    WHERE phone = ?
    ORDER BY id DESC
  `;

  db.query(sql, [phone], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });
});
app.get("/api/orders/user/:customer_id", auth, (req, res) => {

  const customer_id = req.params.customer_id;

  const sql = `
    SELECT *
    FROM orders
    WHERE customer_id = ?
    ORDER BY id DESC
  `;

  db.query(sql, [customer_id], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });

});
/* ================= SERVER ================= */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("Server running on http://localhost:" + PORT);
});