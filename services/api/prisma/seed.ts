import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const brand = await prisma.brand.upsert({
    where: { name: "SizeSync Studio" },
    update: {},
    create: { name: "SizeSync Studio" }
  });

  const products = [
    {
      slug: "everyday-classic-tee",
      name: "Everyday Classic T-Shirt",
      description: "A versatile everyday cotton tee. Size guidance will appear when a compatible chart is verified.",
      category: "T-shirts",
      subcategory: "Crew Neck",
      gender: "Unisex",
      fit: "Regular",
      pricePaise: 79900,
      sizes: ["XS", "S", "M", "L", "XL"]
    },
    {
      slug: "straight-fit-denim",
      name: "Straight Fit Jeans",
      description: "A clean straight-fit denim essential. Size guidance will appear when a compatible chart is verified.",
      category: "Jeans",
      subcategory: "Denim",
      gender: "Unisex",
      fit: "Straight",
      pricePaise: 179900,
      sizes: ["28", "30", "32", "34", "36"]
    }
  ];

  for (const item of products) {
    const { sizes, ...data } = item;
    const product = await prisma.product.upsert({
      where: { slug: data.slug },
      update: { ...data, brandId: brand.id },
      create: { ...data, brandId: brand.id }
    });
    for (const size of sizes) {
      await prisma.productVariant.upsert({
        where: { productId_size: { productId: product.id, size } },
        update: {},
        create: {
          productId: product.id,
          size,
          sku: `${data.slug}-${size.toLowerCase()}`,
          stock: 10
        }
      });
    }
  }
}

main()
  .then(() => console.log("SizeSync seed completed."))
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(async () => prisma.$disconnect());
