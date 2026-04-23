import postgres from "postgres";
const sql = postgres(process.env.DIRECT_DATABASE_URL, { max: 1, onnotice:()=>{} });
const r = await sql`
  select
    (select count(*) from articles) as articles,
    (select count(*) from article_translations) as translations,
    (select count(*) from article_translations where locale='mn') as mn,
    (select count(*) from article_translations where locale='en') as en,
    (select count(*) from tags) as tags,
    (select count(*) from article_tags) as article_tags
`;
console.log(r[0]);
const samples = await sql`
  select at.locale, at.title, at.slug, a.category
  from article_translations at
  join articles a on a.id=at.article_id
  order by a.published_at desc
  limit 6
`;
console.log("\nNewest 6:");
for (const s of samples) console.log(`  [${s.locale}] ${(s.category ?? 'none').padEnd(12)} /${s.locale}/articles/${s.slug}`);
for (const s of samples) console.log(`     ${s.title.slice(0,90)}`);
await sql.end();
