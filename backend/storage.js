const { MongoClient, ObjectId } = require('mongodb');

const mem = { appointments: {} };
let client = null;
let col = null;

async function init() {
  const uri = process.env.MONGO_URI;
  if (!uri) return;
  try {
    client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    const db = client.db(process.env.MONGO_DB || undefined);
    col = db.collection('appointments');
    // ensure index on id if desired
    await col.createIndex({ id: 1 }, { unique: true });
    console.log('Storage: connected to MongoDB');
  } catch (e) {
    console.warn('Storage: failed to connect to MongoDB, falling back to memory', e);
    client = null;
    col = null;
  }
}

async function createAppointment(rule) {
  if (col) {
    // ensure id present
    const doc = { ...rule };
    await col.insertOne(doc);
    return doc;
  }
  mem.appointments[rule.id] = rule;
  return rule;
}

async function listAppointments() {
  if (col) {
    return await col.find({}).toArray();
  }
  return Object.values(mem.appointments);
}

async function getAppointment(id) {
  if (col) {
    return await col.findOne({ id });
  }
  return mem.appointments[id] || null;
}

async function deleteAppointment(id) {
  if (col) {
    const res = await col.deleteOne({ id });
    return res.deletedCount > 0;
  }
  if (mem.appointments[id]) {
    delete mem.appointments[id];
    return true;
  }
  return false;
}

module.exports = { init, createAppointment, listAppointments, getAppointment, deleteAppointment };
