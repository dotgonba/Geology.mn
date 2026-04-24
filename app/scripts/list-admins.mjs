import postgres from "postgres";
const sql = postgres(process.env.DIRECT_DATABASE_URL, { max: 1, onnotice:()=>{} });
const rows = await sql`
  select email, name, role, password_hash IS NULL as needs_reset
  from users where role = 'admin'
  order by id
`;
console.log("Admins:");
for (const r of rows) console.log(`  ${r.email}  (${r.name})  needs_reset=${r.needs_reset}`);
await sql.end();
