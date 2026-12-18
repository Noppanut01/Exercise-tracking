// Creates Workout Logger's single account, once per database (as Kept does):
//   npm run create-user
// Asks for the username, then the password twice without echoing it, so the password is only
// ever typed by its owner. Uses TURSO_DATABASE_URL / TURSO_AUTH_TOKEN if set, else
// $DATABASE_DIR/workout.db (default ../data, i.e. <repo>/data when run from frontend/).
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { DB_PATH, one, run } from "../lib/server/db.ts";
import { hashPassword, MIN_PASSWORD, USERNAME_RE } from "../lib/server/password.ts";

// One reader for every prompt; typed characters are hidden while `muted` is set.
let muted = false;
const output = new Writable({
  write(chunk, _enc, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
const lines = rl[Symbol.asyncIterator]();

async function ask(question: string, hidden = false): Promise<string> {
  process.stdout.write(question);
  muted = hidden;
  const { value } = await lines.next();
  muted = false;
  if (hidden) process.stdout.write("\n");
  return value ?? "";
}

function fail(message: string): never {
  console.error(message);
  rl.close();
  process.exit(1);
}

const target = process.env.TURSO_DATABASE_URL ? "Turso" : DB_PATH;

const existing = await one<{ username: string }>(`SELECT username FROM users LIMIT 1`);
if (existing) fail(`This database (${target}) already has the account "${existing.username}". Workout Logger has one account.`);

console.log(`Creating the Workout Logger account in ${target}`);
const username = (await ask("Username (a-z A-Z 0-9 _ . -, 3 to 32 characters): ")).trim();
if (!USERNAME_RE.test(username)) fail("Use only a-z A-Z 0-9 _ . - and 3 to 32 characters.");

const password = await ask(`Password (at least ${MIN_PASSWORD} characters, hidden while you type): `, true);
if (password.length < MIN_PASSWORD) fail(`The password needs at least ${MIN_PASSWORD} characters.`);
if ((await ask("Type the password again: ", true)) !== password) fail("The two passwords don't match.");

await run(`INSERT INTO users (username, password_hash) VALUES (?, ?)`, username, await hashPassword(password));
console.log(`Created ${username}. Sign in at /login.`);
rl.close();
