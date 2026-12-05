const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const auth = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { category, search, sort, page = 1, limit = 8 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const sortMap = {
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      'rating': { rating: -1 },
      'newest': { createdAt: -1 },
    };
    const sortBy = sortMap[sort] || { createdAt: -1 };

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort(sortBy)
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({ products, total, pages: Math.ceil(total / parseInt(limit)), page: parseInt(page) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id))
      return res.status(400).json({ message: 'Invalid product ID' });
    const product = await Product.findById(req.params.id).populate('reviews.user', 'name');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/reviews', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating 1-5 required' });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const already = product.reviews.find(r => r.user?.toString() === req.user.id);
    if (already) return res.status(400).json({ message: 'Already reviewed' });
    product.reviews.push({ user: req.user.id, name: req.body.name || 'User', rating, comment });
    product.numReviews = product.reviews.length;
    product.rating = product.reviews.reduce((s, r) => s + r.rating, 0) / product.numReviews;
    await product.save();
    res.status(201).json({ message: 'Review added' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Seed sample products
router.post('/seed', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ message: 'Route not found' });
  }
  try {
    await Product.deleteMany();
    const products = await Product.insertMany([
      { name: 'Wireless Headphones', description: 'Premium sound quality with noise cancellation', price: 79.99, category: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', stock: 15 },
      { name: 'Running Shoes', description: 'Lightweight and comfortable for all terrains', price: 59.99, category: 'Footwear', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400', stock: 20 },
      { name: 'Backpack', description: 'Durable 30L travel backpack with laptop sleeve', price: 49.99, category: 'Accessories', image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400', stock: 12 },
      { name: 'Smart Watch', description: 'Track fitness goals with heart rate monitor', price: 129.99, category: 'Electronics', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400', stock: 8 },
      { name: 'Sunglasses', description: 'UV400 protection with polarized lenses', price: 34.99, category: 'Accessories', image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400', stock: 25 },
      { name: 'Yoga Mat', description: 'Non-slip 6mm thick exercise mat', price: 29.99, category: 'Sports', image: 'https://images.unsplash.com/photo-1601925228008-f5e4c5e5e5e5?w=400', stock: 18 },
      { name: 'Bluetooth Speaker', description: 'Waterproof portable speaker 20hr battery', price: 54.99, category: 'Electronics', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400', stock: 10 },
      { name: 'Leather Wallet', description: 'Slim genuine leather RFID blocking wallet', price: 24.99, category: 'Accessories', image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=400', stock: 30 },
      { name: 'Water Bottle', description: 'Insulated stainless steel 32oz bottle', price: 19.99, category: 'Sports', image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400', stock: 22 },
      { name: 'Desk Lamp', description: 'LED adjustable brightness with USB charging', price: 39.99, category: 'Electronics', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400', stock: 14 },
    ]);
    res.json({ message: 'Products seeded', count: products.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
