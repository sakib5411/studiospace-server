import bcrypt from "bcryptjs";
import { connectDB, collections } from "../config/db.js";

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`;

const demoUser = {
  name: "Studio Tester",
  email: "tester@studiospace.app",
  photoURL: "https://i.pravatar.cc/150?img=12",
  password: "Test123",
};

const studios = [
  {
    title: "The Aperture Cyc Wall",
    category: "Photo Studio",
    hourlyRate: 85,
    securityDeposit: 200,
    maxCapacity: 8,
    location: "Brooklyn, New York",
    imageUrl: IMG("photo-1542038784456-1ea8e935640e"),
    gallery: [IMG("photo-1542038784456-1ea8e935640e"), IMG("photo-1516035069371-29a1b244cc32")],
    amenities: ["Cyc Wall", "Softbox Lights", "Wardrobe Rack", "WiFi", "Makeup Station"],
    overview:
      "A bright 2,400 sq ft photo studio with an 18ft seamless cyc wall, professional strobe kit and a dedicated makeup corner. Perfect for fashion editorials, product shoots and portrait sessions.",
    rating: 4.9,
  },
  {
    title: "Northlight Sound Stage",
    category: "Film Stage",
    hourlyRate: 180,
    securityDeposit: 500,
    maxCapacity: 25,
    location: "Downtown, Los Angeles",
    imageUrl: IMG("photo-1574717024653-61fd2cf4d44d"),
    gallery: [IMG("photo-1574717024653-61fd2cf4d44d"), IMG("photo-1492691527719-9d1e07e534b4")],
    amenities: ["Blackout curtains", "Grid lighting", "Green screen", "Load-in dock", "Kitchenette"],
    overview:
      "A fully blacked-out cinema stage with a lighting grid, green screen and direct load-in access. Built for indie films, commercials and music videos with room for a full crew.",
    rating: 4.8,
  },
  {
    title: "The Voice Booth Podcast Lounge",
    category: "Podcast Lounge",
    hourlyRate: 60,
    securityDeposit: 100,
    maxCapacity: 4,
    location: "Austin, Texas",
    imageUrl: IMG("photo-1590602847861-f357a9332bbc"),
    gallery: [IMG("photo-1590602847861-f357a9332bbc"), IMG("photo-1478737270239-2f02b77fc618")],
    amenities: ["4 dynamic mics", "Acoustic treatment", "Mixing desk", "Live streaming", "Coffee bar"],
    overview:
      "A cosy, treated podcast lounge with four broadcast-grade microphones, a mixing desk and live-stream capability. Ideal for interviews, panel shows and remote guests.",
    rating: 4.9,
  },
  {
    title: "Analog Room Music Suite",
    category: "Music Suite",
    hourlyRate: 95,
    securityDeposit: 250,
    maxCapacity: 6,
    location: "Nashville, Tennessee",
    imageUrl: IMG("photo-1598488035139-bdbb2231ce04"),
    gallery: [IMG("photo-1598488035139-bdbb2231ce04"), IMG("photo-1511379938547-c1f69419868d")],
    amenities: ["Analog console", "Vocal booth", "studio monitors", "MIDI keyboard", "Fast WiFi"],
    overview:
      "A warm, acoustically treated recording suite with an analog console, vocal booth and a curated outboard chain. Great for vocal tracking, mixing and songwriting sessions.",
    rating: 4.7,
  },
  {
    title: "Clay & Canvas Workshop",
    category: "Art Workshop",
    hourlyRate: 40,
    securityDeposit: 75,
    maxCapacity: 12,
    location: "Portland, Oregon",
    imageUrl: IMG("photo-1513364776144-60967b0f800f"),
    gallery: [IMG("photo-1513364776144-60967b0f800f"), IMG("photo-1460661419201-fd4cecdf8a8b")],
    amenities: ["Pottery wheels", "Kiln access", "Easels", "Sink", "Storage lockers"],
    overview:
      "An inspiring workshop with pottery wheels, kiln access and plenty of natural light. Host a class, shoot a craft tutorial or spend a quiet afternoon making things.",
    rating: 4.6,
  },
  {
    title: "Gold Hour Rooftop Studio",
    category: "Photo Studio",
    hourlyRate: 120,
    securityDeposit: 300,
    maxCapacity: 10,
    location: "Miami, Florida",
    imageUrl: IMG("photo-1517604931442-7e0c8ed2963c"),
    gallery: [IMG("photo-1517604931442-7e0c8ed2963c"), IMG("photo-1502982720700-bfff97f2ecac")],
    amenities: ["Rooftop access", "Golden hour light", "Props collection", "Shade sails", "Elevator"],
    overview:
      "A sun-drenched rooftop studio with skyline views and unbeatable golden-hour light. A favourite for lifestyle campaigns, engagement shoots and creative content days.",
    rating: 4.8,
  },
  {
    title: "Basement Sync Recording Room",
    category: "Music Suite",
    hourlyRate: 75,
    securityDeposit: 150,
    maxCapacity: 5,
    location: "Chicago, Illinois",
    imageUrl: IMG("photo-1511379938547-c1f69419868d"),
    gallery: [IMG("photo-1511379938547-c1f69419868d")],
    amenities: ["Drum kit", "Bass amp", "Audio interface", "ADAT outboard", "Fridge"],
    overview:
      "A cosy basement tracking room with a drum kit, bass amp and a reliable interface. Perfect for bands who want to lay down demos quickly and affordably.",
    rating: 4.5,
  },
  {
    title: "Frame & Light Film Loft",
    category: "Film Stage",
    hourlyRate: 145,
    securityDeposit: 400,
    maxCapacity: 18,
    location: "Seattle, Washington",
    imageUrl: IMG("photo-1492691527719-9d1e07e534b4"),
    gallery: [IMG("photo-1492691527719-9d1e07e534b4")],
    amenities: ["Cyclorama", "Lighting package", "Grip equipment", "Wardrobe room", "Free parking"],
    overview:
      "A versatile loft stage with a small cyc, a full lighting package and grip gear on site. Made for narrative scenes, interviews and branded video production.",
    rating: 4.7,
  },
];

async function main() {
  await connectDB();
  const users = collections.users();
  const studiosCollection = collections.studios();

  const passwordHash = await bcrypt.hash(demoUser.password, 10);
  await users.updateOne(
    { email: demoUser.email },
    {
      $set: { name: demoUser.name, photoURL: demoUser.photoURL, passwordHash, provider: "credentials" },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );

  if ((await studiosCollection.countDocuments()) === 0) {
    const docs = studios.map((studio, index) => ({
      ...studio,
      reviews: [
        { id: `seed-${index}-1`, userName: "Maya R.", userEmail: "maya@example.com", rating: 5, comment: "Exactly as described — a dream to work in.", createdAt: new Date() },
        { id: `seed-${index}-2`, userName: "Devon K.", userEmail: "devon@example.com", rating: 4, comment: "Great setup and a very helpful host.", createdAt: new Date() },
      ],
      ownerEmail: demoUser.email,
      ownerName: demoUser.name,
      createdAt: new Date(Date.now() - index * 86400000),
      updatedAt: new Date(),
    }));
    await studiosCollection.insertMany(docs);
    console.log(`Seeded ${docs.length} studios with reviews.`);
  } else {
    console.log("Studios already present, skipping studio seed.");
  }

  const bookings = collections.bookings();
  if ((await bookings.countDocuments()) === 0) {
    const first = await studiosCollection.findOne({});
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    await bookings.insertMany([
      {
        studioId: first._id.toString(),
        studioTitle: first.title,
        studioImage: first.imageUrl,
        hourlyRate: first.hourlyRate,
        userEmail: "maya@example.com",
        userName: "Maya R.",
        ownerEmail: demoUser.email,
        date: tomorrow,
        startTime: "10:00",
        endTime: "13:00",
        note: "Product shoot for a new campaign.",
        status: "Confirmed",
        createdAt: new Date(),
      },
      {
        studioId: first._id.toString(),
        studioTitle: first.title,
        studioImage: first.imageUrl,
        hourlyRate: first.hourlyRate,
        userEmail: demoUser.email,
        userName: demoUser.name,
        ownerEmail: demoUser.email,
        date: tomorrow,
        startTime: "14:00",
        endTime: "16:00",
        note: "Testing the booking flow.",
        status: "Pending",
        createdAt: new Date(),
      },
    ]);
    console.log("Seeded 2 demo bookings (one Confirmed, one Pending).");
  }

  console.log(`Demo login: ${demoUser.email} / ${demoUser.password}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
