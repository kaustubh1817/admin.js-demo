import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import AdminJS from 'adminjs';
import AdminJSExpress from '@adminjs/express';
import * as AdminJSMongoose from '@adminjs/mongoose';

import User from './models/User.js';
import Product from './models/Product.js';
import Order from './models/Order.js';

// Register the adapter
AdminJS.registerAdapter({
  Resource: AdminJSMongoose.Resource,
  Database: AdminJSMongoose.Database,
});

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected successfully');
} catch (err) {
  console.error('MongoDB connection error:', err);
  process.exit(1);
}

// AdminJS configuration
const admin = new AdminJS({
  resources: [
    {
      resource: User,
      options: {
        navigation: {
          name: 'User Management',
          icon: 'User',
        },
        properties: {
          _id: {
            isVisible: { list: false, filter: true, show: true, edit: false }
          },
          createdAt: {
            isVisible: { list: true, filter: true, show: true, edit: false }
          }
        }
      }
    },
    {
      resource: Product,
      options: {
        navigation: {
          name: 'Product Management',
          icon: 'ShoppingCart',
        },
        properties: {
          createdAt: {
            isVisible: { list: true, filter: true, show: true, edit: false }
          }
        }
      }
    },
    {
      resource: Order,
      options: {
        navigation: {
          name: 'Order Management',
          icon: 'Package',
        },
        properties: {
          user: { type: 'reference' },
          'products.product': { type: 'reference' },
          createdAt: {
            isVisible: { list: true, filter: true, show: true, edit: false }
          }
        }
      }
    }
  ],
  rootPath: '/admin',
  branding: {
    companyName: 'My Demo Admin',
    softwareBrothers: false,
  },
});

// Authentication function
const authenticate = async (email, password) => {
  console.log('\nLogin attempt:', { email, password });
  
  if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
    console.log('Authentication SUCCESSFUL\n');
    return { email, role: 'admin' };
  }
  
  console.log('Authentication FAILED\n');
  return null;
};

// Build authenticated router (this sets up its own body parser internally)
const adminRouter = AdminJSExpress.buildAuthenticatedRouter(
  admin,
  {
    authenticate,
    cookieName: 'adminjs',
    cookiePassword: process.env.SESSION_SECRET,
  }
);

// IMPORTANT: Mount admin router BEFORE other middleware
app.use(admin.options.rootPath, adminRouter);

// NOW add body parser middleware for REST API routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// REST API Routes

// Users API
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Products API
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find();
    res.json({ success: true, count: products.length, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Orders API
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user')
      .populate('products.product');
    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const order = new Order(req.body);
    await order.save();
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/orders/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user')
      .populate('products.product');
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Home route
app.get('/', (req, res) => {
  res.json({
    message: 'AdminJS Demo API',
    status: 'running',
    endpoints: {
      admin: `http://localhost:${PORT}/admin`,
      users: `http://localhost:${PORT}/api/users`,
      products: `http://localhost:${PORT}/api/products`,
      orders: `http://localhost:${PORT}/api/orders`
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('SERVER STARTED SUCCESSFULLY');
  console.log('='.repeat(60));
  console.log(`Server URL: http://localhost:${PORT}`);
  console.log(`Admin Panel: http://localhost:${PORT}/admin`);
  console.log(`Credentials: ${process.env.ADMIN_EMAIL} / ${process.env.ADMIN_PASSWORD}`);
  console.log('='.repeat(60) + '\n');
});
