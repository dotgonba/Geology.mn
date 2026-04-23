import postgres from "postgres";
const sql = postgres(process.env.DIRECT_DATABASE_URL, { max: 1, onnotice:()=>{} });
const r = await sql`
  select
    (select count(*) from minerals) as minerals,
    (select count(*) from minerals where subtype='mineral') as m,
    (select count(*) from minerals where subtype='rock') as r,
    (select count(*) from minerals where subtype='study') as s,
    (select count(*) from mineral_translations) as tr,
    (select count(*) from glossary_terms) as terms,
    (select count(*) from glossary_translations) as term_tr
`;
console.log(r[0]);
await sql.end();
