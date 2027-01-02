import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { AdminUser, Customer } from '../src/models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function askHidden(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true
    });
    const origWrite = rl._writeToOutput;
    let muted = false;
    rl._writeToOutput = function writeToOutput(stringToWrite) {
      if (!muted) return origWrite.call(this, stringToWrite);
      if (stringToWrite === '\r\n' || stringToWrite === '\n') return origWrite.call(this, stringToWrite);
      return origWrite.call(this, '*');
    };
    rl.question(promptText, (answer) => {
      muted = false;
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });
}

async function promptPasswordFor(label) {
  while (true) {
    const first = (await askHidden(`Enter new password for ${label} (blank to skip, min 8 chars): `)).trim();
    if (!first) return '';
    if (first.length < 8) {
      console.log('  Password must be at least 8 characters. Try again.');
      continue;
    }
    const second = (await askHidden(`Confirm password for ${label}: `)).trim();
    if (first !== second) {
      console.log('  Passwords did not match. Try again.');
      continue;
    }
    return first;
  }
}

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing in backend/.env');
  }
  await connectDB(process.env.MONGODB_URI);

  console.log('\nSiddhi Kabel — Local Password Rotation Utility');
  console.log('Typing is masked. Leave blank and press Enter to skip any account.\n');

  const admins = await AdminUser.find({}).sort({ adminId: 1 });
  for (const adm of admins) {
    const nextPwd = await promptPasswordFor(`${adm.role.toUpperCase()} (${adm.email})`);
    if (!nextPwd) {
      console.log(`  Skipped ${adm.email}`);
      continue;
    }
    adm.passwordHash = await bcrypt.hash(nextPwd, 10);
    await adm.save();
    console.log(`  Updated ${adm.email}`);
  }

  const customers = await Customer.find({}).sort({ customerCode: 1 });
  for (const cust of customers) {
    const nextPwd = await promptPasswordFor(`CUSTOMER (${cust.email})`);
    if (!nextPwd) {
      console.log(`  Skipped ${cust.email}`);
      continue;
    }
    cust.passwordHash = await bcrypt.hash(nextPwd, 10);
    cust.hasPassword = true;
    await cust.save();
    console.log(`  Updated ${cust.email}`);
  }

  console.log('\nDone. Passwords are stored strictly as bcrypt hashes in MongoDB.\n');
}

run()
  .catch((err) => {
    console.error('[Password Rotation Failed]', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
