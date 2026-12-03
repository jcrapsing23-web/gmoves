export type MenuItem = {
  id: string
  name: string
  priceLabel: string
  category: string
}

export type StoreMenu = {
  key: 'jollibee' | 'mang_inasal' | 'mcdonalds'
  name: string
  aliases: string[]
  items: MenuItem[]
}

export const STORE_MENUS: StoreMenu[] = [
  {
    key: 'jollibee',
    name: 'Jollibee',
    aliases: ['jollibee', 'jbee', 'chickenjoy'],
    items: [
      { id: 'jb-c1', name: 'C1 1-pc. Chickenjoy', priceLabel: '₱111', category: 'Chickenjoy' },
      { id: 'jb-c2', name: 'C2 2-pc. Chickenjoy', priceLabel: '₱205', category: 'Chickenjoy' },
      { id: 'jb-c3', name: 'C3 1-pc. Chickenjoy w/ Jolly Spaghetti', priceLabel: '₱195', category: 'Chickenjoy' },
      { id: 'jb-c4', name: 'C4 1-pc. Chickenjoy w/ Palabok', priceLabel: '₱272', category: 'Chickenjoy' },
      { id: 'jb-c5', name: 'C5 1-pc. Chickenjoy w/ Fries', priceLabel: '₱179', category: 'Chickenjoy' },
      { id: 'jb-bkt-4', name: '4-pc. Chickenjoy Bucket', priceLabel: '₱398', category: 'Buckets' },
      { id: 'jb-bkt-6', name: '6-pc. Chickenjoy Bucket', priceLabel: '₱552', category: 'Buckets' },
      { id: 'jb-bkt-8', name: '8-pc. Chickenjoy Bucket', priceLabel: '₱709', category: 'Buckets' },
      { id: 'jb-sm-a', name: 'Super Meal A (Chickenjoy, Half Spag, Yumburger, Rice & Drink)', priceLabel: '₱210', category: 'Super Meals' },
      { id: 'jb-sm-b', name: 'Super Meal B (Chickenjoy, Half Spag, Fries, Rice & Drink)', priceLabel: '₱210', category: 'Super Meals' },
      { id: 'jb-sm-c', name: 'Super Meal C (Chickenjoy, Half Spag, Burger Steak, Rice & Drink)', priceLabel: '₱242', category: 'Super Meals' },
      { id: 'jb-sm-d', name: 'Super Meal D (Yumburger, Half Spag, Fries, Rice & Drink)', priceLabel: '₱158', category: 'Super Meals' },
      { id: 'jb-b1', name: 'B1 1-pc. Burger Steak', priceLabel: '₱90', category: 'Burgers & Steak' },
      { id: 'jb-b2', name: 'B2 2-pc. Burger Steak', priceLabel: '₱157', category: 'Burgers & Steak' },
      { id: 'jb-y1', name: 'Y1 Yumburger', priceLabel: '₱153', category: 'Burgers & Steak' },
      { id: 'jb-y2', name: 'Y2 Original Cheesy Yumburger', priceLabel: '₱158', category: 'Burgers & Steak' },
      { id: 'jb-y4', name: 'Y4 Champ Jr.', priceLabel: '₱231', category: 'Burgers & Steak' },
      { id: 'jb-s2', name: 'S2 Jolly Spaghetti', priceLabel: '₱146', category: 'Spaghetti & Snacks' },
      { id: 'jb-s6', name: 'Jolly Spaghetti Family Pan', priceLabel: '₱300', category: 'Spaghetti & Snacks' },
      { id: 'jb-fries-float', name: 'Reg. Fries w/ Coke Float', priceLabel: '₱104', category: 'Spaghetti & Snacks' },
      { id: 'jb-fries-sundae', name: 'Reg. Fries w/ Mini Choco Sundae', priceLabel: '₱104', category: 'Spaghetti & Snacks' },
      { id: 'jb-bf-pancake', name: '2-pc. Pancake (Breakfast)', priceLabel: '₱95', category: 'Breakfast' },
      { id: 'jb-bf-tapa', name: 'Beef Tapa (Breakfast)', priceLabel: '₱142', category: 'Breakfast' },
      { id: 'jb-bf-longg', name: 'Longganisa (Breakfast)', priceLabel: '₱142', category: 'Breakfast' },
    ],
  },
  {
    key: 'mang_inasal',
    name: 'Mang Inasal',
    aliases: ['mang inasal', 'inasal', 'paa', 'pecho'],
    items: [
      { id: 'mi-reg', name: 'Chicken Inasal Regular (Solo)', priceLabel: '₱109', category: 'Chicken Inasal' },
      { id: 'mi-pm1', name: 'Paa Large PM1 (Solo)', priceLabel: '₱153', category: 'Chicken Inasal' },
      { id: 'mi-pm2', name: 'Pecho Large PM2 (Solo)', priceLabel: '₱183', category: 'Chicken Inasal' },
      { id: 'mi-bbq', name: 'Pork BBQ (Solo)', priceLabel: '₱109', category: 'BBQ & Ihaw' },
      { id: 'mi-sp-bbq', name: 'Spicy Pork BBQ (Solo)', priceLabel: '₱160', category: 'BBQ & Ihaw' },
      { id: 'mi-liempo', name: 'Grilled Liempo (Solo)', priceLabel: '₱149', category: 'BBQ & Ihaw' },
      { id: 'mi-sizz-liempo', name: 'Sizzling Liempo w/ Mushroom Gravy & Java Rice (Solo)', priceLabel: '₱161', category: 'BBQ & Ihaw' },
      { id: 'mi-sisig', name: 'Bangus Sisig (Solo)', priceLabel: '₱149', category: 'BBQ & Ihaw' },
      { id: 'mi-bowl-garlic', name: 'SulitBowl Soy Garlic Chicken (Solo)', priceLabel: '₱98', category: 'SulitBowls & Merienda' },
      { id: 'mi-bowl-sisig', name: 'SulitBowl Pork Sisig (Solo)', priceLabel: '₱98', category: 'SulitBowls & Merienda' },
      { id: 'mi-palabok', name: 'Palabok Regular (Solo)', priceLabel: '₱98', category: 'SulitBowls & Merienda' },
      { id: 'mi-togue-2', name: '2 pc. Lumpiang Togue', priceLabel: '₱61', category: 'SulitBowls & Merienda' },
      { id: 'mi-sf-paa', name: 'Solo Fiesta Chicken Inasal Paa (Solo)', priceLabel: '₱251', category: 'Solo Fiesta' },
      { id: 'mi-sf-paa-bbq', name: 'Solo Fiesta Paa & 1 pc. Pork BBQ (Solo)', priceLabel: '₱285', category: 'Solo Fiesta' },
      { id: 'mi-buddy-bbq', name: 'Buddy Fiesta Meal Chicken Inasal & Pork BBQ (w/ Drinks)', priceLabel: '₱512', category: 'Fiesta Bundles' },
      { id: 'mi-fam-bbq', name: 'Family Fiesta Meal Chicken Inasal & Pork BBQ (w/ Drinks)', priceLabel: '₱942', category: 'Fiesta Bundles' },
      { id: 'mi-hh-reg', name: 'Extra Creamy Halo-Halo Regular (16oz)', priceLabel: '₱105', category: 'Halo-Halo' },
      { id: 'mi-cdl-reg', name: 'Crema de Leche Halo-Halo Regular (16oz)', priceLabel: '₱105', category: 'Halo-Halo' },
    ],
  },
  {
    key: 'mcdonalds',
    name: "McDonald's",
    aliases: ['mcdonalds', "mcdonald's", 'mcdo', 'mcd'],
    items: [
      { id: 'mc-chk-1', name: '1-pc. Chicken McDo (Med Meal)', priceLabel: '₱202', category: 'Chicken & Meals' },
      { id: 'mc-chk-2', name: '2-pc. Chicken McDo (Med Meal)', priceLabel: '₱285', category: 'Chicken & Meals' },
      { id: 'mc-chk-spag', name: '1-pc. Chicken McDo w/ McSpaghetti (Med Meal)', priceLabel: '₱262', category: 'Chicken & Meals' },
      { id: 'mc-mega-200', name: 'Chicken McDo Mega Meal w/ Fries & Drink', priceLabel: '₱200', category: 'Chicken & Meals' },
      { id: 'mc-mega-204', name: 'Chicken McDo Mega Meal w/ Mushroom Pepper Steak', priceLabel: '₱204', category: 'Chicken & Meals' },
      { id: 'mc-sulit-99', name: 'McSavers Sulit-Busog Meal', priceLabel: '₱99', category: 'Chicken & Meals' },
      { id: 'mc-share-6', name: '6-pc. Chicken McDo McShare Box', priceLabel: '₱520', category: 'Chicken & Meals' },
      { id: 'mc-share-8', name: '8-pc. Chicken McDo McShare Box', priceLabel: '₱655', category: 'Chicken & Meals' },
      { id: 'mc-dbl-cb', name: 'Double Cheeseburger (Med Meal)', priceLabel: '₱255', category: 'Burgers' },
      { id: 'mc-cb', name: 'Cheeseburger (Med Meal)', priceLabel: '₱169', category: 'Burgers' },
      { id: 'mc-bigmac', name: 'Big Mac (Med Meal)', priceLabel: '₱278', category: 'Burgers' },
      { id: 'mc-qpc', name: 'Quarter Pounder w/ Cheese (Med Meal)', priceLabel: '₱278', category: 'Burgers' },
      { id: 'mc-mcchk', name: 'McChicken (Med Meal)', priceLabel: '₱230', category: 'Burgers' },
      { id: 'mc-korea-spicy', name: 'Yangnyeom McSpicy Meal (Med)', priceLabel: '₱265', category: 'Specials & Snacks' },
      { id: 'mc-korea-combo', name: 'Taste of Korea Combo (Small)', priceLabel: '₱169', category: 'Specials & Snacks' },
      { id: 'mc-bbq-chk', name: 'Creamy BBQ Crispy Chicken Sandwich Small Meal', priceLabel: '₱79', category: 'Specials & Snacks' },
      { id: 'mc-bbq-bgr', name: 'Creamy BBQ Burger McDo Small Meal', priceLabel: '₱79', category: 'Specials & Snacks' },
      { id: 'mc-choco-puff', name: 'Choco Lava Puff Combo', priceLabel: '₱79', category: 'Specials & Snacks' },
      { id: 'mc-bf-longg', name: 'Longganisa w/ Egg & Garlic Rice (Med Meal)', priceLabel: '₱140', category: 'Breakfast' },
      { id: 'mc-bf-hotcake', name: '2-pc. Hotcakes (Med Meal)', priceLabel: '₱151', category: 'Breakfast' },
      { id: 'mc-bf-muffin', name: 'Sausage McMuffin w/ Egg (Med Meal)', priceLabel: '₱169', category: 'Breakfast' },
    ],
  },
]

export function detectStoreMenu(pickupAddress: string): StoreMenu | null {
  const lower = pickupAddress.toLowerCase()
  for (const menu of STORE_MENUS) {
    if (menu.aliases.some((alias) => lower.includes(alias))) {
      return menu
    }
  }
  return null
}