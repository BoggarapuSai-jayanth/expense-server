const Expense = require('../model/expense');

const expenseDao = {
    createExpense: async (expenseData) => {
        const newExpense = new Expense(expenseData);
        return await newExpense.save();
    },

    getExpensesByGroupId: async (groupId) => {
        return await Expense.find({ groupId }).sort({ date: -1 });
    },

    settleExpensesByGroupId: async (groupId) => {
        // Mark all unsettled expenses in the group as settled
        return await Expense.updateMany(
            { groupId, isSettled: false },
            { $set: { isSettled: true } }
        );
    }
};

module.exports = expenseDao;
