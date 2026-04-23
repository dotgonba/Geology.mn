import postgres from "postgres";
const sql = postgres(process.env.DIRECT_DATABASE_URL, { max: 1, onnotice:()=>{} });
const rows = await sql`
  select 'news' as kind, legacy_id from articles where legacy_id like 'srcms_news:%' limit 1
  union all select 'mineral', legacy_id from minerals where legacy_id like 'srcms_erdes:%' limit 1
  union all select 'glossary', legacy_id from glossary_terms where legacy_id like 'srcms_glossary:%' limit 1
`;
for (const r of rows) console.log(`${r.kind}  ${r.legacy_id}`);
await sql.end();
