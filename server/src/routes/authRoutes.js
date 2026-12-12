import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from '../models/User.js';
import requireAuth from '../middleware/requireAuth.js';

const router = Router();

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    profile: user.profile || {}
  };
}

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing.');
  }

  return jwt.sign(
    { sub: String(user._id) },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// STUDENT SIGN UP
router.post('/signup', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2) {
      return res.status(400).json({
        message: 'Enter your full name.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: 'Enter a valid email.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters.'
      });
    }

    const existing = await User.findOne({ email });

    if (existing) {
      return res.status(409).json({
        message: 'Email already registered. Please login.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      passwordHash
    });

    return res.status(201).json({
      token: createToken(user),
      user: publicUser(user)
    });

  } catch (error) {
    console.error('Signup:', error);

    return res.status(500).json({
      message: error.code === 11000
        ? 'Email already registered.'
        : 'Unable to create account.'
    });
  }
});

// STUDENT LOGIN
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();

    const password = String(req.body.password || '');

    const user = await User.findOne({ email })
      .select('+passwordHash');

    if (
      !user ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({
        message: 'Email or password is incorrect.'
      });
    }

    return res.json({
      token: createToken(user),
      user: publicUser(user)
    });

  } catch (error) {
    console.error('Login:', error);

    return res.status(500).json({
      message: 'Unable to login. Check database connection.'
    });
  }
});

// PROTECTED ACCOUNT APIs
router.use(requireAuth);

// GET CURRENT USER
router.get('/me', async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    res.json({ user: publicUser(user) });

  } catch {
    res.status(500).json({
      message: 'Unable to load account.'
    });
  }
});

// SAVE STUDENT PROFILE
router.put('/profile', async (req, res) => {
  try {
    const profile = req.body.profile || {};

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { profile } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    res.json({ user: publicUser(user) });

  } catch (error) {
    res.status(400).json({
      message: error.message || 'Profile update failed.'
    });
  }
});

export default router;