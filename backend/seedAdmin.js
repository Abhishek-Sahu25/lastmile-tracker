require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

// EDIT THESE before running, then run `node seedAdmin.js`
const ADMIN = {
  name: 'Abhi',
  email: 'abhi@lastmile.com',
  password: 'Abhi@123',
  phone: '9999999999',
};

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const existing = await User.findOne({ email: ADMIN.email.toLowerCase() });
    if (existing) {
      console.log(`A user with email ${ADMIN.email} already exists (role: ${existing.role}). Nothing created.`);
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(ADMIN.password, 10);

    const admin = await User.create({
      name: ADMIN.name,
      email: ADMIN.email.toLowerCase(),
      password: hashedPassword,
      phone: ADMIN.phone,
      role: 'admin',
    });

    console.log('Admin created successfully:');
    console.log(`  Email:    ${admin.email}`);
    console.log(`  Password: ${ADMIN.password}  (plain text shown once here only)`);
    console.log('You can now log in at /login with these credentials.');

    process.exit(0);
  } catch (err) {
    console.error('Failed to seed admin:', err.message);
    process.exit(1);
  }
};

run();