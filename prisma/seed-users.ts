
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/db";

async function main() {
  const adminHash = await bcrypt.hash("Admin@1234", 10);
  const agentHash = await bcrypt.hash("Agent@1234", 10);

  await prisma.user.upsert({
    where: { email: "admin@apexagent.io" },
    update: {},
    create: {
      name: "Admin Operator",
      email: "admin@apexagent.io",
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "agent@apexagent.io" },
    update: {},
    create: {
      name: "Sales Agent",
      email: "agent@apexagent.io",
      passwordHash: agentHash,
      role: "AGENT",
    },
  });

  console.log("Seeded ADMIN and AGENT users");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
  