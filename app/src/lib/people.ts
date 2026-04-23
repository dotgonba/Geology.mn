import "server-only";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { people } from "@/db/schema";

export type PersonRow = {
  id: number;
  name: string;
  surname: string | null;
  university: string | null;
  degree: string | null;
  birthYear: number | null;
  bio: string | null;
  email: string | null;
};

export async function fetchPeople(): Promise<PersonRow[]> {
  return db
    .select({
      id: people.id,
      name: people.name,
      surname: people.surname,
      university: people.university,
      degree: people.degree,
      birthYear: people.birthYear,
      bio: people.bio,
      email: people.email,
    })
    .from(people)
    .orderBy(asc(sql`lower(${people.name})`));
}
