require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// אם הפרונט שלך רץ על 5173 (Vite), זה בסדר:
//app.use(cors());
app.use(cors({
  origin: ["http://localhost:5173", "https://event-expenses-app.vercel.app"],
  credentials: true
}));

app.use(express.json());

// ----- MongoDB -----
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✔ Connected to MongoDB Atlas"))
  .catch((err) => console.error("Mongo error:", err));

// ----- MODELS -----
const Event = require("./models/Event");

// =============================
//      EVENTS API (REST)
// =============================

// Get all events
app.get("/api/events", async (req, res) => {
  try {
    const events = await Event.find();
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Create new event
app.post("/api/events", async (req, res) => {
  try {
    const event = new Event({
    // השמות פה חייבים להתאים לפרונט שלך!
      name: req.body.name,
      date: req.body.date || "",
      notes: req.body.notes || "",
      expenses: []
    });

    await event.save();
    res.json(event);

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Failed to create event" });
  }
});

// Get event by ID
app.get("/api/events/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    res.json(event);
  } catch (err) {
    res.status(404).json({ error: "Event not found" });
  }
});

// Add expense
app.post("/api/events/:id/expenses", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    const expense = {
      description: req.body.description,
      category: req.body.category,
      amount: req.body.amount,
      status: req.body.status || "unpaid",
      paymentMethod: req.body.paymentMethod || "other",
      notes: req.body.notes || ""
    };

    event.expenses.push(expense);
    await event.save();

    // מחזירים רק את ההוצאה שהוספנו
    res.json(event.expenses[event.expenses.length - 1]);

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Failed to add expense" });
  }
});

// Update expense
app.put("/api/events/:id/expenses/:expenseId", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    const expense = event.expenses.id(req.params.expenseId);

    if (!expense) {
      return res.status(404).json({ error: "Expense not found" });
    }

    expense.description = req.body.description;
    expense.category = req.body.category;
    expense.amount = req.body.amount;
    expense.status = req.body.status;
    expense.paymentMethod = req.body.paymentMethod;
    expense.notes = req.body.notes;

    await event.save();

    res.json(expense);

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Failed to update expense" });
  }
});

// Delete expense
app.delete("/api/events/:id/expenses/:expenseId", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    event.expenses = event.expenses.filter(
      (exp) => exp._id.toString() !== req.params.expenseId
    );

    await event.save();
    res.json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Failed to delete expense" });
  }
});

// Delete whole event
app.delete("/api/events/:id", async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: "Failed to delete event" });
  }
});

// ----- SERVER -----
const PORT = process.env.PORT || 4000;
const User = require("./models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

app.post("/api/users/register", async (req, res) => {
  try {
    const { name, password, email, phone } = req.body;
    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ name, password: hashed, email, phone });
    await user.save();
    res.json({ success: true });
 // } catch (err) {
  //  res.status(400).json({ error: "שגיאה בהרשמה" });
 // }
 } catch (err) {
    console.error("Register error:", err.message);  // ← שורה חדשה
    res.status(400).json({ error: err.message });
  }
});

app.post("/api/users/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "משתמש לא נמצא" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: "סיסמה שגויה" });
    const token = jwt.sign({ id: user._id }, "secret123", { expiresIn: "7d" });
    res.json({ token, user });
  } catch (err) {
    res.status(400).json({ error: "שגיאה בהתחברות" });
  }
});
// מודל Cart
const CartSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  items: [{
    productId: String,
    Name: String,
    price: Number,
    quantity: Number,
    url: String
  }]
});
const Cart = mongoose.model('Cart', CartSchema);

// middleware לבדיקת טוקן
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "לא מחובר" });
  try {
    req.user = jwt.verify(token, "secret123");
    next();
  } catch {
    res.status(401).json({ error: "טוקן לא תקין" });
  }
};

// GET /api/users/me
app.get("/api/users/me", authMiddleware, async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");
  res.json(user);
});

// GET /api/users/logout
app.get("/api/users/logout", (req, res) => {
  res.json({ success: true });
});

// GET /api/cart
app.get("/api/cart", authMiddleware, async (req, res) => {
  let cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) cart = { items: [] };
  res.json(cart);
});

// POST /api/cart/add
app.post("/api/cart/add", authMiddleware, async (req, res) => {
  const { productId, quantity, url, Name, price } = req.body;
  let cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) cart = new Cart({ userId: req.user.id, items: [] });
  const existing = cart.items.find(i => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.items.push({ productId, quantity, url, Name, price });
  }
  await cart.save();
  res.json({ cart });
});

// DELETE /api/cart/remove
app.delete("/api/cart/remove", authMiddleware, async (req, res) => {
  const { productId } = req.body;
  let cart = await Cart.findOne({ userId: req.user.id });
  cart.items = cart.items.filter(i => i.productId !== productId);
  await cart.save();
  res.json({ cart });
});

// PUT /api/cart/plus
app.put("/api/cart/plus", authMiddleware, async (req, res) => {
  const { itemId } = req.body;
  let cart = await Cart.findOne({ userId: req.user.id });
  const item = cart.items.find(i => i.productId === itemId);
  if (item) item.quantity += 1;
  await cart.save();
  res.json({ cart });
});

// PUT /api/cart/less
app.put("/api/cart/less", authMiddleware, async (req, res) => {
  const { itemId } = req.body;
  let cart = await Cart.findOne({ userId: req.user.id });
  const item = cart.items.find(i => i.productId === itemId);
  if (item && item.quantity > 1) item.quantity -= 1;
  await cart.save();
  res.json({ cart });
});

app.listen(PORT, () => console.log(`✔ Server running on port ${PORT}`));
