require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('./models/Order');
const User = require('./models/User');
const Zone = require('./models/Zone');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB\n');

  console.log('=== ZONES ===');
  const zones = await Zone.find();
  zones.forEach((z) => {
    console.log(`  ${z.name}  (_id: ${z._id})  pincodes: [${z.pincodes.join(', ')}]  active: ${z.isActive}`);
  });

  console.log('\n=== DELIVERY AGENTS ===');
  const agents = await User.find({ role: 'delivery_agent' });
  agents.forEach((a) => {
    console.log(`  ${a.name}  (_id: ${a._id})`);
    console.log(`    isAvailable: ${a.agentProfile?.isAvailable}`);
    console.log(`    activeOrderCount: ${a.agentProfile?.activeOrderCount}`);
    console.log(`    servingZones: [${(a.agentProfile?.servingZones || []).join(', ')}]`);
  });

  console.log('\n=== ORDERS (most recent 5) ===');
  const orders = await Order.find().sort({ createdAt: -1 }).limit(5);
  orders.forEach((o) => {
    console.log(`  ${o.orderNumber}  status: ${o.currentStatus}`);
    console.log(`    pickupZone: ${o.pickupZone}`);
    console.log(`    assignedAgent: ${o.assignedAgent || 'none'}`);
  });

  console.log('\n=== MATCH CHECK ===');
  if (orders.length > 0) {
    const testOrder = orders[0];
    console.log(`Checking which agents WOULD match order ${testOrder.orderNumber} (pickupZone: ${testOrder.pickupZone}):`);
    const matches = await User.find({
      role: 'delivery_agent',
      'agentProfile.isAvailable': true,
      'agentProfile.servingZones': testOrder.pickupZone,
    });
    if (matches.length === 0) {
      console.log('  NO MATCHES FOUND. This is why auto-assign fails for this order.');
      console.log('  Check above: does any agent\'s servingZones list contain this exact pickupZone id? Is isAvailable true?');
    } else {
      matches.forEach((m) => console.log(`  MATCH: ${m.name}`));
    }
  }

  process.exit(0);
};

run().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});