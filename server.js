const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("./script/myfs");

const app = express();
const PORT = process.env.PORT || 3000;

const USERS_FILE = path.join(__dirname, "data", "users.json");
const PRODUCTS_FILE = path.join(__dirname, "data", "products.json");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set("view engine", "ejs");
app.use(session({
  secret: "change-this-secret-to-random-string",
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 day
}));

// Helpers
function loadUsers() {
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function loadProducts() {
  return JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
}

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

// Middleware to expose user & cart count to all views
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.cartCount = req.session.cart
    ? req.session.cart.reduce((sum, item) => sum + item.qty, 0)
    : 0;
  next();
});

// Routes
app.get("/", (req, res) => {
  const products = loadProducts();
  const category = req.query.category || "All";
  const filtered = category === "All"
    ? products
    : products.filter(p => p.category.toLowerCase() === category.toLowerCase());
  res.render("index", { products: filtered, category });
});

app.get("/signup", (req, res) => {
  res.render("signup", { error: null });
});

app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.render("signup", { error: "All fields are required." });
  }
  if (password.length < 6) {
    return res.render("signup", { error: "Password must be at least 6 characters." });
  }
  const users = loadUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.render("signup", { error: "Email already registered." });
  }
  const hash = await bcrypt.hash(password, 10);
  const newUser = { id: Date.now().toString(), name, email, password: hash, createdAt: new Date().toISOString() };
  users.push(newUser);
  saveUsers(users);
  req.session.user = { id: newUser.id, name: newUser.name, email: newUser.email };
  req.session.cart = [];
  res.redirect("/dashboard");
});

app.get("/login", (req, res) => {
  res.render("login", { error: null });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const users = loadUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.render("login", { error: "Invalid email or password." });
  }
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    return res.render("login", { error: "Invalid email or password." });
  }
  req.session.user = { id: user.id, name: user.name, email: user.email };
  req.session.cart = req.session.cart || [];
  res.redirect("/dashboard");
});

app.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

app.get("/dashboard", requireAuth, (req, res) => {
  const products = loadProducts();
  const cart = req.session.cart || [];
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  res.render("dashboard", { products, cart, cartTotal });
});

// Cart actions
app.post("/cart/add", requireAuth, (req, res) => {
  const productId = parseInt(req.body.productId, 10);
  const products = loadProducts();
  const product = products.find(p => p.id === productId);
  if (!product) return res.redirect("/dashboard");

  req.session.cart = req.session.cart || [];
  const existing = req.session.cart.find(i => i.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    req.session.cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }
  res.redirect("/dashboard");
});

app.post("/cart/remove", requireAuth, (req, res) => {
  const productId = parseInt(req.body.productId, 10);
  req.session.cart = (req.session.cart || []).filter(i => i.id !== productId);
  res.redirect("/dashboard");
});

app.post("/checkout", requireAuth, (req, res) => {
  req.session.cart = [];
  res.redirect("/dashboard?order=success");
});

app.listen(PORT, () => {
  console.log(`Shop running at http://localhost:${PORT}`);
});
