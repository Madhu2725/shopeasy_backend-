const router = require('express').Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Order = require('../models/Order');

router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/me', auth, async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (name) user.name = String(name).slice(0, 100);
    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ message: 'Current password required' });
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) return res.status(400).json({ message: 'Current password incorrect' });
      if (newPassword.length < 6) return res.status(400).json({ message: 'New password too short' });
      user.password = await bcrypt.hash(newPassword, 10);
    }
    await user.save();
    res.json({ id: user._id, name: user.name, email: user.email });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/stats', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id });
    const totalSpent = orders.reduce((s, o) => s + o.total, 0);
    res.json({ totalOrders: orders.length, totalSpent });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
