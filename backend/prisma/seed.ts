import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedReferenceData } from "./reference-data";

const prisma = new PrismaClient();

async function main() {
  const { cities, categories } = await seedReferenceData(prisma);
  const cityByName = (name: string) => cities.find((c) => c.name === name)!.id;
  const cityFields = (name: string) => {
    const c = cities.find((x) => x.name === name)!;
    return { cityId: c.id, country: c.country, cityName: c.name };
  };
  const byCategory = (slug: string) => categories.find((c) => c.slug === slug)!.id;

  console.log("Sembrando usuario demo...");
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@truequesweb.com" },
    update: { pointsBalance: 50, cityId: cityByName("Madrid") },
    create: {
      name: "Usuario Demo",
      email: "demo@truequesweb.com",
      passwordHash: await bcrypt.hash("demo12345", 10),
      cityId: cityByName("Madrid"),
      pointsBalance: 50,
    },
  });

  const demoListings = [
    {
      title: "Bicicleta de montaña talla M",
      description: "Bicicleta usada en buen estado, pocos kilómetros, frenos revisados.",
      wantedExchange: "Busco una tablet o consola de videojuegos",
      condition: "GOOD" as const,
      categorySlug: "deportes",
      city: "Madrid",
      pointsValue: 40,
      allowPoints: true,
      allowHybrid: true,
    },
    {
      title: "Consola retro con 2 mandos",
      description: "Consola de videojuegos clásica, funciona perfecto, incluye cables.",
      wantedExchange: "Cambio por bicicleta o patines",
      condition: "LIKE_NEW" as const,
      categorySlug: "electronica",
      city: "Barcelona",
      pointsValue: 35,
      allowPoints: true,
      allowHybrid: false,
    },
    {
      title: "Colección de cómics (20 unidades)",
      description: "Lote de cómics clásicos en buen estado de conservación.",
      wantedExchange: "Busco libros de narrativa o figuras coleccionables",
      condition: "GOOD" as const,
      categorySlug: "libros",
      city: "Valencia",
      pointsValue: 20,
      allowPoints: true,
      allowHybrid: false,
    },
    {
      title: "Set de ollas antiadherentes",
      description: "Juego de 5 ollas, poco uso, sin rayones.",
      wantedExchange: "Cambio por pequeños electrodomésticos de cocina",
      condition: "LIKE_NEW" as const,
      categorySlug: "hogar",
      city: "Sevilla",
      pointsValue: 25,
      allowPoints: false,
      allowHybrid: true,
    },
    {
      title: "Figuras de colección edición limitada",
      description: "Figuras originales selladas, nunca abiertas.",
      wantedExchange: "Busco otras figuras de colección o cómics",
      condition: "NEW" as const,
      categorySlug: "coleccionables",
      city: "Ciudad de México",
      pointsValue: 30,
      allowPoints: true,
      allowHybrid: false,
    },
    {
      title: "Chaqueta de cuero talla L",
      description: "Chaqueta de cuero genuino, usada pocas veces.",
      wantedExchange: "Cambio por ropa deportiva talla L",
      condition: "GOOD" as const,
      categorySlug: "ropa",
      city: "Bogotá",
      pointsValue: 15,
      allowPoints: true,
      allowHybrid: false,
    },
  ];

  console.log("Sembrando publicaciones demo (objetos)...");
  for (const l of demoListings) {
    const exists = await prisma.listing.findFirst({ where: { title: l.title } });
    if (exists) continue;
    await prisma.listing.create({
      data: {
        title: l.title,
        description: l.description,
        wantedExchange: l.wantedExchange,
        condition: l.condition,
        ...cityFields(l.city),
        pointsValue: l.pointsValue,
        allowPoints: l.allowPoints,
        allowHybrid: l.allowHybrid,
        ownerId: demoUser.id,
        categoryId: byCategory(l.categorySlug),
      },
    });
  }

  console.log("Sembrando publicación demo (servicio - banco de tiempo)...");
  const serviceTitle = "Clase particular de guitarra (1 hora)";
  const serviceExists = await prisma.listing.findFirst({ where: { title: serviceTitle } });
  if (!serviceExists) {
    await prisma.listing.create({
      data: {
        title: serviceTitle,
        description: "Clase de guitarra para principiantes, presencial u online.",
        wantedExchange: "Busco clases de otro idioma o ayuda con diseño gráfico",
        listingType: "SERVICE",
        durationMinutes: 60,
        ...cityFields("Madrid"),
        pointsValue: 20,
        allowPoints: true,
        allowHybrid: false,
        ownerId: demoUser.id,
        categoryId: byCategory("servicios"),
      },
    });
  }

  console.log("Sembrando wishlist de ejemplo...");
  const wishlistExists = await prisma.wishlistItem.findFirst({
    where: { userId: demoUser.id, title: "Tablet Android" },
  });
  if (!wishlistExists) {
    await prisma.wishlistItem.create({
      data: {
        userId: demoUser.id,
        title: "Tablet Android",
        description: "Busco una tablet Android en buen estado para mis hijos.",
        categoryId: byCategory("electronica"),
        cityId: cityByName("Madrid"),
      },
    });
  }

  console.log("Seed completo.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
