import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run admin:promote -- user@example.com");
  const user = await prisma.user.update({ where: { email }, data: { role: "ADMIN" }, select: { id: true, email: true, role: true } });
  console.log("Admin role assigned:", user.email);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
