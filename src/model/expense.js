const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    paidBy: { type: String, required: true }, // Email of the user who paid
    splits: [{
        userEmail: { type: String, required: true },
        amount: { type: Number, required: true },
        // settled: { type: Boolean, default: false } // Track individual settlements if needed later
    }],
    isSettled: { type: Boolean, default: false } // Global settlement status for this expense
});

module.exports = mongoose.model('Expense', expenseSchema);
