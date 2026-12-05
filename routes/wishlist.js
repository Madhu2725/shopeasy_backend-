const router = require('express').Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Wishlist = require('../models/Wishlist');

function isValidId(id) { return mongoose.Types.ObjectId.isValid(id); }

router.get('/', auth, async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user.id }).populate('products');
    res.json(wishlist || { products: [] });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/toggle/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isValidId(productId)) return res.status(400).json({ message: 'Invalid product ID' });
    let wishlist = await Wishlist.findOne({ user: req.user.id });
    if (!wishlist) wishlist = new Wishlist({ user: req.user.id, products: [] });
    const idx = wishlist.products.indexOf(productId);
    let added;
    if (idx > -1) { wishlist.products.splice(idx, 1); added = false; }
    else { wishlist.products.push(productId); added = true; }
    await wishlist.save();
    res.json({ added, wishlist });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
