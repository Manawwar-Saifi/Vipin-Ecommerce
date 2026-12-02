/**
 * Simple end-to-end test for auth + user module.
 * Run: node src/test/authTest.js
 *
 * Starts server, runs all tests, then exits.
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5051/api/v1';
let server;
let accessToken = '';
let adminToken = '';
let addressId = '';
let staffId = '';

// ── Helpers ─────────────────────────────────────────────────────────
const csrfOf = (t) => {
  try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).csrf || ''; } catch { return ''; }
};
async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // Mutations need the CSRF claim from the access token echoed back
  if (token) headers['X-CSRF-Token'] = csrfOf(token);

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  return { status: res.status, data };
}

function assert(condition, testName, detail = '') {
  if (condition) {
    console.log(`  ✓ ${testName}`);
  } else {
    console.log(`  ✗ ${testName} ${detail}`);
    process.exitCode = 1;
  }
}

// ── Tests ───────────────────────────────────────────────────────────
async function runTests() {
  console.log('\n══════════════════════════════════════');
  console.log('  AUTH MODULE TESTS');
  console.log('══════════════════════════════════════\n');

  // Clean up test data
  const User = mongoose.model('User');
  await User.deleteMany({ email: { $in: ['customer@test.com', 'editor@test.com', 'newadmin@test.com', 'weakstaff@test.com', 'lockout@test.com'] } });

  // ── 1. Register ───────────────────────────────────────────────────
  console.log('Register:');
  const reg = await request('POST', '/auth/register', {
    firstName: 'Aman',
    lastName: 'Kumar',
    email: 'customer@test.com',
    password: 'Test@1234',
    phone: '+91-9999999999',
  });
  assert(reg.status === 201, 'Register returns 201');
  assert(reg.data.data?.user?.email === 'customer@test.com', 'User email correct');
  assert(reg.data.data?.user?.role === 'customer', 'Default role is customer');
  assert(reg.data.data?.accessToken, 'Access token returned');
  accessToken = reg.data.data?.accessToken;

  // ── 2. Duplicate register ─────────────────────────────────────────
  console.log('\nDuplicate Register:');
  const dup = await request('POST', '/auth/register', {
    firstName: 'Aman', lastName: 'Kumar',
    email: 'customer@test.com', password: 'Test@1234',
  });
  assert(dup.status === 409, 'Duplicate email returns 409');
  assert(dup.data.message.includes('already'), 'Conflict message');

  // ── 3. Validation errors ──────────────────────────────────────────
  console.log('\nValidation:');
  const val = await request('POST', '/auth/register', {
    firstName: 'A', email: 'bad', password: 'weak',
  });
  assert(val.status === 400, 'Validation returns 400');
  assert(val.data.errors?.length > 0, `Has ${val.data.errors?.length} field errors`);

  // ── 4. Login ──────────────────────────────────────────────────────
  console.log('\nLogin:');
  const login = await request('POST', '/auth/login', {
    email: 'customer@test.com', password: 'Test@1234',
  });
  assert(login.status === 200, 'Login returns 200');
  assert(login.data.data?.accessToken, 'Token returned');
  accessToken = login.data.data?.accessToken;

  // ── 5. Wrong password ─────────────────────────────────────────────
  console.log('\nWrong Password:');
  const wrong = await request('POST', '/auth/login', {
    email: 'customer@test.com', password: 'WrongPass1',
  });
  assert(wrong.status === 401, 'Wrong password returns 401');

  // ── 6. Get Me (with token) ────────────────────────────────────────
  console.log('\nGet Me:');
  const me = await request('GET', '/auth/me', null, accessToken);
  assert(me.status === 200, 'Get me returns 200');
  assert(me.data.data?.firstName === 'Aman', 'Correct user returned');
  assert(!me.data.data?.password, 'Password not exposed');

  // ── 7. Get Me (no token) ──────────────────────────────────────────
  console.log('\nGet Me (no token):');
  const noAuth = await request('GET', '/auth/me');
  assert(noAuth.status === 401, 'No token returns 401');

  // ── 8. Change Password ────────────────────────────────────────────
  console.log('\nChange Password:');
  const changePw = await request('PUT', '/auth/change-password', {
    currentPassword: 'Test@1234', newPassword: 'NewPass@123',
  }, accessToken);
  assert(changePw.status === 200, 'Change password returns 200');

  // Login with new password
  const newLogin = await request('POST', '/auth/login', {
    email: 'customer@test.com', password: 'NewPass@123',
  });
  assert(newLogin.status === 200, 'Login with new password works');
  accessToken = newLogin.data.data?.accessToken;

  // ── 9. Forgot Password ────────────────────────────────────────────
  console.log('\nForgot Password:');
  const forgot = await request('POST', '/auth/forgot-password', {
    email: 'customer@test.com',
  });
  assert(forgot.status === 200, 'Forgot password returns 200');

  // Non-existent email (should still return 200 for security)
  const forgotBad = await request('POST', '/auth/forgot-password', {
    email: 'nonexistent@test.com',
  });
  assert(forgotBad.status === 200, 'Non-existent email still returns 200');

  console.log('\n══════════════════════════════════════');
  console.log('  USER MODULE TESTS');
  console.log('══════════════════════════════════════\n');

  // ── 10. Update Profile ────────────────────────────────────────────
  console.log('Update Profile:');
  const updateProf = await request('PUT', '/users/me', {
    firstName: 'Aman Updated', phone: '+91-8888888888',
  }, accessToken);
  assert(updateProf.status === 200, 'Update profile returns 200');
  assert(updateProf.data.data?.firstName === 'Aman Updated', 'Name updated');

  // ── 11. Add Address ───────────────────────────────────────────────
  console.log('\nAdd Address:');
  const addAddr = await request('POST', '/users/me/addresses', {
    fullName: 'Aman Mehta', phone: '+91-9999999999',
    addressLine1: '123 Main St', city: 'Mumbai',
    state: 'Maharashtra', postalCode: '400001', country: 'India',
  }, accessToken);
  assert(addAddr.status === 201, 'Add address returns 201');
  assert(addAddr.data.data?.isDefault === true, 'First address is default');
  addressId = addAddr.data.data?._id;

  // ── 12. Add Second Address ────────────────────────────────────────
  console.log('\nAdd Second Address:');
  const addr2 = await request('POST', '/users/me/addresses', {
    fullName: 'Nova Office', phone: '+91-8888888888',
    addressLine1: '456 Work Blvd', city: 'Delhi',
    state: 'Delhi', postalCode: '110001', country: 'India',
    type: 'work',
  }, accessToken);
  assert(addr2.status === 201, 'Second address added');

  // ── 13. Get Addresses ─────────────────────────────────────────────
  console.log('\nGet Addresses:');
  const addrs = await request('GET', '/users/me/addresses', null, accessToken);
  assert(addrs.status === 200, 'Get addresses returns 200');
  assert(addrs.data.data?.length === 2, `Has 2 addresses`);

  // ── 14. Set Default Address ───────────────────────────────────────
  console.log('\nSet Default:');
  const setDef = await request('PUT', `/users/me/addresses/${addr2.data.data?._id}/default`, null, accessToken);
  assert(setDef.status === 200, 'Set default returns 200');
  assert(setDef.data.data?.isDefault === true, 'New default set');

  // ── 15. Delete Address ────────────────────────────────────────────
  console.log('\nDelete Address:');
  const delAddr = await request('DELETE', `/users/me/addresses/${addressId}`, null, accessToken);
  assert(delAddr.status === 200, 'Delete address returns 200');

  console.log('\n══════════════════════════════════════');
  console.log('  ADMIN / STAFF TESTS');
  console.log('══════════════════════════════════════\n');

  // ── 16. Admin Login ───────────────────────────────────────────────
  console.log('Admin Login:');
  const adminLogin = await request('POST', '/auth/login', {
    email: 'admin@budswiser.com', password: 'Admin@123456',
  });
  assert(adminLogin.status === 200, 'Admin login returns 200');
  assert(adminLogin.data.data?.user?.role === 'super_admin', 'Role is super_admin');
  adminToken = adminLogin.data.data?.accessToken;

  // ── 17. Create Staff (Editor) ─────────────────────────────────────
  console.log('\nCreate Staff:');
  const createStaff = await request('POST', '/users/staff', {
    firstName: 'Editor', lastName: 'User',
    email: 'editor@test.com', password: 'Editor@Pass1234',
    role: 'editor',
    permissions: ['product:view', 'product:create', 'product:edit'],
  }, adminToken);
  assert(createStaff.status === 201, 'Create staff returns 201');
  assert(createStaff.data.data?.role === 'editor', 'Staff role is editor');
  assert(createStaff.data.data?.permissions?.length === 3, 'Has 3 permissions');
  staffId = createStaff.data.data?._id;

  // ── 18. Get Staff List ────────────────────────────────────────────
  console.log('\nGet Staff List:');
  const staffList = await request('GET', '/users/staff', null, adminToken);
  assert(staffList.status === 200, 'Staff list returns 200');
  assert(staffList.data.data?.data?.length >= 1, `Has staff members`);

  // ── 19. Update Staff Permissions ──────────────────────────────────
  console.log('\nUpdate Permissions:');
  const updatePerms = await request('PUT', `/users/staff/${staffId}/permissions`, {
    permissions: ['product:view', 'product:create', 'product:edit', 'product:delete', 'order:view'],
  }, adminToken);
  assert(updatePerms.status === 200, 'Update permissions returns 200');
  assert(updatePerms.data.data?.permissions?.length === 5, 'Has 5 permissions now');

  // ── 20. Customer cannot access staff routes ───────────────────────
  console.log('\nCustomer Access Staff Route:');
  const custStaff = await request('GET', '/users/staff', null, accessToken);
  assert(custStaff.status === 403, 'Customer blocked from staff route (403)');

  // ── 21. Get Customers ─────────────────────────────────────────────
  console.log('\nGet Customers:');
  const customers = await request('GET', '/users/customers', null, adminToken);
  assert(customers.status === 200, 'Get customers returns 200');

  // ── 22. Create Admin (super_admin only) ───────────────────────────
  console.log('\nCreate Admin:');
  const newAdmin = await request('POST', '/users/admin', {
    firstName: 'New', lastName: 'Admin',
    email: 'newadmin@test.com', password: 'NewAdmin@Pass123',
  }, adminToken);
  assert(newAdmin.status === 201, 'Create admin returns 201');
  assert(newAdmin.data.data?.role === 'admin', 'Role is admin');

  // ── 23. Staff accounts need strong passwords ──────────────────────
  console.log('\nStaff Password Strength:');
  const weakStaff = await request('POST', '/users/staff', {
    firstName: 'Weak', lastName: 'Staff', email: 'weakstaff@test.com',
    password: 'Test@1234', role: 'editor', permissions: ['product:view'],
  }, adminToken);
  assert(weakStaff.status === 400, 'Weak staff password rejected (400)');
  assert(/12 characters/.test(JSON.stringify(weakStaff.data)), 'Rejected for password strength');

  // ── 24. Account lockout after repeated wrong passwords ────────────
  console.log('\nAccount Lockout:');
  await request('POST', '/auth/register', {
    firstName: 'Lock', lastName: 'Test', email: 'lockout@test.com', password: 'Lock@12345',
  });
  let last;
  for (let i = 0; i < 5; i++) {
    last = await request('POST', '/auth/login', { email: 'lockout@test.com', password: 'Wrong@12345' });
  }
  assert(last.status === 429, '5th wrong password locks the account (429)');
  const lockedRight = await request('POST', '/auth/login', { email: 'lockout@test.com', password: 'Lock@12345' });
  assert(lockedRight.status === 429, 'Correct password refused while locked');
  assert(!lockedRight.data.data?.accessToken, 'No token issued while locked');

  console.log('\n══════════════════════════════════════');
  console.log('  ALL TESTS COMPLETE');
  console.log('══════════════════════════════════════\n');
}

// ── Run ─────────────────────────────────────────────────────────────
async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5051, async () => {
      console.log('Test server on port 5051');
      await runTests();
      server.close();
      await mongoose.disconnect();
      process.exit(process.exitCode || 0);
    });
  } catch (err) {
    console.error('Test setup failed:', err.message);
    process.exit(1);
  }
}

main();
