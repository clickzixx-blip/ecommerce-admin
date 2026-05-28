const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");



// ================= REGISTER =================
const registerUser = async (req, res) => {

try {

const { name, email, password } = req.body;

if (!name || !email || !password) {
return res.status(400).json({
message: "All fields required"
});
}

db.query(
"SELECT * FROM users WHERE LOWER(email)=?",
[email],
async (err, result) => {

if (err) {
return res.status(500).json(err);
}

if (result.length > 0) {
return res.status(400).json({
message: "User already exists"
});
}

const hashedPassword = await bcrypt.hash(password, 10);

db.query(
"INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)",
[name, email, hashedPassword, "user"],
(err, data) => {

if (err) {
return res.status(500).json(err);
}

res.status(201).json({
message: "User registered successfully"
});

}
);

}
);

} catch (err) {

console.log(err);

res.status(500).json({
message: "Server Error"
});

}

};




// ================= LOGIN =================
const loginUser = (req, res) => {

try {

const { email, password } = req.body;

db.query(
"SELECT * FROM users WHERE LOWER(email)=?",
[email],
async (err, result) => {

if (err) {
return res.status(500).json(err);
}

if (result.length === 0) {
return res.status(400).json({
message: "Invalid email or password"
});
}

const user = result[0];

const isMatch = await bcrypt.compare(
password,
user.password
);

if (!isMatch) {
return res.status(400).json({
message: "Invalid email or password"
});
}

const token = jwt.sign(
  {
    id: user.id,
    email: user.email
  },
  process.env.JWT_SECRET,
  {
    expiresIn: "7d"
  }
);

res.json({
token,
user: {
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role
}
});

}
);

} catch (err) {

console.log(err);

res.status(500).json({
message: "Server Error"
});

}

};

module.exports = {
registerUser,
loginUser
};