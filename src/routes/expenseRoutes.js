const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');

router.post('/add', expenseController.addExpense);
router.get('/:groupId', expenseController.getGroupExpenses);
router.post('/settle', expenseController.settleGroup);

module.exports = router;
