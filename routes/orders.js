const router = require('express').Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Order = require('../models/Order');

router.post('/', auth, async (req, res) => {
  try {
    const { items, total } = req.body;
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'Order must have items' });
    const parsedTotal = parseFloat(total);
    if (isNaN(parsedTotal) || parsedTotal <= 0) return res.status(400).json({ message: 'Invalid total' });
    const sanitizedItems = items.map(i => ({
      product: mongoose.Types.ObjectId.isValid(i.product) ? i.product : null,
      name: String(i.name).slice(0, 200),
      price: parseFloat(i.price),
      quantity: parseInt(i.quantity),
    }));
    if (sanitizedItems.some(i => !i.product || isNaN(i.price) || isNaN(i.quantity))) {
      return res.status(400).json({ message: 'Invalid item data' });
    }
    const order = await Order.create({ user: req.user.id, items: sanitizedItems, total: parsedTotal });
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
