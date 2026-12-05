const router = require('express').Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');

const guard = [auth, admin];

// Products CRUD
router.post('/products', guard, async (req, res) => {
  try {
    const { name, description, price, image, category, stock } = req.body;
    if (!name || !price) return res.status(400).json({ message: 'Name and price required' });
    const product = await Product.create({ name, description, price, image, category, stock });
    res.status(201).json(product);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/products/:id', guard, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/products/:id', guard, async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Orders management
router.get('/orders', guard, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    const total = await Order.countDocuments();
    res.json({ orders, total, pages: Math.ceil(total / limit), page });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/orders/:id/status', guard, async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['pending', 'processing', 'shipped', 'delivered'];
    if (!valid.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Dashboard stats
router.get('/stats', guard, async (req, res) => {
  try {
    const [totalProducts, totalOrders, totalUsers, revenueData] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments(),
      Order.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]),
    ]);
    res.json({
      totalProducts,
      totalOrders,
      totalUsers,
      totalRevenue: revenueData[0]?.total || 0,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
