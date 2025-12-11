const mongoose = require("mongoose");

const ExpenseSchema = new mongoose.Schema({
  description: { type: String, required: true },
  category: { type: String, required: true },
  amount: { type: Number, required: true },
  status: {
    type: String,
    enum: ["unpaid", "partial", "paid"],
    default: "unpaid",
  },
  paymentMethod: { type: String, default: "other" },
  notes: { type: String, default: "" },
});

const EventSchema = new mongoose.Schema({
  name: { type: String, required: true },
  date: { type: String, default: "" },
  notes: { type: String, default: "" },
  expenses: [ExpenseSchema],
});

module.exports = mongoose.model("Event", EventSchema);
