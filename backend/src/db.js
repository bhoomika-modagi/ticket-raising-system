'use strict';
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./utils/crypto');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'helpdesk.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  phone TEXT DEFAULT '',
  department TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'Admin',
  avatar TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS categories (
  name TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS priorities (
  name TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS team_members (
  name TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  attachment_name TEXT DEFAULT '',
  attachment_url TEXT DEFAULT '',
  created_by TEXT NOT NULL,
  assigned_to TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL,
  author TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`);

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(4).toString('hex')}`;
}
function nowIso() { return new Date().toISOString(); }
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function seed() {
  const already = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (already.c > 0) return;

  const demoUserId = 'u_demo';
  db.prepare('INSERT INTO users (id,name,email,password,phone,department,avatar,created_at) VALUES (?,?,?,?,?,?,?,?)').run(
    demoUserId, 'Alex Morgan', 'user@demo.com', hashPassword('user123'), '+1 555-0142', 'Marketing', '', daysAgo(120)
  );
  db.prepare('INSERT INTO admins (id,name,email,password,role,avatar) VALUES (?,?,?,?,?,?)').run(
    'a_demo', 'Jordan Blake', 'admin@demo.com', hashPassword('admin123'), 'Super Admin', ''
  );

  ['Technical', 'Billing', 'Account', 'Hardware', 'Software', 'General'].forEach(c =>
    db.prepare('INSERT INTO categories (name) VALUES (?)').run(c));
  ['Low', 'Medium', 'High'].forEach(p =>
    db.prepare('INSERT INTO priorities (name) VALUES (?)').run(p));
  ['Priya Sharma', 'John Lee', 'Maria Garcia', 'Sam Wilson'].forEach(m =>
    db.prepare('INSERT INTO team_members (name) VALUES (?)').run(m));

  const insertTicket = db.prepare(`INSERT INTO tickets
    (id,title,category,priority,description,status,attachment_name,attachment_url,created_by,assigned_to,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insertComment = db.prepare('INSERT INTO comments (id,ticket_id,author,text,created_at) VALUES (?,?,?,?,?)');

  function addTicket(t) {
    const id = uid('tk');
    insertTicket.run(id, t.title, t.category, t.priority, t.description, t.status, '', '', demoUserId, t.assignedTo || '', t.createdAt, t.updatedAt);
    (t.comments || []).forEach(c => insertComment.run(uid('c'), id, c.author, c.text, c.createdAt));
    return id;
  }

  addTicket({ title: 'Unable to login after password reset', category: 'Account', priority: 'High', status: 'Open',
    description: "I reset my password via email but the new password is rejected every time I try to sign in. Tried on two browsers.",
    createdAt: daysAgo(0), updatedAt: daysAgo(0) });

  addTicket({ title: 'Invoice #4521 shows incorrect tax amount', category: 'Billing', priority: 'Medium', status: 'In Progress',
    description: "The tax line on my latest invoice does not match my region's rate. Please review and reissue.",
    assignedTo: 'Priya Sharma', createdAt: daysAgo(2), updatedAt: daysAgo(1),
    comments: [{ author: 'Priya Sharma', text: 'Looking into the tax rate configuration for your region now.', createdAt: daysAgo(1) }] });

  addTicket({ title: 'Laptop overheating during video calls', category: 'Hardware', priority: 'High', status: 'In Progress',
    description: 'Company laptop shuts down after ~20 minutes on video calls. Fans are very loud before that.',
    assignedTo: 'Sam Wilson', createdAt: daysAgo(4), updatedAt: daysAgo(2),
    comments: [{ author: 'Sam Wilson', text: 'Scheduling a hardware diagnostic for tomorrow morning.', createdAt: daysAgo(2) }] });

  addTicket({ title: 'Feature request: dark mode for mobile app', category: 'General', priority: 'Low', status: 'Open',
    description: 'Would love a dark mode toggle in the mobile app to match the web dashboard.',
    createdAt: daysAgo(5), updatedAt: daysAgo(5) });

  addTicket({ title: 'Software license activation failing', category: 'Software', priority: 'Medium', status: 'Resolved',
    description: 'The design suite keeps asking to reactivate the license every time I restart my machine.',
    assignedTo: 'John Lee', createdAt: daysAgo(9), updatedAt: daysAgo(6),
    comments: [
      { author: 'John Lee', text: 'Reissued a fresh license key, please try activating again.', createdAt: daysAgo(7) },
      { author: 'Alex Morgan', text: 'That worked, thank you!', createdAt: daysAgo(6) }
    ] });

  addTicket({ title: 'Cannot download monthly report as CSV', category: 'Technical', priority: 'Medium', status: 'Open',
    description: 'The export button on the reports page spins forever and never downloads the file.',
    createdAt: daysAgo(1), updatedAt: daysAgo(1) });

  addTicket({ title: 'Second monitor not detected', category: 'Hardware', priority: 'Low', status: 'Closed',
    description: 'External monitor worked fine last week, now the laptop does not detect it at all.',
    assignedTo: 'Sam Wilson', createdAt: daysAgo(15), updatedAt: daysAgo(11),
    comments: [{ author: 'Sam Wilson', text: 'Replaced the HDMI cable, confirmed working. Closing this out.', createdAt: daysAgo(11) }] });

  addTicket({ title: 'Refund not received for cancelled plan', category: 'Billing', priority: 'High', status: 'In Progress',
    description: 'Cancelled my subscription 10 days ago and was told refund takes 5-7 business days. Still nothing.',
    assignedTo: 'Priya Sharma', createdAt: daysAgo(10), updatedAt: daysAgo(3),
    comments: [{ author: 'Priya Sharma', text: 'Refund has been escalated to finance, awaiting confirmation.', createdAt: daysAgo(3) }] });

  addTicket({ title: 'App crashes when uploading attachment over 5MB', category: 'Technical', priority: 'High', status: 'Resolved',
    description: 'Uploading a PDF slightly above 5MB always crashes the raise-ticket screen.',
    assignedTo: 'John Lee', createdAt: daysAgo(20), updatedAt: daysAgo(14),
    comments: [{ author: 'John Lee', text: 'Fixed in the latest release, upload limit is now clearly shown.', createdAt: daysAgo(14) }] });

  addTicket({ title: 'Update billing address on account', category: 'Account', priority: 'Low', status: 'Closed',
    description: 'Need to update my billing address to our new office location.',
    assignedTo: 'Maria Garcia', createdAt: daysAgo(25), updatedAt: daysAgo(22),
    comments: [{ author: 'Maria Garcia', text: 'Address updated successfully on our end.', createdAt: daysAgo(22) }] });

  const insertNotif = db.prepare('INSERT INTO notifications (id,user_id,type,message,read,created_at) VALUES (?,?,?,?,?,?)');
  insertNotif.run(uid('n'), demoUserId, 'status', 'Your ticket "Software license activation failing" was marked Resolved.', 0, daysAgo(6));
  insertNotif.run(uid('n'), demoUserId, 'comment', 'Priya Sharma commented on "Invoice #4521 shows incorrect tax amount".', 0, daysAgo(1));
  insertNotif.run(uid('n'), demoUserId, 'assignment', 'Your ticket "Laptop overheating during video calls" was assigned to Sam Wilson.', 1, daysAgo(2));
  insertNotif.run(uid('n'), 'admin', 'new_ticket', 'New ticket raised: "Cannot download monthly report as CSV".', 0, daysAgo(1));
  insertNotif.run(uid('n'), 'admin', 'new_ticket', 'New ticket raised: "Unable to login after password reset".', 0, daysAgo(0));

  db.prepare('INSERT INTO announcements (id,title,message,created_at) VALUES (?,?,?,?)').run(
    uid('an'), 'Scheduled maintenance this weekend', 'The helpdesk will be briefly unavailable Saturday 2–3 AM for maintenance.', daysAgo(3)
  );
}

seed();

module.exports = { db, uid, nowIso };
