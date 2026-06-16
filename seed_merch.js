/**
 * seed_merch.js — Run once: node seed_merch.js
 * Populates the merchandise table with all existing products
 */
require('dotenv').config();
const db = require('./database');

const products = [
  // Caps
  { name: 'Trucker Cap – Tan',           category: 'Caps',     price: 1500, image: 'cap2.jpeg'        },
  { name: 'Trucker Cap – Pink',           category: 'Caps',     price: 1500, image: 'cap1.jpeg'        },
  { name: 'Trucker Cap – Black',          category: 'Caps',     price: 1500, image: 'caps.jpeg'        },
  { name: 'Cap Collection Pack',          category: 'Caps',     price: 4000, image: 'caps2.jpeg'       },
  { name: 'Charcoal Twill Cap',           category: 'Caps',     price: 1800, image: 'cap3.jpeg'        },
  // Hats
  { name: 'Cowboy Hat – Tan',             category: 'Hats',     price: 2500, image: 'cowboy1.jpeg'     },
  { name: 'Cowboy Hat – Black',           category: 'Hats',     price: 2500, image: 'cowboy2.jpeg'     },
  { name: 'Cowboy Hat – Brown',           category: 'Hats',     price: 2500, image: 'cowboys.jpeg'     },
  // Tees
  { name: 'Tee – De Minimis',             category: 'Tees',     price: 1200, image: 'tees.jpeg'        },
  { name: 'Tee – Supreme Law',            category: 'Tees',     price: 1200, image: 'tee1.jpeg'        },
  // Hoodies
  { name: 'Hoodie – Lex Society Black',   category: 'Hoodies',  price: 2500, image: 'Hoodie1.jpeg'     },
  { name: 'Hoodie – Close the Cases',     category: 'Hoodies',  price: 2800, image: 'Hoodie2.jpeg'     },
  { name: 'Zip Hoodie – Lex Society',     category: 'Hoodies',  price: 3000, image: 'Zip_hoodie.jpeg'  },
  // Shoes
  { name: 'Sneaker – Pink AF1',           category: 'Shoes',    price: 3500, image: 'shoe1.jpeg'       },
  { name: 'Sneaker – Designer Print',     category: 'Shoes',    price: 3500, image: 'shoe2.jpeg'       },
  { name: 'Sneaker – Hanging Pair',       category: 'Shoes',    price: 3500, image: 'shoe3.jpeg'       },
  { name: 'Sneaker – Mint Green',         category: 'Shoes',    price: 3500, image: 'shoe5.jpeg'       },
  { name: 'Sneaker – Beige GG',           category: 'Shoes',    price: 3800, image: 'shoe6.jpeg'       },
  // Flasks & Drinkware
  { name: 'Flask – Vacuum Insulated',     category: 'Flasks',   price: 1500, image: 'Flask_1.jpeg'     },
  { name: 'Travel Mug – Black & Gold',    category: 'Flasks',   price: 1400, image: 'Flask_2.jpeg'     },
  { name: 'Water Bottle – Stainless',     category: 'Flasks',   price: 1200, image: 'Bottle_1.jpeg'    },
  { name: 'Mug – Lex Society Classic',    category: 'Flasks',   price:  900, image: 'mug_1.jpeg'       },
  // Notebooks
  { name: 'Notebook – Spiral Hardcover',  category: 'Notebooks',price: 1000, image: 'Notebook1.jpeg'   },
  { name: 'Notebook – Leatherbound A5',   category: 'Notebooks',price: 1200, image: 'Notebook2.jpeg'   },
];

async function seed() {
  console.log('\n🌱  Seeding merchandise table...\n');
  await new Promise(r => setTimeout(r, 600)); // wait for DB init

  for (const p of products) {
    const exists = await new Promise(r =>
      db.get(`SELECT id FROM merchandise WHERE name = ?`, [p.name], (e, row) => r(row))
    );
    if (exists) {
      console.log(`  ⏭  Exists: ${p.name}`);
      continue;
    }
    await new Promise((res, rej) =>
      db.run(
        `INSERT INTO merchandise (name, category, price, image, in_stock) VALUES (?,?,?,?,1)`,
        [p.name, p.category, p.price, p.image],
        err => err ? rej(err) : res()
      )
    );
    console.log(`  ✅  Added: ${p.name} — KES ${p.price}`);
  }

  console.log('\n✨  Merch seeding complete!\n');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });