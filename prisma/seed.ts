import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

config();
config({ path: ".env.local", override: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DIRECT_URL or DATABASE_URL in .env / .env.local");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(connectionString),
});

const DEMO_AUTHOR_ID = "00000000-0000-4000-8000-000000000001";

const SEED_RECIPES = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    title: "Creamy Garlic Tuscan Salmon",
    description:
      "Pan-seared salmon fillets simmered in a rich garlic parmesan cream sauce with sun-dried tomatoes and fresh spinach.",
    cuisine: "Italian",
    difficulty: "easy",
    prepTimeMin: 10,
    cookTimeMin: 20,
    servings: 4,
    calories: 520,
    tags: ["seafood", "weeknight", "low-carb"],
    instructions: [
      "Pat salmon fillets dry and season generously with salt and black pepper.",
      "Sear salmon skin-side down in olive oil over medium-high heat for 4 minutes per side, then set aside.",
      "In the same skillet, saute minced garlic and sun-dried tomatoes for 1 minute.",
      "Pour in heavy cream and chicken broth; simmer until slightly thickened.",
      "Stir in grated parmesan and baby spinach until wilted, then return salmon to the pan to warm through.",
    ],
    ingredients: [
      { name: "Salmon fillets", quantity: "4 (6 oz) fillets", optional: false },
      { name: "Heavy cream", quantity: "1 cup", optional: false },
      { name: "Garlic", quantity: "4 cloves, minced", optional: false },
      { name: "Baby spinach", quantity: "2 cups", optional: false },
      { name: "Sun-dried tomatoes", quantity: "1/3 cup, chopped", optional: false },
      { name: "Parmesan cheese", quantity: "1/2 cup, grated", optional: true },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    title: "Street-Style Chicken Tacos",
    description:
      "Charred citrus-marinated chicken thighs served on warm corn tortillas with crisp onion, cilantro, and lime.",
    cuisine: "Mexican",
    difficulty: "easy",
    prepTimeMin: 15,
    cookTimeMin: 15,
    servings: 4,
    calories: 410,
    tags: ["tacos", "quick", "high-protein"],
    instructions: [
      "Toss diced chicken thighs with lime juice, cumin, chili powder, garlic powder, and salt.",
      "Sear chicken in a hot cast-iron skillet until charred and cooked through, about 8 minutes.",
      "Warm corn tortillas directly over a gas flame or dry skillet until pliable.",
      "Assemble tacos with chicken, diced white onion, fresh cilantro, and a squeeze of lime.",
    ],
    ingredients: [
      { name: "Chicken thighs", quantity: "1.5 lbs, boneless", optional: false },
      { name: "Corn tortillas", quantity: "12 small", optional: false },
      { name: "White onion", quantity: "1/2 cup, finely diced", optional: false },
      { name: "Fresh cilantro", quantity: "1/2 cup, chopped", optional: false },
      { name: "Lime", quantity: "2, cut into wedges", optional: false },
      { name: "Cotija cheese", quantity: "1/4 cup, crumbled", optional: true },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    title: "Crispy Sesame Ginger Tofu Bowl",
    description:
      "Golden pan-fried tofu glazed in a savory soy-ginger-maple sauce over steamed jasmine rice with pickled cucumbers.",
    cuisine: "Asian",
    difficulty: "medium",
    prepTimeMin: 20,
    cookTimeMin: 15,
    servings: 2,
    calories: 480,
    tags: ["vegan", "bowl", "crispy"],
    instructions: [
      "Press extra-firm tofu for 15 minutes, cube, and toss lightly in cornstarch.",
      "Pan-fry tofu cubes in neutral oil until crisp and golden on all sides.",
      "Whisk soy sauce, grated ginger, garlic, sesame oil, and maple syrup; pour over tofu and toss to glaze.",
      "Serve over steamed jasmine rice with sliced cucumbers, scallions, and toasted sesame seeds.",
    ],
    ingredients: [
      { name: "Extra-firm tofu", quantity: "14 oz block", optional: false },
      { name: "Jasmine rice", quantity: "1 cup, uncooked", optional: false },
      { name: "Soy sauce", quantity: "3 tbsp", optional: false },
      { name: "Fresh ginger", quantity: "1 tbsp, grated", optional: false },
      { name: "Sesame oil", quantity: "1 tbsp", optional: false },
      { name: "Toasted sesame seeds", quantity: "1 tbsp", optional: true },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    title: "Classic Smash Burger",
    description:
      "Lacy-edged seared beef patties with melted American cheese, caramelized onions, and tangy house sauce on toasted brioche.",
    cuisine: "American",
    difficulty: "easy",
    prepTimeMin: 10,
    cookTimeMin: 10,
    servings: 2,
    calories: 690,
    tags: ["comfort-food", "grill", "fast"],
    instructions: [
      "Divide ground chuck into four 2.5 oz loose balls without overworking the meat.",
      "Heat a cast-iron griddle until smoking; place beef balls down and smash flat with a sturdy spatula.",
      "Season with salt and pepper, cook 2 minutes until edges lace, flip, and top with American cheese.",
      "Toast buttered brioche buns, spread burger sauce, and stack double patties with dill pickles.",
    ],
    ingredients: [
      { name: "Ground beef (80/20)", quantity: "10 oz", optional: false },
      { name: "American cheese", quantity: "4 slices", optional: false },
      { name: "Brioche buns", quantity: "2", optional: false },
      { name: "Dill pickles", quantity: "6 slices", optional: false },
      { name: "Burger sauce", quantity: "3 tbsp", optional: true },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    title: "Mediterranean Lemon Herb Chicken",
    description:
      "Roasted chicken breast marinated in olive oil, oregano, and lemon, paired with roasted cherry tomatoes and Kalamata olives.",
    cuisine: "Mediterranean",
    difficulty: "medium",
    prepTimeMin: 15,
    cookTimeMin: 25,
    servings: 4,
    calories: 390,
    tags: ["healthy", "sheet-pan", "gluten-free"],
    instructions: [
      "Whisk olive oil, lemon juice, dried oregano, minced garlic, salt, and pepper.",
      "Coat chicken breasts and arrange on a sheet pan with cherry tomatoes and red onion wedges.",
      "Roast at 400F (200C) for 22-25 minutes until chicken reaches 165F internal temperature.",
      "Scatter Kalamata olives and crumbled feta over the pan before serving.",
    ],
    ingredients: [
      { name: "Chicken breast", quantity: "4 (6 oz) breasts", optional: false },
      { name: "Cherry tomatoes", quantity: "2 cups", optional: false },
      { name: "Olive oil", quantity: "1/4 cup", optional: false },
      { name: "Kalamata olives", quantity: "1/2 cup, pitted", optional: false },
      { name: "Feta cheese", quantity: "1/2 cup, crumbled", optional: true },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    title: "Spicy Miso Ramen",
    description:
      "Rich umami miso-chili broth with springy ramen noodles, soft-boiled jammy egg, charred corn, and scallions.",
    cuisine: "Japanese",
    difficulty: "hard",
    prepTimeMin: 20,
    cookTimeMin: 25,
    servings: 2,
    calories: 560,
    tags: ["noodles", "soup", "spicy"],
    instructions: [
      "Simmer eggs for 6.5 minutes, then shock in an ice bath and peel.",
      "Saute garlic, ginger, and chili bean paste in sesame oil; whisk in red miso and chicken or vegetable stock.",
      "Simmer broth gently for 15 minutes without boiling.",
      "Cook fresh ramen noodles separately, divide into bowls, ladle hot broth over, and top with egg, corn, and scallions.",
    ],
    ingredients: [
      { name: "Fresh ramen noodles", quantity: "2 portions", optional: false },
      { name: "Red miso paste", quantity: "3 tbsp", optional: false },
      { name: "Chicken stock", quantity: "4 cups", optional: false },
      { name: "Eggs", quantity: "2 large", optional: false },
      { name: "Sweet corn", quantity: "1/2 cup", optional: true },
    ],
    status: "published",
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    title: "Bistro Coq au Vin Blanc",
    description:
      "Braised chicken thighs in dry white wine, cremini mushrooms, pearl onions, tarragon, and creme fraiche.",
    cuisine: "French",
    difficulty: "hard",
    prepTimeMin: 25,
    cookTimeMin: 40,
    servings: 4,
    calories: 580,
    tags: ["french", "braise", "dinner-party"],
    instructions: [
      "Render diced bacon in a Dutch oven until crisp, then brown seasoned chicken thighs on both sides.",
      "Saute cremini mushrooms, shallots, and garlic in the drippings until golden.",
      "Deglaze with dry white wine, scraping browned bits, then add chicken stock and fresh thyme.",
      "Return chicken to the pot, cover, and braise gently for 25 minutes.",
      "Swirl in Dijon mustard, creme fraiche, and chopped tarragon before serving.",
    ],
    ingredients: [
      { name: "Chicken thighs", quantity: "400g", optional: false },
      { name: "Dry white wine", quantity: "1 1/2 cups", optional: false },
      { name: "Cremini mushrooms", quantity: "250g, halved", optional: false },
      { name: "Dijon mustard", quantity: "1 1/2 tbsp", optional: false },
      { name: "Creme fraiche", quantity: "1/3 cup", optional: false },
      { name: "Sea salt and black pepper", quantity: "salt to taste", optional: false },
    ],
    status: "published",
  },
  {
    id: "10000000-0000-4000-8000-000000000099",
    title: "Secret Test Kitchen Souffle (Draft)",
    description:
      "Unpublished test recipe used to verify draft isolation and 404 boundaries in catalog and detail views.",
    cuisine: "French",
    difficulty: "hard",
    prepTimeMin: 30,
    cookTimeMin: 20,
    servings: 2,
    calories: 450,
    tags: ["draft-test"],
    instructions: [
      "Prepare ramekins with butter and finely grated Gruyere.",
      "Fold whipped egg whites into warm bechamel base and bake immediately.",
    ],
    ingredients: [
      { name: "Eggs", quantity: "4 large", optional: false },
      { name: "Gruyere cheese", quantity: "1 cup, grated", optional: false },
    ],
    status: "draft",
  },
];

async function main() {
  console.log("Seeding Cooking Roulette database...");

  const author = await prisma.user.upsert({
    where: { email: "demo@cooking-roulette.local" },
    update: { displayName: "Chef Demo" },
    create: {
      id: DEMO_AUTHOR_ID,
      email: "demo@cooking-roulette.local",
      displayName: "Chef Demo",
    },
  });

  for (const r of SEED_RECIPES) {
    const recipeStatus = "status" in r && r.status ? r.status : "published";
    const recipe = await prisma.recipe.upsert({
      where: { id: r.id },
      update: {
        title: r.title,
        description: r.description,
        cuisine: r.cuisine,
        difficulty: r.difficulty,
        prepTimeMin: r.prepTimeMin,
        cookTimeMin: r.cookTimeMin,
        servings: r.servings,
        calories: r.calories,
        instructions: r.instructions,
        tags: r.tags,
        status: recipeStatus,
      },
      create: {
        id: r.id,
        title: r.title,
        description: r.description,
        cuisine: r.cuisine,
        difficulty: r.difficulty,
        prepTimeMin: r.prepTimeMin,
        cookTimeMin: r.cookTimeMin,
        servings: r.servings,
        calories: r.calories,
        instructions: r.instructions,
        tags: r.tags,
        status: recipeStatus,
        authorId: author.id,
      },
    });

    for (const ing of r.ingredients) {
      const normalized = ing.name.trim().toLowerCase();
      const ingredient = await prisma.ingredient.upsert({
        where: { name: normalized },
        update: {},
        create: { name: normalized },
      });

      await prisma.recipeIngredient.upsert({
        where: {
          recipeId_ingredientId: {
            recipeId: recipe.id,
            ingredientId: ingredient.id,
          },
        },
        update: {
          quantity: ing.quantity,
          optional: ing.optional,
        },
        create: {
          recipeId: recipe.id,
          ingredientId: ingredient.id,
          quantity: ing.quantity,
          optional: ing.optional,
        },
      });
    }
  }

  // Seed a public shared RoulettePool + weighted items + spin history
  const demoPoolId = "20000000-0000-4000-8000-000000000001";
  await prisma.roulettePool.upsert({
    where: { id: demoPoolId },
    update: {
      name: "Weeknight Dinner Wheel",
      isPublic: true,
      shareCode: "DEMO2026CR",
    },
    create: {
      id: demoPoolId,
      name: "Weeknight Dinner Wheel",
      userId: author.id,
      isPublic: true,
      shareCode: "DEMO2026CR",
    },
  });

  const poolWeights = [
    { recipeId: "10000000-0000-4000-8000-000000000001", weight: 3 },
    { recipeId: "10000000-0000-4000-8000-000000000002", weight: 2 },
    { recipeId: "10000000-0000-4000-8000-000000000003", weight: 2 },
    { recipeId: "10000000-0000-4000-8000-000000000006", weight: 1 },
  ];

  for (const pw of poolWeights) {
    await prisma.roulettePoolRecipe.upsert({
      where: {
        poolId_recipeId: {
          poolId: demoPoolId,
          recipeId: pw.recipeId,
        },
      },
      update: { weight: pw.weight },
      create: {
        poolId: demoPoolId,
        recipeId: pw.recipeId,
        weight: pw.weight,
      },
    });
  }

  await prisma.rouletteSpin.upsert({
    where: { id: "40000000-0000-4000-8000-000000000001" },
    update: {},
    create: {
      id: "40000000-0000-4000-8000-000000000001",
      poolId: demoPoolId,
      recipeId: "10000000-0000-4000-8000-000000000001",
    },
  });

  // Seed a demo Collection
  const demoCollectionId = "30000000-0000-4000-8000-000000000001";
  await prisma.collection.upsert({
    where: { id: demoCollectionId },
    update: { name: "Chef Favorites" },
    create: {
      id: demoCollectionId,
      name: "Chef Favorites",
      userId: author.id,
    },
  });

  for (const rid of [
    "10000000-0000-4000-8000-000000000001",
    "10000000-0000-4000-8000-000000000004",
    "10000000-0000-4000-8000-000000000007",
  ]) {
    await prisma.collectionRecipe.upsert({
      where: {
        collectionId_recipeId: {
          collectionId: demoCollectionId,
          recipeId: rid,
        },
      },
      update: {},
      create: {
        collectionId: demoCollectionId,
        recipeId: rid,
      },
    });
  }

  console.log(
    `Seeded ${SEED_RECIPES.length} recipes (7 published + 1 draft), 1 shared roulette pool (DEMO2026CR), and 1 collection.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
