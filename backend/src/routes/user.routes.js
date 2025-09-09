const express = require('express');
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth');
const { userValidationRules } = require('../middleware/validation');

const router = express.Router();



// Apply admin authorization to all routes
router.use(authorize('admin'));

// Routes
router.route('/')
  .get(getUsers)
  .post(userValidationRules.create, createUser);

router.route('/:id')
  .get(getUser)
  .put(userValidationRules.update, updateUser)
  .delete(deleteUser);

module.exports = router;
