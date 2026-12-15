import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Electrónica", slug: "electronica" },
  { name: "Hogar", slug: "hogar" },
  { name: "Deportes", slug: "deportes" },
  { name: "Ropa", slug: "ropa" },
  { name: "Libros", slug: "libros" },
  { name: "Juguetes", slug: "juguetes" },
  { name: "Coleccionables", slug: "coleccionables" },
  { name: "Servicios", slug: "servicios" },
  { name: "Otros", slug: "otros" },
];

const CITIES = [
  // España
  { country: "España", name: "Madrid", latitude: 40.4168, longitude: -3.7038 },
  { country: "España", name: "Barcelona", latitude: 41.3851, longitude: 2.1734 },
  { country: "España", name: "Valencia", latitude: 39.4699, longitude: -0.3763 },
  { country: "España", name: "Sevilla", latitude: 37.3891, longitude: -5.9845 },
  { country: "España", name: "Bilbao", latitude: 43.263, longitude: -2.935 },
  { country: "España", name: "Málaga", latitude: 36.7213, longitude: -4.4214 },
  { country: "España", name: "Zaragoza", latitude: 41.6488, longitude: -0.8891 },
  // México
  { country: "México", name: "Ciudad de México", latitude: 19.4326, longitude: -99.1332 },
  { country: "México", name: "Guadalajara", latitude: 20.6597, longitude: -103.3496 },
  { country: "México", name: "Monterrey", latitude: 25.6866, longitude: -100.3161 },
  // Colombia
  { country: "Colombia", name: "Bogotá", latitude: 4.711, longitude: -74.0721 },
  { country: "Colombia", name: "Medellín", latitude: 6.2442, longitude: -75.5812 },
  { country: "Colombia", name: "Cali", latitude: 3.4516, longitude: -76.532 },
  // Argentina
  { country: "Argentina", name: "Buenos Aires", latitude: -34.6037, longitude: -58.3816 },
  { country: "Argentina", name: "Córdoba", latitude: -31.4201, longitude: -64.1888 },
  // Chile
  { country: "Chile", name: "Santiago", latitude: -33.4489, longitude: -70.6693 },
  { country: "Chile", name: "Valparaíso", latitude: -33.0472, longitude: -71.6127 },
  // Perú
  { country: "Perú", name: "Lima", latitude: -12.0464, longitude: -77.0428 },
  // Ecuador
  { country: "Ecuador", name: "Quito", latitude: -0.1807, longitude: -78.4678 },
  // Uruguay
  { country: "Uruguay", name: "Montevideo", latitude: -34.9011, longitude: -56.1645 },
];

async function main() {
  console.log("Sembrando ciudades...");
  const cities = await Promise.all(
    CITIES.map((c) =>
      prisma.city.upsert({
        where: { country_name: { country: c.country, name: c.name } },
        update: {},
        create: c,
      })
    )
  );
  const cityByName = (name: string) => cities.find((c) => c.name === name)!.id;

  console.log("Sembrando categorías...");
  const categories = await Promise.all(
    CATEGORIES.map((c) =>
      prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c })
    )
  );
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
        cityId: cityByName(l.city),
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
        cityId: cityByName("Madrid"),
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
