import { PrismaClient } from "@prisma/client";
import { seedReferenceData } from "./reference-data";

// Para producción: solo datos de referencia (ciudades y categorías).
// A diferencia de seed.ts, NO crea ninguna cuenta ni publicación de ejemplo.
const prisma = new PrismaClient();

seedReferenceData(prisma)
  .then(() => console.log("Datos de referencia sembrados."))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
