import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db.js";

async function main() {
  const grades = await Promise.all(
    Array.from({ length: 12 }, (_, index) =>
      prisma.grade.upsert({
        where: { number: index + 1 },
        create: { number: index + 1 },
        update: {},
      }),
    ),
  );
  console.log(`Ready: ${grades.length} grades.`);

  const pashtoSubject = await prisma.subject.upsert({
    where: { slug: "pashto-language" },
    create: {
      slug: "pashto-language",
      translations: { create: [{ language: "PS", name: "پښتو" }] },
    },
    update: {},
  });
  const subjectNames = [
    { language: "EN", name: "Pashto" },
    { language: "FA", name: "زبان پشتو" },
    { language: "PS", name: "پښتو ژبه" },
  ];
  await Promise.all(subjectNames.map(({ language, name }) => prisma.subjectTranslation.upsert({
    where: { subjectId_language: { subjectId: pashtoSubject.id, language } },
    create: { subjectId: pashtoSubject.id, language, name },
    update: { name },
  })));

  const gradeOne = grades.find((grade) => grade.number === 1);
  const pashtoGradeSubject = await prisma.gradeSubject.upsert({
    where: { gradeId_subjectId: { gradeId: gradeOne.id, subjectId: pashtoSubject.id } },
    create: { gradeId: gradeOne.id, subjectId: pashtoSubject.id },
    update: {},
  });
  await prisma.book.upsert({
    where: { slug: "afghanistan-grade-1-pashto-school" },
    create: {
      slug: "afghanistan-grade-1-pashto-school",
      gradeSubjectId: pashtoGradeSubject.id,
      contentLanguage: "PS",
      status: "DRAFT",
      rightsStatus: "UNREVIEWED",
      publisher: "Ministry of Education, Afghanistan",
      edition: "Grade 1 Pashto",
      publicationInfo: "Printed in Kabul, 1398 SH (according to the official PDF metadata).",
      sourceUrl: "https://www.moe.gov.af/sites/default/files/2020-03/G1-Ps-Pashto.pdf",
      translations: {
        create: [{ language: "PS", title: "ښوونځی", summary: "د افغانستان د پوهنې وزارت د لومړي ټولګي د پښتو کتاب؛ د خپرولو مخکې د حقوقو ارزونه اړینه ده." }],
      },
    },
    update: {},
  });
  console.log("Added one unreviewed Grade 1 Pashto source candidate as a draft.");

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.log("Admin seed skipped. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.");
    return;
  }

  if (password.length < 14) {
    throw new Error("ADMIN_PASSWORD must be at least 14 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: process.env.ADMIN_NAME?.trim() || "Little Academy Administrator",
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`Administrator is ready for ${email}.`);
}

main()
  .catch((error) => {
    console.error("Could not seed the administrator.", error.message);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
