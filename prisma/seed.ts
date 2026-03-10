import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("senha123", 10);

  await prisma.user.upsert({
    where: { email: "gestor@empresa.com" },
    update: {},
    create: {
      name: "Gestor RH",
      email: "gestor@empresa.com",
      password: hashedPassword,
      role: Role.MANAGER,
      department: "RH",
    },
  });

  await prisma.user.upsert({
    where: { email: "funcionario@empresa.com" },
    update: {},
    create: {
      name: "João Silva",
      email: "funcionario@empresa.com",
      password: hashedPassword,
      role: Role.EMPLOYEE,
      department: "TI",
    },
  });

  console.log("Seed concluído.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
