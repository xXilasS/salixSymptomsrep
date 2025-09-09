const User = require('../models/User');

const getUsers = async () => {
  const users = await User.find()
    .select('-password')
    .populate('role', 'name displayName')
    .lean();

  // Transform users to include readable role names
  return users.map(user => ({
    ...user,
    role: user.role?.name || user.legacyRole || 'qa', // Use RBAC role name, fallback to legacy role
    rbacRole: user.role, // Keep original RBAC role for reference
    displayRole: user.role?.displayName || user.legacyRole || 'QA'
  }));
};

const getUserById = async (id) => {
  return await User.findById(id);
};

const createUser = async (userData) => {
  const { name, email, password, role } = userData;
  const user = await User.create({
    name,
    email,
    password,
    legacyRole: role || 'qa',
  });
  return user;
};

const updateUser = async (id, userData) => {
  return await User.findByIdAndUpdate(id, userData, { new: true });
};

const deleteUser = async (id) => {
  return await User.findByIdAndDelete(id);
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
