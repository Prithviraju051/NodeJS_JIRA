/**
 * Seed script — run once to initialize Atlas collections, indexes, and sample data.
 * Usage: npx ts-node src/config/seed.ts
 *
 * What it does:
 *  - Connects to Atlas
 *  - Creates collections via Mongoose model registration (Atlas creates them on first write)
 *  - Ensures indexes (unique email, etc.)
 *  - Creates a default admin user if none exists
 *  - Creates a sample project and tasks
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from '../modules/users/user.model';
import { Project } from '../modules/projects/project.model';
import { Task } from '../modules/tasks/task.model';

const seed = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI not set in .env');

  console.log('🔌 Connecting to MongoDB Atlas...');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('✅ Connected\n');

  // ── Ensure indexes are synced ──────────────────────────────────────────────
  console.log('📐 Syncing indexes...');
  await User.syncIndexes();
  await Project.syncIndexes();
  await Task.syncIndexes();
  console.log('✅ Indexes synced\n');

  // ── Admin user ─────────────────────────────────────────────────────────────
  const adminEmail = 'prithvi@example.com';
  let admin = await User.findOne({ email: adminEmail });

  if (!admin) {
    admin = await User.create({
      name: 'Prithvi',
      email: adminEmail,
      password: 'Admin@1234',
      role: 'super_admin',
      status: 'active',
    });
    console.log(`👤 Admin created: ${adminEmail} / Admin@1234`);
  } else {
    console.log(`👤 Admin already exists: ${adminEmail}`);
  }

  // ── Sample project admin ───────────────────────────────────────────────────
  const projAdminEmail = 'pardhu@example.com';
  let projAdmin = await User.findOne({ email: projAdminEmail });

  if (!projAdmin) {
    projAdmin = await User.create({
      name: 'Project Admin',
      email: projAdminEmail,
      password: 'pardhu@1234',
      role: 'admin',
      status: 'active',
    });
    console.log(`👤 Project Admin created: ${projAdminEmail} / Projadmin@1234`);
  } else {
    console.log(`👤 Project Admin already exists: ${projAdminEmail}`);
  }

  // ── Sample member ──────────────────────────────────────────────────────────
  const memberEmail = 'member@example.com';
  let member = await User.findOne({ email: memberEmail });

  if (!member) {
    member = await User.create({
      name: 'Jane Member',
      email: memberEmail,
      password: 'Member@1234',
      role: 'member',
      status: 'active',
    });
    console.log(`👤 Member created: ${memberEmail} / Member@1234`);
  } else {
    console.log(`👤 Member already exists: ${memberEmail}`);
  }

  // ── Sample project ─────────────────────────────────────────────────────────
  let project = await Project.findOne({ name: 'Demo Project' });

  if (!project) {
    project = await Project.create({
      name: 'Demo Project',
      description: 'A sample project to get started',
      createdBy: admin._id,
      projectAdmin: projAdmin._id,
      members: [projAdmin._id, member._id],
    });
    console.log(`📁 Project created: ${project.name}`);
  } else {
    console.log(`📁 Project already exists: ${project.name}`);
  }

  // ── Sample tasks ───────────────────────────────────────────────────────────
  const taskCount = await Task.countDocuments({ project: project._id });

  if (taskCount === 0) {
    await Task.insertMany([
      {
        title: 'Set up repository',
        description: 'Initialize git repo and project structure',
        status: 'done',
        project: project._id,
        assignedTo: admin._id,
        createdBy: admin._id,
      },
      {
        title: 'Design database schema',
        description: 'Define collections and relationships',
        status: 'in-progress',
        project: project._id,
        assignedTo: member._id,
        createdBy: admin._id,
      },
      {
        title: 'Build REST API',
        description: 'Implement all API endpoints',
        status: 'todo',
        project: project._id,
        assignedTo: member._id,
        createdBy: admin._id,
      },
    ]);
    console.log('✅ Sample tasks created');
  } else {
    console.log(`✅ Tasks already exist (${taskCount} found)`);
  }

  console.log('\n🎉 Seed complete!');
  console.log('─────────────────────────────────────');
  console.log('Collections created in Atlas:');
  console.log('  • users');
  console.log('  • projects');
  console.log('  • tasks');
  console.log('\nDefault credentials:');
  console.log('  Super Admin  → admin@example.com      / Admin@1234');
  console.log('  Proj Admin   → projadmin@example.com  / Projadmin@1234');
  console.log('  Member       → member@example.com     / Member@1234');
  console.log('─────────────────────────────────────\n');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
