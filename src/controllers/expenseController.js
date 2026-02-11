const expenseDao = require('../dao/expenseDao');

const expenseController = {
    addExpense: async (request, response) => {
        try {
            const { groupId, description, amount, paidBy, splits } = request.body;

            // Basic validation
            if (!groupId || !description || !amount || !paidBy || !splits) {
                return response.status(400).json({ message: "Missing required fields" });
            }

            // Validate splits sum up to amount (allowing for small floating point errors)
            const splitSum = splits.reduce((sum, split) => sum + split.amount, 0);
            if (Math.abs(splitSum - amount) > 0.01) {
                return response.status(400).json({ message: "Split amounts do not equal total amount" });
            }

            const newExpense = await expenseDao.createExpense({
                groupId,
                description,
                amount,
                paidBy,
                splits,
                date: new Date()
            });

            response.status(201).json(newExpense);
        } catch (error) {
            console.error(error);
            response.status(500).json({ message: "Error adding expense" });
        }
    },

    getGroupExpenses: async (request, response) => {
        try {
            const { groupId } = request.params;
            const expenses = await expenseDao.getExpensesByGroupId(groupId);

            // Calculate Summary (Net Balances)
            // A positive balance means user is owed money (Paid - Share > 0)
            // A negative balance means user owes money (Paid - Share < 0)
            const balances = {};

            expenses.forEach(expense => {
                if (expense.isSettled) return;

                // Credit the payer
                if (!balances[expense.paidBy]) balances[expense.paidBy] = 0;
                balances[expense.paidBy] += expense.amount;

                // Debit the splitters
                expense.splits.forEach(split => {
                    if (!balances[split.userEmail]) balances[split.userEmail] = 0;
                    balances[split.userEmail] -= split.amount;
                });
            });

            // Convert balances to a list of "Who owes Whom"
            // This is a simplified greedy algorithm for settling debts
            // 1. Separate into debtors (negative balance) and creditors (positive balance)
            const debtors = [];
            const creditors = [];

            Object.entries(balances).forEach(([email, amount]) => {
                if (amount < -0.01) debtors.push({ email, amount });
                else if (amount > 0.01) creditors.push({ email, amount });
            });

            // Sort by magnitude to minimize transactions (heuristic)
            debtors.sort((a, b) => a.amount - b.amount); // Ascending (most negative first)
            creditors.sort((a, b) => b.amount - a.amount); // Descending (most positive first)

            const summary = [];
            let i = 0; // debtor index
            let j = 0; // creditor index

            while (i < debtors.length && j < creditors.length) {
                const debtor = debtors[i];
                const creditor = creditors[j];

                // The amount to settle is the minimum of what debtor owes and what creditor is owed
                const amount = Math.min(Math.abs(debtor.amount), creditor.amount);

                // Add to summary
                summary.push({
                    from: debtor.email,
                    to: creditor.email,
                    amount: Number(amount.toFixed(2))
                });

                // Update balances
                debtor.amount += amount;
                creditor.amount -= amount;

                // Move to next if settled
                if (Math.abs(debtor.amount) < 0.01) i++;
                if (creditor.amount < 0.01) j++;
            }

            response.status(200).json({ expenses, summary, balances });
        } catch (error) {
            console.error(error);
            response.status(500).json({ message: "Error fetching expenses" });
        }
    },

    settleGroup: async (request, response) => {
        try {
            const { groupId } = request.body;
            await expenseDao.settleExpensesByGroupId(groupId);

            // Return empty summary as everything is settled
            response.status(200).json({ message: "Group settled successfully" });
        } catch (error) {
            console.error(error);
            response.status(500).json({ message: "Error settling group" });
        }
    }
};

module.exports = expenseController;
