require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// אם הפרונט שלך רץ על 5173 (Vite), זה בסדר:
app.use(cors());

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
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✔ Server running on port ${PORT}`));
