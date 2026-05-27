const mongoose = require('mongoose');
require('dotenv').config();
const Recipe = require('../models/Recipe');

const data = [
  {
    title: 'French Toast',
    description: 'Classic breakfast french toast',
    image: 'https://www.allrecipes.com/thmb/GHsW45mTpy_2EFSjCNEPdeo7Tek=/0x512/filters:no_upscale():max_bytes(150000):strip_icc()/ALR-recipe-16895-fluffy-french-toast-hero-01-ddmfs-4x3-7fd61e054f2c4f0f868b7ab0dd8767ae.jpg',
    ingredients: ['bread', 'eggs', 'milk', 'cinnamon', 'sugar'],
    steps: ['Beat eggs and milk', 'Dip bread', 'Fry until golden'],
    cookTime: '15 mins',
    rating: 4.5,
    sourceUrl: 'https://example.com/french-toast',
    tags: ['breakfast', 'quick']
  },
  {
    title: 'Butter Chicken',
    description: 'Creamy butter chicken',
    image: 'https://images.immediate.co.uk/production/volatile/sites/30/2021/02/butter-chicken-ac2ff98.jpg?quality=90&resize=440,400',
    ingredients: ['chicken', 'butter', 'tomatoes', 'cream'],
    steps: ['Marinate chicken', 'Cook sauce', 'Combine and simmer'],
    cookTime: '45 mins',
    rating: 4.8,
    sourceUrl: 'https://example.com/butter-chicken',
    tags: ['dinner', 'indian']
  },
  {
  title: 'Paneer Tikka Masala',
  description: 'Grilled paneer in rich tikka masala gravy',
  image: 'https://cdn.prod.website-files.com/65e2ec4e51f6693a3af9151d/660bbc2bf96bfa42f8c93333_f0ef7b68-009e-4c37-bdd5-f67ca31339eb.webp',
  ingredients: ['paneer', 'yogurt', 'spices', 'tomato gravy'],
  steps: ['Marinate paneer', 'Grill paneer', 'Cook masala gravy', 'Combine'],
  cookTime: '40 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/paneer-tikka-masala',
  tags: ['dinner', 'indian', 'vegetarian']
},
{
  title: 'Chicken Biryani',
  description: 'Layered aromatic rice and chicken',
  image: 'https://www.cubesnjuliennes.com/wp-content/uploads/2020/07/Chicken-Biryani-Recipe.jpg',
  ingredients: ['chicken', 'basmati rice', 'spices', 'yogurt'],
  steps: ['Cook chicken', 'Parboil rice', 'Layer and steam'],
  cookTime: '1 hr 10 mins',
  rating: 4.9,
  sourceUrl: 'https://example.com/chicken-biryani',
  tags: ['dinner', 'indian']
},
{
  title: 'Masala Dosa',
  description: 'Crispy dosa with potato masala filling',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYm7nVPfEYIJIRW93FV-URxnjH9thweMxvqEOLTcy4jc8NPuvlsZmthrdu9tMbiMsEGB1lCOYEzmOeJoFYNwlwHAEjX8ZeWveZk1n93XWM&s=10',
  ingredients: ['rice batter', 'potato', 'spices'],
  steps: ['Make batter', 'Prepare potato filling', 'Cook dosa'],
  cookTime: '50 mins',
  rating: 4.8,
  sourceUrl: 'https://example.com/masala-dosa',
  tags: ['breakfast', 'indian']
},
{
  title: 'Dal Makhani',
  description: 'Slow-cooked black lentils in creamy gravy',
  image: 'https://sinfullyspicy.com/wp-content/uploads/2015/03/4-1.jpg',
  ingredients: ['black lentils', 'kidney beans', 'cream', 'spices'],
  steps: ['Boil lentils', 'Prepare masala', 'Simmer for hours'],
  cookTime: '1 hr 30 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/dal-makhani',
  tags: ['dinner', 'indian', 'vegetarian']
},
{
  title: 'Aloo Paratha',
  description: 'Stuffed potato flatbread',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTxNJiuPVKv48BB7Tz2wVfLjMyLvPnatfq1vg&s',
  ingredients: ['wheat flour', 'potato', 'spices'],
  steps: ['Prepare dough', 'Make stuffing', 'Roll and cook'],
  cookTime: '35 mins',
  rating: 4.6,
  sourceUrl: 'https://example.com/aloo-paratha',
  tags: ['breakfast', 'indian']
},
{
  title: 'Chole Bhature',
  description: 'Spicy chickpeas with fried bhature',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRyta2FEc05FPDkoHtzey9a8nmlgumGb7lDew&s',
  ingredients: ['chickpeas', 'spices', 'flour'],
  steps: ['Cook chole', 'Prepare dough', 'Fry bhature'],
  cookTime: '50 mins',
  rating: 4.8,
  sourceUrl: 'https://example.com/chole-bhature',
  tags: ['lunch', 'indian']
},
{
  title: 'Mutton Rogan Josh',
  description: 'Classic Kashmiri-style mutton curry',
  image: 'https://www.whiskaffair.com/wp-content/uploads/2023/12/Lamb-Rogan-Josh-2-3.jpg',
  ingredients: ['mutton', 'spices', 'yogurt'],
  steps: ['Brown mutton', 'Cook spices', 'Simmer until tender'],
  cookTime: '1 hr 20 mins',
  rating: 4.9,
  sourceUrl: 'https://example.com/rogan-josh',
  tags: ['dinner', 'indian']
},
{
  title: 'Pav Bhaji',
  description: 'Spicy mashed vegetable curry with pav',
  image: 'https://www.cubesnjuliennes.com/wp-content/uploads/2020/07/Instant-Pot-Mumbai-Pav-Bhaji-Recipe.jpg',
  ingredients: ['vegetables', 'butter', 'spices', 'pav buns'],
  steps: ['Cook veggies', 'Mash and season', 'Serve with toasted pav'],
  cookTime: '45 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/pav-bhaji',
  tags: ['street food', 'indian']
},
{
  title: 'Hyderabadi Haleem',
  description: 'Rich wheat and meat porridge',
  image: 'https://vismaifood.com/storage/app/uploads/public/55d/d08/075/thumb__1200_0_0_0_auto.jpg',
  ingredients: ['mutton', 'broken wheat', 'lentils', 'spices'],
  steps: ['Cook meat', 'Add wheat/lentils', 'Slow cook until creamy'],
  cookTime: '2 hrs',
  rating: 4.8,
  sourceUrl: 'https://example.com/haleem',
  tags: ['dinner', 'indian']
},
{
  title: 'Rajma Chawal',
  description: 'Comforting kidney bean curry with rice',
  image: 'https://www.kuchpakrahahai.in/wp-content/uploads/2023/05/Rajma-chawal.jpg',
  ingredients: ['kidney beans', 'spices', 'tomato', 'rice'],
  steps: ['Boil beans', 'Cook gravy', 'Simmer together'],
  cookTime: '55 mins',
  rating: 4.6,
  sourceUrl: 'https://example.com/rajma-chawal',
  tags: ['lunch', 'indian']
},
{
  title: 'Kadai Chicken',
  description: 'Stir-fried chicken in spicy kadai masala',
  image: 'https://spicecravings.com/wp-content/uploads/2021/01/Chicken-Karahi-Featured-1.jpg',
  ingredients: ['chicken', 'capsicum', 'spices'],
  steps: ['Prepare kadai masala', 'Cook chicken', 'Add veggies'],
  cookTime: '40 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/kadai-chicken',
  tags: ['dinner', 'indian']
},
{
  title: 'Vegetable Pulao',
  description: 'Fragrant rice with mixed vegetables',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRXh8JwS9wEk8r2un31eZJtUqoEIveNLTHibg&s',
  ingredients: ['rice', 'vegetables', 'spices'],
  steps: ['Sauté vegetables', 'Add rice and spices', 'Cook together'],
  cookTime: '30 mins',
  rating: 4.5,
  sourceUrl: 'https://example.com/veg-pulao',
  tags: ['lunch', 'indian']
},
{
  title: 'Palak Paneer',
  description: 'Paneer cubes in creamy spinach gravy',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTl8enuFy1g1v5YJVTZ7ld4coiJMs2giWgq-g&s',
  ingredients: ['spinach', 'paneer', 'cream', 'spices'],
  steps: ['Blanch spinach', 'Blend', 'Cook gravy', 'Add paneer'],
  cookTime: '35 mins',
  rating: 4.6,
  sourceUrl: 'https://example.com/palak-paneer',
  tags: ['dinner', 'indian', 'vegetarian']
},
{
  title: 'Fish Curry',
  description: 'Tangy coastal-style fish curry',
  image: 'https://i.ytimg.com/vi/ZqkcrV326WY/hq720.jpg?sqp=-oaymwEhCK4FEIIDSFryq4qpAxMIARUAAAAAGAElAADIQj0AgKJD&rs=AOn4CLAip-TOl9jJKv0sUy71i5wku8GFqQ',
  ingredients: ['fish', 'coconut milk', 'spices'],
  steps: ['Make masala', 'Add fish', 'Simmer'],
  cookTime: '30 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/fish-curry',
  tags: ['dinner', 'indian', 'seafood']
},
{
  title: 'Malai Kofta',
  description: 'Rich gravy with fried paneer-potato koftas',
  image: 'https://www.whiskaffair.com/wp-content/uploads/2020/06/Malai-Kofta-2-3.jpg',
  ingredients: ['paneer', 'potato', 'cream', 'spices'],
  steps: ['Prepare koftas', 'Fry koftas', 'Cook creamy gravy'],
  cookTime: '55 mins',
  rating: 4.8,
  sourceUrl: 'https://example.com/malai-kofta',
  tags: ['dinner', 'indian', 'vegetarian']
},
{
  title: 'Chocolate Lava Cake',
  description: 'Warm gooey chocolate center cake',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQF25WrLZ_FrbIpDnhi2ti-KrdixyDVVAWX2g&s',
  ingredients: ['chocolate', 'butter', 'eggs', 'flour'],
  steps: ['Prepare batter', 'Bake briefly', 'Serve warm'],
  cookTime: '25 mins',
  rating: 4.9,
  sourceUrl: 'https://example.com/lava-cake',
  tags: ['dessert', 'western']
},
{
  title: 'Cheesecake',
  description: 'Classic creamy cheesecake',
  image: 'https://www.allrecipes.com/thmb/s4CBuLen23p3m-l01RDpulNSWjA=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/ALR-recipe-276074-5-ingredient-no-bake-cheesecake-VAT-hero-01-4x3-60056924030c4e0a910778c6f0b10923.jpg',
  ingredients: ['cream cheese', 'biscuits', 'butter', 'sugar'],
  steps: ['Make crust', 'Prepare filling', 'Bake and chill'],
  cookTime: '1 hr 15 mins',
  rating: 4.8,
  sourceUrl: 'https://example.com/cheesecake',
  tags: ['dessert', 'western']
},
{
  title: 'Apple Pie',
  description: 'Warm spiced apple-filled pie',
  image: 'https://www.southernliving.com/thmb/bbDY1d_ySIrCFcq8WNBkR-3x6pU=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/2589601_Mailb_Mailbox_Apple_Pie_003-da802ff7a8984b2fa9aa0535997ab246.jpg',
  ingredients: ['apples', 'pastry', 'cinnamon', 'sugar'],
  steps: ['Make crust', 'Prepare filling', 'Bake'],
  cookTime: '1 hr',
  rating: 4.7,
  sourceUrl: 'https://example.com/apple-pie',
  tags: ['dessert', 'western']
},
{
  title: 'Brownies',
  description: 'Fudgy chocolate brownies',
  image: 'https://icecreambakery.in/wp-content/uploads/2024/12/Brownie-Recipe-with-Cocoa-Powder.jpg',
  ingredients: ['chocolate', 'butter', 'flour', 'sugar'],
  steps: ['Melt chocolate', 'Mix ingredients', 'Bake'],
  cookTime: '30 mins',
  rating: 4.9,
  sourceUrl: 'https://example.com/brownies',
  tags: ['dessert', 'western']
},
{
  title: 'Tiramisu',
  description: 'Coffee-flavored Italian dessert',
  image: 'https://static01.nyt.com/images/2017/04/05/dining/05COOKING-TIRAMISU1/05COOKING-TIRAMISU1-videoSixteenByNineJumbo1600.jpg',
  ingredients: ['mascarpone', 'coffee', 'ladyfingers', 'cocoa'],
  steps: ['Dip ladyfingers', 'Layer cream', 'Chill'],
  cookTime: '20 mins',
  rating: 4.9,
  sourceUrl: 'https://example.com/tiramisu',
  tags: ['dessert', 'western']
},
{
  title: 'Panna Cotta',
  description: 'Silky Italian cream dessert',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTwM7p7T6_7uluKDjQk-LLviq4irPb_uvpTAA&s',
  ingredients: ['cream', 'gelatin', 'sugar', 'vanilla'],
  steps: ['Boil cream', 'Add gelatin', 'Chill'],
  cookTime: '15 mins + chill',
  rating: 4.7,
  sourceUrl: 'https://example.com/panna-cotta',
  tags: ['dessert', 'western']
},
{
  title: 'Cupcakes',
  description: 'Soft frosted cupcakes',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRUI4CNO8u1DGvVKaNpzz_fXbaU3xaVw0T7og&s',
  ingredients: ['flour', 'butter', 'eggs', 'frosting'],
  steps: ['Mix batter', 'Bake', 'Frost'],
  cookTime: '35 mins',
  rating: 4.6,
  sourceUrl: 'https://example.com/cupcakes',
  tags: ['dessert', 'western']
},
{
  title: 'Creme Brulee',
  description: 'Custard with caramelized sugar top',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSuB9_jkszgNqivldxTYmkBmB42zVJd13SNog&s',
  ingredients: ['cream', 'egg yolks', 'sugar', 'vanilla'],
  steps: ['Prepare custard', 'Bake in water bath', 'Torch sugar'],
  cookTime: '50 mins',
  rating: 4.8,
  sourceUrl: 'https://example.com/creme-brulee',
  tags: ['dessert', 'western']
},
{
  title: 'Strawberry Shortcake',
  description: 'Sweet biscuits layered with strawberries',
  image: 'https://www.allrecipes.com/thmb/Dhb0atrypaWX3v2io2DyAACE6sQ=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/8201-strawberry-shortcake-ddmfs-5777-hero-1x2-1-0bde2ca6dd554b77b3ef5362b2b43a05.jpg',
  ingredients: ['strawberries', 'cream', 'biscuits'],
  steps: ['Prepare biscuits', 'Assemble layers'],
  cookTime: '40 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/strawberry-shortcake',
  tags: ['dessert', 'western']
},
{
  title: 'Banoffee Pie',
  description: 'Banana-toffee pie with cream',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSiXWKpFsuO_ExJwj1wj_O0Ftq6zBKxd80_-g&s',
  ingredients: ['bananas', 'toffee', 'biscuits', 'cream'],
  steps: ['Make crust', 'Add toffee and banana', 'Top with cream'],
  cookTime: '25 mins',
  rating: 4.8,
  sourceUrl: 'https://example.com/banoffee-pie',
  tags: ['dessert', 'western']
},
{
  title: 'Blueberry Muffins',
  description: 'Soft muffins with fresh blueberries',
  image: 'https://cambreabakes.com/wp-content/uploads/2024/03/bakery-style-blueberry-muffins-featured-2.jpg',
  ingredients: ['flour', 'blueberries', 'eggs', 'sugar'],
  steps: ['Make batter', 'Fold blueberries', 'Bake'],
  cookTime: '30 mins',
  rating: 4.6,
  sourceUrl: 'https://example.com/muffins',
  tags: ['dessert', 'western']
},
{
  title: 'Chocolate Mousse',
  description: 'Light airy chocolate dessert',
  image: 'https://www.cookingclassy.com/wp-content/uploads/2020/02/chocolate-mousse-3.jpg',
  ingredients: ['chocolate', 'cream', 'eggs'],
  steps: ['Whip cream', 'Fold chocolate', 'Chill'],
  cookTime: '20 mins',
  rating: 4.9,
  sourceUrl: 'https://example.com/chocolate-mousse',
  tags: ['dessert', 'western']
},
{
  title: 'Lemon Tart',
  description: 'Tangy lemon custard in buttery crust',
  image: 'https://bakingamoment.com/wp-content/uploads/2023/03/IMG_1706-lemon-tart.jpg',
  ingredients: ['lemons', 'flour', 'butter', 'sugar'],
  steps: ['Prepare crust', 'Make lemon filling', 'Bake'],
  cookTime: '50 mins',
  rating: 4.7,
  sourceUrl: 'https://example.com/lemon-tart',
  tags: ['dessert', 'western']
},
{
  title: 'Cinnamon Rolls',
  description: 'Soft rolls with cinnamon sugar filling',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT9Qu0vAF4GgA-nFxLQca7gHmrnGNklAhewBA&s',
  ingredients: ['flour', 'yeast', 'cinnamon', 'butter'],
  steps: ['Prepare dough', 'Roll with filling', 'Bake'],
  cookTime: '1 hr',
  rating: 4.8,
  sourceUrl: 'https://example.com/cinnamon-rolls',
  tags: ['dessert', 'western']
},
{
  title: 'Éclairs',
  description: 'Choux pastry filled with cream',
  image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTKDaoPoV7Xjp_JQ0lQNYCei19TmOFhwEPlQQ&s',
  ingredients: ['flour', 'butter', 'eggs', 'cream'],
  steps: ['Prepare choux pastry', 'Bake', 'Fill with cream'],
  cookTime: '1 hr',
  rating: 4.9,
  sourceUrl: 'https://example.com/eclairs',
  tags: ['dessert', 'western']
}
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Recipe.deleteMany({});
  await Recipe.insertMany(data);
  console.log('Seeded');
  process.exit(0);
}

seed().catch(e => console.error(e));