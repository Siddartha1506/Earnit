import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || (!SERVICE_KEY && !ANON_KEY)) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY) in .env.local"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY || ANON_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_PASSWORD = "EarnItDemo123!";

interface DemoUserSeed {
  key: string;
  email: string;
  full_name: string;
  phone: string;
  area: string;
  lat: number;
  lng: number;
  is_verified: boolean;
}

const DEMO_USERS: DemoUserSeed[] = [
  {
    key: "ramesh",
    email: "ramesh@earnit.demo",
    full_name: "Ramesh Goud",
    phone: "+91 98480 11223",
    area: "Koratla Main Road",
    lat: 18.8182,
    lng: 78.7185,
    is_verified: true,
  },
  {
    key: "suresh",
    email: "suresh@earnit.demo",
    full_name: "Suresh Reddy",
    phone: "+91 98481 22334",
    area: "Gandhi Nagar, Koratla",
    lat: 18.8154,
    lng: 78.7142,
    is_verified: true,
  },
  {
    key: "priya",
    email: "priya@earnit.demo",
    full_name: "Priya Sharma",
    phone: "+91 98482 33445",
    area: "Vidya Nagar, Koratla",
    lat: 18.8211,
    lng: 78.7118,
    is_verified: true,
  },
  {
    key: "karthik",
    email: "karthik@earnit.demo",
    full_name: "Karthik Rao",
    phone: "+91 98483 44556",
    area: "Subhash Nagar, Koratla",
    lat: 18.8138,
    lng: 78.7214,
    is_verified: true,
  },
  {
    key: "lakshmi",
    email: "lakshmi@earnit.demo",
    full_name: "Lakshmi Devi",
    phone: "+91 98484 55667",
    area: "Bus Stand Colony, Koratla",
    lat: 18.8195,
    lng: 78.7235,
    is_verified: true,
  },
  {
    key: "imran",
    email: "imran@earnit.demo",
    full_name: "Imran Khan",
    phone: "+91 98485 66778",
    area: "Ambedkar Chowk, Koratla",
    lat: 18.8105,
    lng: 78.7098,
    is_verified: false,
  },
  {
    key: "divya",
    email: "divya@earnit.demo",
    full_name: "Divya Patel",
    phone: "+91 98486 77889",
    area: "Chintakunta, Koratla",
    lat: 18.8265,
    lng: 78.7292,
    is_verified: true,
  },
  {
    key: "venkat",
    email: "venkat@earnit.demo",
    full_name: "Venkat Naidu",
    phone: "+91 98487 88990",
    area: "Jagtial Road, Koratla",
    lat: 18.831,
    lng: 78.7365,
    is_verified: false,
  },
];

interface ListingSeed {
  ownerKey: string;
  categoryName: string;
  title: string;
  description: string;
  type: "item" | "skill";
  price_per_day: number;
  price_with_owner: number | null;
  deposit: number;
  photo_url: string;
  latOffset: number;
  lngOffset: number;
}

const LISTING_SEEDS: ListingSeed[] = [
  // 1-12 core items
  {
    ownerKey: "ramesh",
    categoryName: "Vehicles",
    title: "Maruti Swift Hatchback Car",
    description:
      "Well-maintained petrol hatchback with chilled AC, clean interiors, and full insurance. Book self-drive or with Ramesh as your local driver.",
    type: "item",
    price_per_day: 1500,
    price_with_owner: 2500,
    deposit: 2000,
    photo_url:
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0012,
    lngOffset: 0.0015,
  },
  {
    ownerKey: "karthik",
    categoryName: "Speakers & Sound",
    title: "JBL PartyBox 310 Bluetooth Speaker",
    description:
      "240W booming bass speaker with LED party ring, wireless mic included, 18-hour battery. Ideal for birthdays, sangeet, and house gatherings.",
    type: "item",
    price_per_day: 700,
    price_with_owner: 1500,
    deposit: 1000,
    photo_url:
      "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0021,
    lngOffset: 0.0034,
  },
  {
    ownerKey: "priya",
    categoryName: "Cameras",
    title: "Canon EOS DSLR Camera with Tripod",
    description:
      "24MP DSLR with 18-55mm + 50mm portrait lens, sturdy tripod, spare battery, and 64GB SD card. Add Priya for full event photography.",
    type: "item",
    price_per_day: 900,
    price_with_owner: 2400,
    deposit: 2000,
    photo_url:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0042,
    lngOffset: -0.0038,
  },
  {
    ownerKey: "imran",
    categoryName: "Tools",
    title: "16ft Aluminium Extension Ladder",
    description:
      "Heavy-duty anti-slip extension ladder for painting, roof repairs, and festival lighting setup.",
    type: "item",
    price_per_day: 250,
    price_with_owner: null,
    deposit: 400,
    photo_url:
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0052,
    lngOffset: -0.0061,
  },
  {
    ownerKey: "imran",
    categoryName: "Tools",
    title: "Bosch Power Drill & Bit Set",
    description:
      "Cordless hammer drill with 40 masonry, wood, and steel bits plus carrying case.",
    type: "item",
    price_per_day: 350,
    price_with_owner: 750,
    deposit: 600,
    photo_url:
      "https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0045,
    lngOffset: -0.0052,
  },
  {
    ownerKey: "divya",
    categoryName: "Party & Decoration",
    title: "10x10 Outdoor Canopy Tent",
    description:
      "Waterproof white canopy tent for family functions, puja, or roadside stalls. Choose setup option for full installation.",
    type: "item",
    price_per_day: 800,
    price_with_owner: 1400,
    deposit: 1000,
    photo_url:
      "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0091,
    lngOffset: 0.0112,
  },
  {
    ownerKey: "venkat",
    categoryName: "Vehicles",
    title: "Honda Activa 6G Scooter",
    description:
      "Smooth city scooter with helmet included. Great for daily errands around Koratla and Jagtial.",
    type: "item",
    price_per_day: 400,
    price_with_owner: null,
    deposit: 700,
    photo_url:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.014,
    lngOffset: 0.0185,
  },
  {
    ownerKey: "karthik",
    categoryName: "Party & Decoration",
    title: "Full HD Projector & 100-inch Screen",
    description:
      "Bright 3800-lumen projector for cricket match screenings, family movie nights, and haldi slideshows. HDMI & tripod included.",
    type: "item",
    price_per_day: 950,
    price_with_owner: 1550,
    deposit: 1500,
    photo_url:
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0028,
    lngOffset: 0.0046,
  },
  {
    ownerKey: "divya",
    categoryName: "Party & Decoration",
    title: "Balloon Arch & Backdrop Decoration Set",
    description:
      "Gold ring stand, fairy lights, electric balloon pump, and floral drapes. Book with Divya for complete home decoration.",
    type: "item",
    price_per_day: 600,
    price_with_owner: 1800,
    deposit: 700,
    photo_url:
      "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0096,
    lngOffset: 0.0124,
  },
  {
    ownerKey: "lakshmi",
    categoryName: "Tools",
    title: "Heavy-Duty Commercial Mixer Grinder",
    description:
      "1400W stainless steel catering mixer with 3 large jars for masala, batter, and chutney prep.",
    type: "item",
    price_per_day: 300,
    price_with_owner: null,
    deposit: 500,
    photo_url:
      "https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0029,
    lngOffset: 0.0064,
  },
  {
    ownerKey: "venkat",
    categoryName: "Tools",
    title: "2.5kVA Portable Silent Generator",
    description:
      "Reliable backup power for outdoor functions, lighting, and sound systems. Fuel charged as used.",
    type: "item",
    price_per_day: 1200,
    price_with_owner: 1800,
    deposit: 1500,
    photo_url:
      "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0148,
    lngOffset: 0.0192,
  },
  {
    ownerKey: "lakshmi",
    categoryName: "Party & Decoration",
    title: "Set of 25 Steel Folding Chairs",
    description:
      "Clean, cushioned folding chairs ideal for home functions, poojas, and community meetings.",
    type: "item",
    price_per_day: 500,
    price_with_owner: null,
    deposit: 600,
    photo_url:
      "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0031,
    lngOffset: 0.0069,
  },

  // 13-21 core skills
  {
    ownerKey: "priya",
    categoryName: "Photography",
    title: "Event & Portrait Photographer",
    description:
      "Candid & traditional coverage for birthdays, engagements, and family portraits. 100+ edited photos delivered within 48 hours.",
    type: "skill",
    price_per_day: 2200,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0046,
    lngOffset: -0.0041,
  },
  {
    ownerKey: "ramesh",
    categoryName: "Driving",
    title: "Experienced Highway & Local Driver",
    description:
      "10+ years safe driving across Telangana (Hyderabad, Karimnagar, Warangal). Polite, punctual, and knows every route.",
    type: "skill",
    price_per_day: 900,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0018,
    lngOffset: 0.0021,
  },
  {
    ownerKey: "divya",
    categoryName: "Decoration",
    title: "Birthday & Haldi Event Decorator",
    description:
      "Custom balloon garlands, floral backdrop, and LED warm lighting setup for home and terrace celebrations.",
    type: "skill",
    price_per_day: 1600,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0101,
    lngOffset: 0.0128,
  },
  {
    ownerKey: "lakshmi",
    categoryName: "Cooking",
    title: "Home Cook — Hyderabadi Biryani for 30",
    description:
      "Authentic Telangana & Hyderabadi dum biryani, mirchi ka salan, and double ka meetha cooked fresh in your kitchen or delivered hot.",
    type: "skill",
    price_per_day: 1800,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0033,
    lngOffset: 0.0072,
  },
  {
    ownerKey: "imran",
    categoryName: "Repairs",
    title: "Licensed Home Electrician",
    description:
      "Inverter wiring, fan & geyser installation, MCB trips, and festival decorative lighting troubleshooting.",
    type: "skill",
    price_per_day: 650,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0058,
    lngOffset: -0.0067,
  },
  {
    ownerKey: "venkat",
    categoryName: "Repairs",
    title: "Doorstep Mobile & Laptop Repair",
    description:
      "Screen replacement, battery swap, charging port fix, and software tune-ups right at your home in Koratla.",
    type: "skill",
    price_per_day: 550,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0135,
    lngOffset: 0.0178,
  },
  {
    ownerKey: "divya",
    categoryName: "Tutoring",
    title: "Class 6–10 Maths & Science Home Tutor",
    description:
      "Patient concept-first tutoring for SSC & CBSE students. Includes weekly practice worksheets.",
    type: "skill",
    price_per_day: 450,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0088,
    lngOffset: 0.0119,
  },
  {
    ownerKey: "karthik",
    categoryName: "Photography",
    title: "Party DJ & Sound Mixing",
    description:
      "Telugu, Bollywood & folk beats with wireless mic hosting for weddings, birthdays, and college fests.",
    type: "skill",
    price_per_day: 2000,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1571266028243-d220c6a8d08e?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0025,
    lngOffset: 0.0041,
  },
  {
    ownerKey: "priya",
    categoryName: "Decoration",
    title: "Bridal & Festive Mehendi Artist",
    description:
      "Natural organic henna cones with intricate bridal, Arabic, and Rajasthani patterns for weddings and festivals.",
    type: "skill",
    price_per_day: 1200,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0048,
    lngOffset: -0.0045,
  },

  // 22-30 additional rich Koratla listings
  {
    ownerKey: "suresh",
    categoryName: "Cameras",
    title: "DJI Gimbal Smartphone Stabilizer",
    description:
      "3-axis gimbal for silky-smooth reels, wedding teasers, and YouTube vlogs.",
    type: "item",
    price_per_day: 350,
    price_with_owner: null,
    deposit: 500,
    photo_url:
      "https://images.unsplash.com/photo-1589872307379-0ffdf9829123?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0014,
    lngOffset: -0.0022,
  },
  {
    ownerKey: "ramesh",
    categoryName: "Vehicles",
    title: "7-Seater Ertiga Family MPV",
    description:
      "Spacious 7-seater with roof carrier for temple trips, weddings, and airport drops.",
    type: "item",
    price_per_day: 2200,
    price_with_owner: 3200,
    deposit: 3000,
    photo_url:
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0016,
    lngOffset: 0.0019,
  },
  {
    ownerKey: "karthik",
    categoryName: "Speakers & Sound",
    title: "Dual Wireless Karaoke Mic & Mixer",
    description:
      "Crisp UHF dual cordless mics with echo mixer — plugs straight into any speaker.",
    type: "item",
    price_per_day: 400,
    price_with_owner: null,
    deposit: 600,
    photo_url:
      "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0029,
    lngOffset: 0.0049,
  },
  {
    ownerKey: "suresh",
    categoryName: "Tools",
    title: "Karcher High-Pressure Car Washer",
    description:
      "1800W pressure washer with foam cannon for washing cars, bikes, and compound walls.",
    type: "item",
    price_per_day: 450,
    price_with_owner: 850,
    deposit: 700,
    photo_url:
      "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.0018,
    lngOffset: -0.0027,
  },
  {
    ownerKey: "lakshmi",
    categoryName: "Cooking",
    title: "Traditional Telangana Snacks & Sweets Chef",
    description:
      "Fresh sakinalu, ariselu, garelu, and festival platters prepared for weddings and housewarmings.",
    type: "skill",
    price_per_day: 1400,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0035,
    lngOffset: 0.0071,
  },
  {
    ownerKey: "imran",
    categoryName: "Repairs",
    title: "Plumbing & Water Motor Specialist",
    description:
      "Tap leaks, borewell starter repairs, overhead tank cleaning, and bathroom fittings.",
    type: "skill",
    price_per_day: 600,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=900&q=80",
    latOffset: -0.006,
    lngOffset: -0.0064,
  },
  {
    ownerKey: "priya",
    categoryName: "Cameras",
    title: "Ring Light & Studio Softbox Kit",
    description:
      "18-inch bi-color LED ring light with 7ft stand and phone mount for product shoots and makeup.",
    type: "item",
    price_per_day: 300,
    price_with_owner: null,
    deposit: 400,
    photo_url:
      "https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0044,
    lngOffset: -0.0043,
  },
  {
    ownerKey: "venkat",
    categoryName: "Tutoring",
    title: "Spoken English & Computer Basics Coach",
    description:
      "Friendly 1-on-1 coaching in MS Office, job interview prep, and confident spoken English.",
    type: "skill",
    price_per_day: 500,
    price_with_owner: null,
    deposit: 0,
    photo_url:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0138,
    lngOffset: 0.0189,
  },
  {
    ownerKey: "ramesh",
    categoryName: "Party & Decoration",
    title: "LED String & Warm Chandelier Lighting Pack",
    description:
      "100 meters of warm-white waterproof fairy lights + power extensions for home exteriors.",
    type: "item",
    price_per_day: 350,
    price_with_owner: 750,
    deposit: 400,
    photo_url:
      "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80",
    latOffset: 0.0014,
    lngOffset: 0.0018,
  },
];

async function ensureDemoUser(userSeed: DemoUserSeed): Promise<string> {
  if (SERVICE_KEY) {
    const { data: listData } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    const existing = listData?.users?.find((u) => u.email === userSeed.email);
    if (existing) {
      await supabase.from("profiles").upsert(
        {
          id: existing.id,
          full_name: userSeed.full_name,
          phone: userSeed.phone,
          area: userSeed.area,
          lat: userSeed.lat,
          lng: userSeed.lng,
          is_verified: userSeed.is_verified,
        },
        { onConflict: "id" }
      );
      return existing.id;
    }

    const { data: created, error } = await supabase.auth.admin.createUser({
      email: userSeed.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: userSeed.full_name },
    });

    if (error || !created.user) {
      throw new Error(`Failed creating ${userSeed.email}: ${error?.message}`);
    }

    await supabase.from("profiles").upsert(
      {
        id: created.user.id,
        full_name: userSeed.full_name,
        phone: userSeed.phone,
        area: userSeed.area,
        lat: userSeed.lat,
        lng: userSeed.lng,
        is_verified: userSeed.is_verified,
      },
      { onConflict: "id" }
    );

    return created.user.id;
  }

  // Fallback with anon key: signIn or signUp
  const { data: signInData } = await supabase.auth.signInWithPassword({
    email: userSeed.email,
    password: DEMO_PASSWORD,
  });

  if (signInData.user) {
    await supabase.from("profiles").upsert(
      {
        id: signInData.user.id,
        full_name: userSeed.full_name,
        phone: userSeed.phone,
        area: userSeed.area,
        lat: userSeed.lat,
        lng: userSeed.lng,
        is_verified: userSeed.is_verified,
      },
      { onConflict: "id" }
    );
    return signInData.user.id;
  }

  const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
    email: userSeed.email,
    password: DEMO_PASSWORD,
    options: { data: { full_name: userSeed.full_name } },
  });

  if (signUpErr || !signUpData.user) {
    throw new Error(
      `Failed signing up ${userSeed.email}. Tip: add SUPABASE_SERVICE_ROLE_KEY to .env.local if email confirmation is enabled. Error: ${signUpErr?.message}`
    );
  }

  await supabase.from("profiles").upsert(
    {
      id: signUpData.user.id,
      full_name: userSeed.full_name,
      phone: userSeed.phone,
      area: userSeed.area,
      lat: userSeed.lat,
      lng: userSeed.lng,
      is_verified: userSeed.is_verified,
    },
    { onConflict: "id" }
  );

  return signUpData.user.id;
}

async function run() {
  console.log("Seeding EarnIt Koratla demo data...");

  // 1. Fetch existing categories
  const { data: categories, error: catErr } = await supabase
    .from("categories")
    .select("*");
  if (catErr || !categories || categories.length === 0) {
    throw new Error(
      `Could not load categories table: ${catErr?.message || "empty"}`
    );
  }

  const categoryByName = new Map<string, number>(
    categories.map((c) => [c.name, c.id])
  );

  // 2. Ensure 8 demo users
  const userIdByKey = new Map<string, string>();
  for (const u of DEMO_USERS) {
    const id = await ensureDemoUser(u);
    userIdByKey.set(u.key, id);
    console.log(`  User ready: ${u.full_name} (${u.email})`);
  }

  // 3. Upsert / insert 30 listings (idempotent by title + owner_id)
  const { data: existingListings } = await supabase
    .from("listings")
    .select("id, title, owner_id");
  const existingMap = new Map<string, string>(
    (existingListings || []).map((l) => [`${l.owner_id}::${l.title}`, l.id])
  );

  const listingIdsByTitle = new Map<string, { id: string; ownerId: string; price: number; priceWithOwner: number | null; deposit: number }>();

  for (const seed of LISTING_SEEDS) {
    const ownerId = userIdByKey.get(seed.ownerKey)!;
    const ownerProfile = DEMO_USERS.find((u) => u.key === seed.ownerKey)!;
    const categoryId = categoryByName.get(seed.categoryName) ?? null;
    const key = `${ownerId}::${seed.title}`;

    const existingId = existingMap.get(key);
    if (existingId) {
      listingIdsByTitle.set(seed.title, {
        id: existingId,
        ownerId,
        price: seed.price_per_day,
        priceWithOwner: seed.price_with_owner,
        deposit: seed.deposit,
      });
      continue;
    }

    const { data: inserted, error: insErr } = await supabase
      .from("listings")
      .insert({
        owner_id: ownerId,
        category_id: categoryId,
        title: seed.title,
        description: seed.description,
        type: seed.type,
        price_per_day: seed.price_per_day,
        price_with_owner: seed.price_with_owner,
        deposit: seed.deposit,
        photo_url: seed.photo_url,
        area: ownerProfile.area,
        lat: Number((18.8167 + seed.latOffset).toFixed(5)),
        lng: Number((78.7167 + seed.lngOffset).toFixed(5)),
        is_active: true,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      throw new Error(`Failed inserting listing "${seed.title}": ${insErr?.message}`);
    }

    listingIdsByTitle.set(seed.title, {
      id: inserted.id,
      ownerId,
      price: seed.price_per_day,
      priceWithOwner: seed.price_with_owner,
      deposit: seed.deposit,
    });
  }

  console.log(`  ${listingIdsByTitle.size} listings ready around Koratla.`);

  // 4. Create 3 sample bookings in different states + 15 sample reviews (if not already seeded)
  const sureshId = userIdByKey.get("suresh")!;
  const { count: existingBookingCount } = await supabase
    .from("bookings")
    .select("*", { count: "exact", head: true })
    .eq("customer_id", sureshId);

  if ((existingBookingCount ?? 0) === 0) {
    const car = listingIdsByTitle.get("Maruti Swift Hatchback Car")!;
    const speaker = listingIdsByTitle.get("JBL PartyBox 310 Bluetooth Speaker")!;
    const camera = listingIdsByTitle.get("Canon EOS DSLR Camera with Tripod")!;
    const cook = listingIdsByTitle.get("Home Cook — Hyderabadi Biryani for 30")!;
    const drill = listingIdsByTitle.get("Bosch Power Drill & Bit Set")!;
    const tent = listingIdsByTitle.get("10x10 Outdoor Canopy Tent")!;

    // Booking 1: Completed (with handover + return condition photos)
    const { data: b1 } = await supabase
      .from("bookings")
      .insert({
        customer_id: sureshId,
        start_date: "2026-12-01",
        end_date: "2026-12-01",
        total_amount: 4625,
        deposit_total: 2000,
        status: "completed",
      })
      .select("id")
      .single();

    const { data: b1Items } = await supabase
      .from("booking_items")
      .insert([
        {
          booking_id: b1!.id,
          listing_id: car.id,
          owner_id: car.ownerId,
          option: "item_with_owner",
          price: 2500,
          deposit: 2000,
          status: "returned",
        },
      ])
      .select("*");

    if (b1Items?.[0]) {
      await supabase.from("condition_photos").insert([
        {
          booking_item_id: b1Items[0].id,
          stage: "handover",
          photo_url:
            "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80",
          uploaded_by: car.ownerId,
        },
        {
          booking_item_id: b1Items[0].id,
          stage: "return",
          photo_url:
            "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80",
          uploaded_by: car.ownerId,
        },
      ]);
    }

    // Booking 2: In Use (handover photo taken)
    const { data: b2 } = await supabase
      .from("bookings")
      .insert({
        customer_id: sureshId,
        start_date: "2026-12-10",
        end_date: "2026-12-11",
        total_amount: 5525,
        deposit_total: 3000,
        status: "in_use",
      })
      .select("id")
      .single();

    const { data: b2Items } = await supabase
      .from("booking_items")
      .insert([
        {
          booking_id: b2!.id,
          listing_id: camera.id,
          owner_id: camera.ownerId,
          option: "item_only",
          price: 1800,
          deposit: 2000,
          status: "handed_over",
        },
        {
          booking_id: b2!.id,
          listing_id: speaker.id,
          owner_id: speaker.ownerId,
          option: "item_only",
          price: 700,
          deposit: 1000,
          status: "accepted",
        },
      ])
      .select("*");

    if (b2Items?.[0]) {
      await supabase.from("condition_photos").insert({
        booking_item_id: b2Items[0].id,
        stage: "handover",
        photo_url:
          "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
        uploaded_by: camera.ownerId,
      });
    }

    // Booking 3: Pending
    const { data: b3 } = await supabase
      .from("bookings")
      .insert({
        customer_id: sureshId,
        start_date: "2026-12-14",
        end_date: "2026-12-14",
        total_amount: 2730,
        deposit_total: 0,
        status: "pending",
      })
      .select("id")
      .single();

    await supabase.from("booking_items").insert([
      {
        booking_id: b3!.id,
        listing_id: cook.id,
        owner_id: cook.ownerId,
        option: "item_only",
        price: 1800,
        deposit: 0,
        status: "pending",
      },
      {
        booking_id: b3!.id,
        listing_id: tent.id,
        owner_id: tent.ownerId,
        option: "item_only",
        price: 800,
        deposit: 1000,
        status: "pending",
      },
    ]);

    // Additional completed booking items for 15 diverse sample reviews
    const { data: bReviews } = await supabase
      .from("bookings")
      .insert({
        customer_id: userIdByKey.get("priya")!,
        start_date: "2026-11-20",
        end_date: "2026-11-21",
        total_amount: 2500,
        deposit_total: 600,
        status: "completed",
      })
      .select("id")
      .single();

    const { data: extraItems } = await supabase
      .from("booking_items")
      .insert([
        {
          booking_id: bReviews!.id,
          listing_id: drill.id,
          owner_id: drill.ownerId,
          option: "item_only",
          price: 350,
          deposit: 600,
          status: "returned",
        },
        {
          booking_id: bReviews!.id,
          listing_id: speaker.id,
          owner_id: speaker.ownerId,
          option: "item_with_owner",
          price: 1500,
          deposit: 1000,
          status: "returned",
        },
      ])
      .select("*");

    const sampleItemIds = [
      b1Items?.[0]?.id,
      b2Items?.[0]?.id,
      b2Items?.[1]?.id,
      extraItems?.[0]?.id,
      extraItems?.[1]?.id,
    ].filter(Boolean) as string[];

    const reviewSeeds = [
      {
        booking_item_id: sampleItemIds[0],
        reviewer_id: sureshId,
        reviewee_id: car.ownerId,
        rating: 5,
        comment:
          "Ramesh arrived 10 minutes early and drove smoothly to Karimnagar. Deposit refunded immediately!",
      },
      {
        booking_item_id: sampleItemIds[0],
        reviewer_id: userIdByKey.get("karthik")!,
        reviewee_id: car.ownerId,
        rating: 5,
        comment: "Very clean Swift car, AC works great.",
      },
      {
        booking_item_id: sampleItemIds[1],
        reviewer_id: sureshId,
        reviewee_id: camera.ownerId,
        rating: 5,
        comment: "Priya's DSLR and portrait lens took amazing family photos.",
      },
      {
        booking_item_id: sampleItemIds[1],
        reviewer_id: userIdByKey.get("ramesh")!,
        reviewee_id: camera.ownerId,
        rating: 5,
        comment: "Super responsive and helpful with camera settings.",
      },
      {
        booking_item_id: sampleItemIds[2],
        reviewer_id: sureshId,
        reviewee_id: speaker.ownerId,
        rating: 5,
        comment: "JBL PartyBox rocked our terrace party! Zero distortion.",
      },
      {
        booking_item_id: sampleItemIds[2],
        reviewer_id: userIdByKey.get("divya")!,
        reviewee_id: speaker.ownerId,
        rating: 4,
        comment: "Great sound quality and Karthik helped set up Bluetooth.",
      },
      {
        booking_item_id: sampleItemIds[3],
        reviewer_id: userIdByKey.get("priya")!,
        reviewee_id: drill.ownerId,
        rating: 5,
        comment: "Bosch drill worked smoothly for wall mounting.",
      },
      {
        booking_item_id: sampleItemIds[3],
        reviewer_id: userIdByKey.get("venkat")!,
        reviewee_id: drill.ownerId,
        rating: 4,
        comment: "All drill bits included and sharp.",
      },
      {
        booking_item_id: sampleItemIds[4],
        reviewer_id: userIdByKey.get("priya")!,
        reviewee_id: speaker.ownerId,
        rating: 5,
        comment: "Booked Speaker + DJ Karthik for sangeet, everyone danced!",
      },
      {
        booking_item_id: sampleItemIds[0],
        reviewer_id: userIdByKey.get("lakshmi")!,
        reviewee_id: userIdByKey.get("lakshmi")!,
        rating: 5,
        comment: "Clean folding chairs and commercial mixer.",
      },
      {
        booking_item_id: sampleItemIds[0],
        reviewer_id: userIdByKey.get("imran")!,
        reviewee_id: userIdByKey.get("divya")!,
        rating: 5,
        comment: "Divya's balloon arch looked better than the photos!",
      },
      {
        booking_item_id: sampleItemIds[1],
        reviewer_id: userIdByKey.get("lakshmi")!,
        reviewee_id: userIdByKey.get("divya")!,
        rating: 5,
        comment: "Punctual setup and patient maths tutoring too.",
      },
      {
        booking_item_id: sampleItemIds[2],
        reviewer_id: userIdByKey.get("ramesh")!,
        reviewee_id: userIdByKey.get("lakshmi")!,
        rating: 5,
        comment: "Biryani for 30 guests was hot, aromatic, and loved by all!",
      },
      {
        booking_item_id: sampleItemIds[3],
        reviewer_id: userIdByKey.get("karthik")!,
        reviewee_id: userIdByKey.get("venkat")!,
        rating: 4,
        comment: "Activa pickup was quick near Jagtial Road.",
      },
      {
        booking_item_id: sampleItemIds[4],
        reviewer_id: userIdByKey.get("divya")!,
        reviewee_id: userIdByKey.get("suresh")!,
        rating: 5,
        comment: "Suresh returned the gimbal in spotless condition.",
      },
    ];

    await supabase.from("reviews").insert(reviewSeeds);
    console.log("  3 sample bookings & 15 sample reviews created.");
  } else {
    console.log("  Sample bookings & reviews already present, skipping.");
  }

  console.log("EarnIt seed completed successfully!");
}

run().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
