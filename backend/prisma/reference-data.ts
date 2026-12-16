import type { PrismaClient } from "@prisma/client";

export const CATEGORIES = [
  { name: "Electrónica", slug: "electronica" },
  { name: "Hogar", slug: "hogar" },
  { name: "Deportes", slug: "deportes" },
  { name: "Ropa", slug: "ropa" },
  { name: "Libros", slug: "libros" },
  { name: "Juguetes", slug: "juguetes" },
  { name: "Coleccionables", slug: "coleccionables" },
  { name: "Servicios", slug: "servicios" },
  { name: "Otros", slug: "otros" },
  { name: "Celulares y tablets", slug: "celulares-tablets" },
  { name: "Computación", slug: "computacion" },
  { name: "Videojuegos y consolas", slug: "videojuegos-consolas" },
  { name: "Fotografía y video", slug: "fotografia-video" },
  { name: "Audio y sonido", slug: "audio-sonido" },
  { name: "Muebles", slug: "muebles" },
  { name: "Electrodomésticos", slug: "electrodomesticos" },
  { name: "Cocina y menaje", slug: "cocina-menaje" },
  { name: "Decoración", slug: "decoracion" },
  { name: "Jardín y plantas", slug: "jardin-plantas" },
  { name: "Herramientas y bricolaje", slug: "herramientas-bricolaje" },
  { name: "Bicicletas y patinetes", slug: "bicicletas-patinetes" },
  { name: "Fitness y gimnasio", slug: "fitness-gimnasio" },
  { name: "Camping y aire libre", slug: "camping-aire-libre" },
  { name: "Calzado", slug: "calzado" },
  { name: "Bolsos y accesorios", slug: "bolsos-accesorios" },
  { name: "Joyería y relojes", slug: "joyeria-relojes" },
  { name: "Belleza y cuidado personal", slug: "belleza-cuidado-personal" },
  { name: "Bebés y maternidad", slug: "bebes-maternidad" },
  { name: "Mascotas", slug: "mascotas" },
  { name: "Instrumentos musicales", slug: "instrumentos-musicales" },
  { name: "Películas, música y vinilos", slug: "peliculas-musica-vinilos" },
  { name: "Juegos de mesa y puzles", slug: "juegos-mesa-puzles" },
  { name: "Arte y manualidades", slug: "arte-manualidades" },
  { name: "Papelería y oficina", slug: "papeleria-oficina" },
  { name: "Material escolar y educativo", slug: "material-escolar-educativo" },
  { name: "Motor y repuestos", slug: "motor-repuestos" },
  { name: "Salud y ortopedia", slug: "salud-ortopedia" },
];

export const CITIES = [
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

/**
 * Datos que la app necesita para funcionar (categorías y ciudades del selector
 * país/ciudad). Seguro de correr en producción: no crea ninguna cuenta.
 */
export async function seedReferenceData(prisma: PrismaClient) {
  console.log("Sembrando ciudades...");
  // Secuencial (no Promise.all): en hosting compartido MySQL limita las
  // conexiones por usuario y abrir muchas a la vez hace que se rechacen.
  const cities = [];
  for (const c of CITIES) {
    cities.push(
      await prisma.city.upsert({
        where: { country_name: { country: c.country, name: c.name } },
        update: {},
        create: c,
      })
    );
  }

  console.log("Sembrando categorías...");
  const categories = [];
  for (const c of CATEGORIES) {
    categories.push(
      await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c })
    );
  }

  return { cities, categories };
}
