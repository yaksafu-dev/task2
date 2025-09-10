const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const taskController = require('../controllers/taskController');


router.use(authenticateToken);
router.post('/', taskController.createTask);
router.get('/', taskController.getMyTasks);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);


router.get('/admin/all', requireRole('admin'), taskController.getAllTasks);

module.exports = router;
