import * as bcrypt from "bcryptjs";
import {
  BookingStatus,
  Gender,
  InvoiceStatus,
  PaymentStatus,
  ReviewStatus,
  UserRole,
  UserStatus,
} from "../../generated/prisma/client";
import { prisma } from "../../src/lib/prisma";

const PLACEHOLDER_IMAGE = "http://example.jpg";
const DEFAULT_DEMO_PASSWORD = "Password@123";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();

const daysAgo = (days: number, hours = 0) =>
  new Date(now - days * DAY - hours * HOUR);
const hoursAgo = (hours: number) => new Date(now - hours * HOUR);
const hoursFromNow = (hours: number) => new Date(now + hours * HOUR);
const dateOnly = (offsetDays: number) => {
  const d = new Date(now + offsetDays * DAY);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const SEAT_LABELS = ["A", "B", "C", "D", "E", "F"];

interface RoomSeed {
  number: string;
  floor: number;
  isAc: boolean;
  rent: number; // poisha
  seats: number;
}

interface HostelSeed {
  key: string;
  managerEmail: string;
  name: string;
  description: string;
  address: string;
  city: string;
  area: string;
  genderType: Gender;
  amenities: string[];
  isPublished: boolean;
  createdDaysAgo: number;
  rooms: RoomSeed[];
}

const HOSTEL_SEEDS: HostelSeed[] = [
  {
    key: "h-1",
    managerEmail: "manager@thikana.app",
    name: "Green Acre Boys' Hostel",
    description:
      "A quiet, tree-lined boys' hostel five minutes from the JUST main gate. Rooms are airy with large windows, and the rooftop is a favourite study spot before exams. Generator backup keeps fans and lights running through every load shedding.",
    address: "House 12, Road 3, Chachra",
    city: "Jashore",
    area: "Chachra",
    genderType: Gender.MALE,
    amenities: ["WiFi", "Generator Backup", "Canteen", "Laundry", "CCTV", "Study Room"],
    isPublished: true,
    createdDaysAgo: 420,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 350000, seats: 4 },
      { number: "102", floor: 1, isAc: true, rent: 520000, seats: 4 },
      { number: "201", floor: 2, isAc: false, rent: 380000, seats: 6 },
      { number: "202", floor: 2, isAc: true, rent: 550000, seats: 4 },
    ],
  },
  {
    key: "h-2",
    managerEmail: "manager@thikana.app",
    name: "Chachra Nest",
    description:
      "A newly furnished hostel built for first-year students. Simple, spotless rooms, a shared kitchen and a rooftop that catches the evening breeze. Two minutes on foot from the bus stand.",
    address: "Plot 7, College Road, Chachra",
    city: "Jashore",
    area: "Chachra",
    genderType: Gender.MALE,
    amenities: ["WiFi", "Canteen", "Laundry", "Rooftop", "Filtered Water"],
    isPublished: true,
    createdDaysAgo: 230,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 280000, seats: 4 },
      { number: "102", floor: 1, isAc: false, rent: 300000, seats: 4 },
      { number: "201", floor: 2, isAc: true, rent: 430000, seats: 4 },
    ],
  },
  {
    key: "h-3",
    managerEmail: "manager@thikana.app",
    name: "Shapla Girls' Home",
    description:
      "A secure girls' hostel run by a resident warden with CCTV at every entrance. Attached bathrooms, a bright common room and a filtered water station on each floor. Families are welcome to visit before booking.",
    address: "House 4, Rail Road, near Jashore University",
    city: "Jashore",
    area: "Rail Road",
    genderType: Gender.FEMALE,
    amenities: [
      "WiFi",
      "Generator Backup",
      "CCTV",
      "Attached Bathroom",
      "Study Room",
      "Filtered Water",
    ],
    isPublished: true,
    createdDaysAgo: 370,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 340000, seats: 4 },
      { number: "102", floor: 1, isAc: true, rent: 480000, seats: 4 },
      { number: "201", floor: 2, isAc: false, rent: 360000, seats: 6 },
      { number: "202", floor: 2, isAc: true, rent: 500000, seats: 4 },
    ],
  },
  {
    key: "h-4",
    managerEmail: "manager@thikana.app",
    name: "Campus View Residence",
    description:
      "Our newest building, opened this year. Wide corridors, brand-new furniture and a dedicated study room on the ground floor. Walking distance to the Rupdia bus stop and the campus shuttle.",
    address: "Block B, Rupdia Bypass Road",
    city: "Jashore",
    area: "Rupdia",
    genderType: Gender.MALE,
    amenities: ["WiFi", "Study Room", "CCTV", "Parking", "Rooftop"],
    isPublished: true,
    createdDaysAgo: 62,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 320000, seats: 4 },
      { number: "102", floor: 1, isAc: true, rent: 470000, seats: 4 },
    ],
  },
  {
    key: "h-5",
    managerEmail: "manager@thikana.app",
    name: "Khulna Scholars' Hall",
    description:
      "A calm, study-focused hostel in Sonadanga for university students. A reading room that stays open late, a prayer space and a canteen serving home-style meals.",
    address: "27, Sonadanga Main Road",
    city: "Khulna",
    area: "Sonadanga",
    genderType: Gender.MALE,
    amenities: ["WiFi", "Canteen", "Study Room", "Generator Backup", "Filtered Water"],
    isPublished: true,
    createdDaysAgo: 310,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 300000, seats: 4 },
      { number: "201", floor: 2, isAc: true, rent: 450000, seats: 4 },
    ],
  },
  {
    key: "h-6",
    managerEmail: "farhana@thikana.app",
    name: "Aparajita Girls' Hostel",
    description:
      "Right in the middle of Lalmatia — buses, cafés and coaching centres all within walking distance. A female manager lives on site, and every floor has an attached bathroom and filtered water.",
    address: "House 31, Road 11, Lalmatia",
    city: "Dhaka",
    area: "Lalmatia",
    genderType: Gender.FEMALE,
    amenities: [
      "WiFi",
      "Generator Backup",
      "Laundry",
      "CCTV",
      "Attached Bathroom",
      "Study Room",
    ],
    isPublished: true,
    createdDaysAgo: 390,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 550000, seats: 4 },
      { number: "102", floor: 1, isAc: true, rent: 750000, seats: 4 },
      { number: "201", floor: 2, isAc: false, rent: 600000, seats: 4 },
    ],
  },
  {
    key: "h-7",
    managerEmail: "farhana@thikana.app",
    name: "Uttara Study Lodge",
    description:
      "Practical and affordable rooms in Uttara Sector 7. A short rickshaw ride to the metro station, with a quiet study floor and a small library corner.",
    address: "House 9, Road 5, Sector 7, Uttara",
    city: "Dhaka",
    area: "Uttara",
    genderType: Gender.MALE,
    amenities: ["WiFi", "Study Room", "CCTV", "Parking"],
    isPublished: true,
    createdDaysAgo: 190,
    rooms: [
      { number: "101", floor: 2, isAc: false, rent: 500000, seats: 4 },
      { number: "102", floor: 3, isAc: true, rent: 700000, seats: 4 },
    ],
  },
  {
    key: "h-8",
    managerEmail: "farhana@thikana.app",
    name: "Dhanmondi Corner Stay",
    description:
      "A calm lane off Dhanmondi Lake, with plenty of morning light and a rooftop garden. Popular with medical and coaching students for its quiet hours policy.",
    address: "House 58/A, Road 9/A, Dhanmondi",
    city: "Dhaka",
    area: "Dhanmondi",
    genderType: Gender.FEMALE,
    amenities: [
      "WiFi",
      "Generator Backup",
      "Canteen",
      "Laundry",
      "Rooftop",
      "Attached Bathroom",
      "CCTV",
    ],
    isPublished: true,
    createdDaysAgo: 270,
    rooms: [
      { number: "201", floor: 2, isAc: false, rent: 580000, seats: 4 },
      { number: "202", floor: 2, isAc: true, rent: 780000, seats: 4 },
    ],
  },
  {
    key: "h-9",
    managerEmail: "farhana@thikana.app",
    name: "Mirpur Metro Hostel",
    description:
      "Just opened beside the Mirpur 10 metro station — ideal for students commuting across the city. Six-seat shared rooms keep rent low without cutting corners on security.",
    address: "Plot 14, Mirpur 10 Circle",
    city: "Dhaka",
    area: "Mirpur",
    genderType: Gender.MALE,
    amenities: ["WiFi", "CCTV", "Canteen", "Filtered Water", "Study Room"],
    isPublished: true,
    createdDaysAgo: 48,
    rooms: [
      { number: "101", floor: 1, isAc: false, rent: 420000, seats: 6 },
      { number: "102", floor: 1, isAc: true, rent: 620000, seats: 4 },
    ],
  },
  {
    key: "h-10",
    managerEmail: "farhana@thikana.app",
    name: "Bashundhara Garden Home",
    description:
      "A quiet girls' residence with a garden courtyard, opening next month. Rooms are fully furnished with study desks and reading lights. Publish when the first floor is ready.",
    address: "Road 4, Block C, Bashundhara R/A",
    city: "Dhaka",
    area: "Bashundhara",
    genderType: Gender.FEMALE,
    amenities: ["WiFi", "Generator Backup", "CCTV", "Laundry", "Study Room", "Parking"],
    isPublished: false,
    createdDaysAgo: 5,
    rooms: [{ number: "101", floor: 1, isAc: true, rent: 800000, seats: 4 }],
  },
];

interface UserSeed {
  email: string;
  fullName: string;
  role: UserRole;
  status?: UserStatus;
  gender?: Gender;
  phoneNumber?: string;
  university?: string;
  password?: string;
  createdDaysAgo?: number;
}

const USER_SEEDS: UserSeed[] = [
  // Primary super admin (preserved from original seed)
  {
    email: "rokonjust@gmail.com",
    fullName: "Super Admin",
    role: UserRole.ADMIN,
    gender: Gender.MALE,
    phoneNumber: "+880 1711 000 001",
    password: "Pass@135",
    createdDaysAgo: 520,
  },
  {
    email: "admin@thikana.app",
    fullName: "Nusrat Jahan",
    role: UserRole.ADMIN,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1711 000 100",
    createdDaysAgo: 500,
  },
  {
    email: "manager@thikana.app",
    fullName: "Rashed Khan",
    role: UserRole.MANAGER,
    gender: Gender.MALE,
    phoneNumber: "+880 1711 000 200",
    createdDaysAgo: 430,
  },
  {
    email: "farhana@thikana.app",
    fullName: "Farhana Akter",
    role: UserRole.MANAGER,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1711 000 300",
    createdDaysAgo: 390,
  },
  {
    email: "sabbir.m@thikana.app",
    fullName: "Sabbir Hossain",
    role: UserRole.MANAGER,
    status: UserStatus.BLOCKED,
    gender: Gender.MALE,
    phoneNumber: "+880 1711 000 400",
    createdDaysAgo: 160,
  },
  {
    email: "student@thikana.app",
    fullName: "Tanvir Ahmed",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 678",
    university: "Jashore University of Science & Technology",
    createdDaysAgo: 330,
  },
  {
    email: "sadia@student.thikana.app",
    fullName: "Sadia Islam",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 101",
    university: "Jashore University of Science & Technology",
    createdDaysAgo: 410,
  },
  {
    email: "rafiul@student.thikana.app",
    fullName: "Rafiul Hasan",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 102",
    university: "Jashore University of Science & Technology",
    createdDaysAgo: 390,
  },
  {
    email: "mim@student.thikana.app",
    fullName: "Mim Akter",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 103",
    university: "Dhaka University",
    createdDaysAgo: 440,
  },
  {
    email: "arif@student.thikana.app",
    fullName: "Arif Chowdhury",
    role: UserRole.STUDENT,
    status: UserStatus.BLOCKED,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 104",
    university: "JUST",
    createdDaysAgo: 120,
  },
  {
    email: "jannatul@student.thikana.app",
    fullName: "Jannatul Ferdous",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 105",
    university: "Jashore University of Science & Technology",
    createdDaysAgo: 300,
  },
  {
    email: "sajid@student.thikana.app",
    fullName: "Sajid Karim",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 106",
    university: "Jashore University of Science & Technology",
    createdDaysAgo: 370,
  },
  {
    email: "nabila@student.thikana.app",
    fullName: "Nabila Rahman",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 107",
    university: "Dhaka University",
    createdDaysAgo: 380,
  },
  {
    email: "imran@student.thikana.app",
    fullName: "Imran Kabir",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 108",
    university: "Khulna University",
    createdDaysAgo: 350,
  },
  {
    email: "sumaiya@student.thikana.app",
    fullName: "Sumaiya Akter",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 109",
    university: "Dhaka University",
    createdDaysAgo: 460,
  },
  {
    email: "fahim@student.thikana.app",
    fullName: "Fahim Shahriar",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 110",
    university: "JUST",
    createdDaysAgo: 90,
  },
  {
    email: "rukaiya@student.thikana.app",
    fullName: "Rukaiya Binte",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 111",
    university: "Dhaka Medical College",
    createdDaysAgo: 420,
  },
  {
    email: "tarek@student.thikana.app",
    fullName: "Tarek Monowar",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 112",
    university: "JUST",
    createdDaysAgo: 400,
  },
  {
    email: "mitu@student.thikana.app",
    fullName: "Mitu Rani",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 113",
    university: "Dhaka University",
    createdDaysAgo: 350,
  },
  {
    email: "sabbir@student.thikana.app",
    fullName: "Sabbir Ahmed",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 114",
    university: "JUST",
    createdDaysAgo: 40,
  },
  {
    email: "lamia@student.thikana.app",
    fullName: "Lamia Sultana",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 115",
    university: "Jashore University",
    createdDaysAgo: 70,
  },
  {
    email: "hasibul@student.thikana.app",
    fullName: "Hasibul Islam",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 116",
    university: "JUST",
    createdDaysAgo: 25,
  },
  {
    email: "tasnim@student.thikana.app",
    fullName: "Tasnim Jahan",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 117",
    university: "East West University",
    createdDaysAgo: 65,
  },
  {
    email: "ayesha@student.thikana.app",
    fullName: "Ayesha Siddika",
    role: UserRole.STUDENT,
    gender: Gender.FEMALE,
    phoneNumber: "+880 1812 345 118",
    university: "Dhaka College",
    createdDaysAgo: 55,
  },
  {
    email: "rohan@student.thikana.app",
    fullName: "Rohan Kabir",
    role: UserRole.STUDENT,
    gender: Gender.MALE,
    phoneNumber: "+880 1812 345 119",
    university: "North South University",
    createdDaysAgo: 35,
  },
  { email: "mehedi@student.thikana.app", fullName: "Mehedi Hasan", role: UserRole.STUDENT, gender: Gender.MALE, university: "JUST", phoneNumber: "+880 1812 346 120", createdDaysAgo: 120 },
  { email: "ashiqur@student.thikana.app", fullName: "Ashiqur Rahman", role: UserRole.STUDENT, gender: Gender.MALE, university: "JUST", phoneNumber: "+880 1812 346 121", createdDaysAgo: 137 },
  { email: "nafisa@student.thikana.app", fullName: "Nafisa Tabassum", role: UserRole.STUDENT, gender: Gender.FEMALE, university: "Dhaka College", phoneNumber: "+880 1812 346 122", createdDaysAgo: 154 },
  { email: "farzana@student.thikana.app", fullName: "Farzana Yeasmin", role: UserRole.STUDENT, gender: Gender.FEMALE, university: "Dhaka College", phoneNumber: "+880 1812 346 123", createdDaysAgo: 171 },
  { email: "rezwan@student.thikana.app", fullName: "Rezwanul Karim", role: UserRole.STUDENT, gender: Gender.MALE, university: "JUST", phoneNumber: "+880 1812 346 124", createdDaysAgo: 188 },
  { email: "sayma@student.thikana.app", fullName: "Sayma Akter", role: UserRole.STUDENT, gender: Gender.FEMALE, university: "Jashore University", phoneNumber: "+880 1812 346 125", createdDaysAgo: 205 },
  { email: "jubayer@student.thikana.app", fullName: "Jubayer Alam", role: UserRole.STUDENT, gender: Gender.MALE, university: "JUST", phoneNumber: "+880 1812 346 126", createdDaysAgo: 222 },
  { email: "tahmina@student.thikana.app", fullName: "Tahmina Rahman", role: UserRole.STUDENT, gender: Gender.FEMALE, university: "Dhaka University", phoneNumber: "+880 1812 346 127", createdDaysAgo: 239 },
  { email: "shafin@student.thikana.app", fullName: "Shafin Ahmed", role: UserRole.STUDENT, gender: Gender.MALE, university: "North South University", phoneNumber: "+880 1812 346 128", createdDaysAgo: 256 },
  { email: "nayeem@student.thikana.app", fullName: "Nayeem Hossain", role: UserRole.STUDENT, gender: Gender.MALE, university: "JUST", phoneNumber: "+880 1812 346 129", createdDaysAgo: 273 },
  { email: "rifat@student.thikana.app", fullName: "Rifat Jaman", role: UserRole.STUDENT, gender: Gender.MALE, university: "Khulna University", phoneNumber: "+880 1812 346 130", createdDaysAgo: 290 },
  { email: "mahin@student.thikana.app", fullName: "Mahin Islam", role: UserRole.STUDENT, gender: Gender.MALE, university: "Khulna University", phoneNumber: "+880 1812 346 131", createdDaysAgo: 307 },
  { email: "sakib.m@student.thikana.app", fullName: "Sakib Mahmud", role: UserRole.STUDENT, gender: Gender.MALE, university: "Brac University", phoneNumber: "+880 1812 346 132", createdDaysAgo: 324 },
  { email: "tania@student.thikana.app", fullName: "Tania Sultana", role: UserRole.STUDENT, gender: Gender.FEMALE, university: "Dhaka University", phoneNumber: "+880 1812 346 133", createdDaysAgo: 341 },
  { email: "ruma@student.thikana.app", fullName: "Ruma Akter", role: UserRole.STUDENT, gender: Gender.FEMALE, university: "Jashore University", phoneNumber: "+880 1812 346 134", createdDaysAgo: 358 },
  { email: "arman@student.thikana.app", fullName: "Arman Hossain", role: UserRole.STUDENT, gender: Gender.MALE, university: "Dhaka Polytechnic", phoneNumber: "+880 1812 346 135", createdDaysAgo: 375 },
];

async function main() {
  console.log("Seeding Thikana database...");

  const defaultHash = await bcrypt.hash(DEFAULT_DEMO_PASSWORD, 12);
  const usersByEmail = new Map<string, { id: string; email: string; fullName: string; phoneNumber: string | null }>();

  for (const u of USER_SEEDS) {
    const passwordHash = u.password
      ? await bcrypt.hash(u.password, 12)
      : defaultHash;

    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        fullName: u.fullName,
        password: passwordHash,
        role: u.role,
        status: u.status ?? UserStatus.ACTIVE,
        gender: u.gender ?? null,
        phoneNumber: u.phoneNumber ?? null,
        university: u.university ?? null,
        profilePhoto: PLACEHOLDER_IMAGE,
        isEmailVerified: true,
        createdAt: daysAgo(u.createdDaysAgo ?? 100),
      },
      select: { id: true, email: true, fullName: true, phoneNumber: true },
    });
    usersByEmail.set(u.email, user);
  }

  console.log(`Seeded ${usersByEmail.size} users.`);

  // Seed default Settings
  const existingSettings = await prisma.settings.findFirst();
  if (!existingSettings) {
    await prisma.settings.create({
      data: {
        site_name: "Thikana",
        site_logo_url: PLACEHOLDER_IMAGE,
        site_favicon_url: PLACEHOLDER_IMAGE,
        contact_email: "support@thikana.app",
        contact_phone: "+880 1711 000 100",
        address: "Jashore, Bangladesh",
        company_details: "Student hostel seat booking platform across Bangladesh.",
        currency: "BDT",
        timezone: "Asia/Dhaka",
      },
    });
  }

  // Seed Hostels, Rooms, Seats
  const hostelByKey = new Map<string, { id: string; name: string; address: string; city: string; area: string; managerId: string }>();
  const seatByPath = new Map<string, { id: string; label: string; roomNumber: string; floor: number; isAc: boolean; monthlyRent: number; hostelKey: string }>();

  for (const hSeed of HOSTEL_SEEDS) {
    const manager = usersByEmail.get(hSeed.managerEmail);
    if (!manager) continue;

    let hostel = await prisma.hostel.findFirst({
      where: { name: hSeed.name, managerId: manager.id },
    });

    if (!hostel) {
      hostel = await prisma.hostel.create({
        data: {
          managerId: manager.id,
          name: hSeed.name,
          description: hSeed.description,
          address: hSeed.address,
          city: hSeed.city,
          area: hSeed.area,
          genderType: hSeed.genderType,
          amenities: hSeed.amenities,
          imageUrl: PLACEHOLDER_IMAGE,
          isPublished: hSeed.isPublished,
          createdAt: daysAgo(hSeed.createdDaysAgo),
        },
      });
    }

    hostelByKey.set(hSeed.key, {
      id: hostel.id,
      name: hostel.name,
      address: hostel.address,
      city: hostel.city,
      area: hostel.area,
      managerId: hostel.managerId,
    });

    for (const rSeed of hSeed.rooms) {
      const room = await prisma.room.upsert({
        where: {
          hostelId_roomNumber: {
            hostelId: hostel.id,
            roomNumber: rSeed.number,
          },
        },
        update: {},
        create: {
          hostelId: hostel.id,
          roomNumber: rSeed.number,
          floor: rSeed.floor,
          isAc: rSeed.isAc,
          monthlyRent: rSeed.rent,
          createdAt: daysAgo(hSeed.createdDaysAgo),
        },
      });

      for (let i = 0; i < rSeed.seats; i++) {
        const label = SEAT_LABELS[i];
        const seat = await prisma.seat.upsert({
          where: { roomId_label: { roomId: room.id, label } },
          update: {},
          create: {
            roomId: room.id,
            label,
            isActive: true,
            createdAt: daysAgo(hSeed.createdDaysAgo),
          },
        });
        seatByPath.set(`${hSeed.key}:${rSeed.number}:${label}`, {
          id: seat.id,
          label: seat.label,
          roomNumber: room.roomNumber,
          floor: room.floor,
          isAc: room.isAc,
          monthlyRent: room.monthlyRent,
          hostelKey: hSeed.key,
        });
      }
    }
  }

  console.log(`Seeded ${hostelByKey.size} hostels and ${seatByPath.size} seats.`);

  // Seed bookings/payments/invoices only if no bookings exist yet (clean idempotency)
  const existingBookingsCount = await prisma.booking.count();
  if (existingBookingsCount === 0) {
    let invoiceSeq = 1;
    const nextInvoiceNumber = () => {
      const year = new Date().getUTCFullYear();
      const seq = String(invoiceSeq++).padStart(5, "0");
      return `THK-INV-${year}-${seq}`;
    };

    interface BookingSpec {
      key: string;
      studentEmail: string;
      seatPath: string;
      status: BookingStatus;
      months: number;
      startInDays: number;
      createdDaysAgo: number;
      approvedHoursAgo?: number;
      paymentDueInHours?: number;
      paidDaysAgo?: number;
      completedDaysAgo?: number;
      cancelledDaysAgo?: number;
      note?: string;
      rejectionReason?: string;
      cancelReason?: string;
    }

    const BOOKING_SPECS: BookingSpec[] = [
      // Tanvir Ahmed
      { key: "tanvir-approved", studentEmail: "student@thikana.app", seatPath: "h-4:102:A", status: BookingStatus.APPROVED, months: 6, startInDays: 4, createdDaysAgo: 2, approvedHoursAgo: 6, paymentDueInHours: 30, note: "Moving in before the semester starts. I will bring my own desk lamp." },
      { key: "tanvir-completed", studentEmail: "student@thikana.app", seatPath: "h-2:101:B", status: BookingStatus.COMPLETED, months: 6, startInDays: -300, createdDaysAgo: 305, paidDaysAgo: 302, completedDaysAgo: 120, note: "First year stay." },
      { key: "tanvir-rejected", studentEmail: "student@thikana.app", seatPath: "h-1:102:A", status: BookingStatus.REJECTED, months: 6, startInDays: 10, createdDaysAgo: 64, rejectionReason: "This AC seat is reserved for a returning student. Please apply to an open seat in room 201." },
      { key: "tanvir-cancelled", studentEmail: "student@thikana.app", seatPath: "h-2:102:A", status: BookingStatus.CANCELLED, months: 3, startInDays: -140, createdDaysAgo: 155, cancelledDaysAgo: 152, cancelReason: "Found a room closer to campus." },
      // Green Acre — h-1
      { key: "h1-rafiul", studentEmail: "rafiul@student.thikana.app", seatPath: "h-1:101:A", status: BookingStatus.PAID, months: 12, startInDays: -40, createdDaysAgo: 45, paidDaysAgo: 41 },
      { key: "h1-sajid", studentEmail: "sajid@student.thikana.app", seatPath: "h-1:101:C", status: BookingStatus.PAID, months: 6, startInDays: -20, createdDaysAgo: 24, paidDaysAgo: 21 },
      { key: "h1-imran", studentEmail: "imran@student.thikana.app", seatPath: "h-1:102:B", status: BookingStatus.PAID, months: 12, startInDays: -75, createdDaysAgo: 80, paidDaysAgo: 76 },
      { key: "h1-fahim", studentEmail: "fahim@student.thikana.app", seatPath: "h-1:201:B", status: BookingStatus.PAID, months: 6, startInDays: -10, createdDaysAgo: 13, paidDaysAgo: 11 },
      { key: "h1-tarek", studentEmail: "tarek@student.thikana.app", seatPath: "h-1:201:D", status: BookingStatus.PAID, months: 12, startInDays: -100, createdDaysAgo: 104, paidDaysAgo: 101 },
      { key: "h1-mehedi", studentEmail: "mehedi@student.thikana.app", seatPath: "h-1:202:A", status: BookingStatus.PAID, months: 12, startInDays: -55, createdDaysAgo: 60, paidDaysAgo: 56 },
      { key: "h1-ashiqur", studentEmail: "ashiqur@student.thikana.app", seatPath: "h-1:202:C", status: BookingStatus.PAID, months: 6, startInDays: -30, createdDaysAgo: 34, paidDaysAgo: 31 },
      { key: "h1-hasibul", studentEmail: "hasibul@student.thikana.app", seatPath: "h-1:101:B", status: BookingStatus.PENDING, months: 6, startInDays: 4, createdDaysAgo: 0, note: "I have a morning lab every day, so a bed near the window would help." },
      // Chachra Nest — h-2
      { key: "h2-jubayer", studentEmail: "jubayer@student.thikana.app", seatPath: "h-2:201:A", status: BookingStatus.PAID, months: 6, startInDays: -15, createdDaysAgo: 19, paidDaysAgo: 16 },
      { key: "h2-nayeem", studentEmail: "nayeem@student.thikana.app", seatPath: "h-2:101:C", status: BookingStatus.PAID, months: 6, startInDays: -50, createdDaysAgo: 54, paidDaysAgo: 51 },
      { key: "h2-sabbir", studentEmail: "sabbir@student.thikana.app", seatPath: "h-2:101:A", status: BookingStatus.PENDING, months: 6, startInDays: 6, createdDaysAgo: 1, note: "Applying with my cousin — we would like seats in the same room if possible." },
      { key: "h2-arif-rejected", studentEmail: "arif@student.thikana.app", seatPath: "h-2:102:C", status: BookingStatus.REJECTED, months: 3, startInDays: 2, createdDaysAgo: 4, rejectionReason: "Incomplete student ID. Re-apply with a valid university document." },
      // Shapla — h-3
      { key: "h3-sadia", studentEmail: "sadia@student.thikana.app", seatPath: "h-3:101:A", status: BookingStatus.PAID, months: 12, startInDays: -90, createdDaysAgo: 95, paidDaysAgo: 91 },
      { key: "h3-mim", studentEmail: "mim@student.thikana.app", seatPath: "h-3:101:B", status: BookingStatus.PAID, months: 6, startInDays: -35, createdDaysAgo: 40, paidDaysAgo: 36 },
      { key: "h3-jannatul", studentEmail: "jannatul@student.thikana.app", seatPath: "h-3:102:A", status: BookingStatus.PAID, months: 12, startInDays: -60, createdDaysAgo: 65, paidDaysAgo: 61 },
      { key: "h3-sayma", studentEmail: "sayma@student.thikana.app", seatPath: "h-3:201:B", status: BookingStatus.PAID, months: 6, startInDays: -25, createdDaysAgo: 29, paidDaysAgo: 26 },
      { key: "h3-lamia", studentEmail: "lamia@student.thikana.app", seatPath: "h-3:101:C", status: BookingStatus.PENDING, months: 6, startInDays: 8, createdDaysAgo: 0, note: "My older sister stayed here in 2024. I would love a lower-floor seat." },
      // Campus View — h-4
      { key: "h4-rezwan", studentEmail: "rezwan@student.thikana.app", seatPath: "h-4:101:B", status: BookingStatus.PAID, months: 12, startInDays: -12, createdDaysAgo: 16, paidDaysAgo: 13 },
      // Khulna Scholars — h-5
      { key: "h5-rifat", studentEmail: "rifat@student.thikana.app", seatPath: "h-5:101:B", status: BookingStatus.PAID, months: 6, startInDays: -50, createdDaysAgo: 55, paidDaysAgo: 51 },
      { key: "h5-mahin", studentEmail: "mahin@student.thikana.app", seatPath: "h-5:201:A", status: BookingStatus.PAID, months: 12, startInDays: -70, createdDaysAgo: 75, paidDaysAgo: 71 },
      { key: "h5-imran-completed", studentEmail: "imran@student.thikana.app", seatPath: "h-5:101:A", status: BookingStatus.COMPLETED, months: 6, startInDays: -300, createdDaysAgo: 306, paidDaysAgo: 302, completedDaysAgo: 120 },
      // Aparajita — h-6
      { key: "h6-nabila", studentEmail: "nabila@student.thikana.app", seatPath: "h-6:101:A", status: BookingStatus.PAID, months: 12, startInDays: -80, createdDaysAgo: 85, paidDaysAgo: 81 },
      { key: "h6-sumaiya", studentEmail: "sumaiya@student.thikana.app", seatPath: "h-6:101:B", status: BookingStatus.PAID, months: 6, startInDays: -45, createdDaysAgo: 50, paidDaysAgo: 46 },
      { key: "h6-nafisa", studentEmail: "nafisa@student.thikana.app", seatPath: "h-6:101:C", status: BookingStatus.PAID, months: 6, startInDays: -18, createdDaysAgo: 23, paidDaysAgo: 19 },
      { key: "h6-farzana", studentEmail: "farzana@student.thikana.app", seatPath: "h-6:102:B", status: BookingStatus.PAID, months: 12, startInDays: -65, createdDaysAgo: 70, paidDaysAgo: 66 },
      { key: "h6-ayesha", studentEmail: "ayesha@student.thikana.app", seatPath: "h-6:102:A", status: BookingStatus.PENDING, months: 12, startInDays: 12, createdDaysAgo: 1, note: "I am starting at Dhaka College next month and need an AC room." },
      { key: "h6-mim-completed", studentEmail: "mim@student.thikana.app", seatPath: "h-6:201:A", status: BookingStatus.COMPLETED, months: 6, startInDays: -420, createdDaysAgo: 426, paidDaysAgo: 422, completedDaysAgo: 240 },
      // Uttara — h-7
      { key: "h7-sakib", studentEmail: "sakib.m@student.thikana.app", seatPath: "h-7:102:A", status: BookingStatus.PAID, months: 12, startInDays: -110, createdDaysAgo: 115, paidDaysAgo: 111 },
      { key: "h7-shafin-refund", studentEmail: "shafin@student.thikana.app", seatPath: "h-7:101:B", status: BookingStatus.CANCELLED, months: 3, startInDays: 1, createdDaysAgo: 16, approvedHoursAgo: 360, paidDaysAgo: 14, cancelledDaysAgo: 8, cancelReason: "Refund issued by admin — student withdrew before move-in." },
      { key: "h7-rohan", studentEmail: "rohan@student.thikana.app", seatPath: "h-7:101:A", status: BookingStatus.PENDING, months: 6, startInDays: 3, createdDaysAgo: 1, note: "Interning in Uttara from next week." },
      { key: "h7-sajid-completed", studentEmail: "sajid@student.thikana.app", seatPath: "h-7:101:C", status: BookingStatus.COMPLETED, months: 6, startInDays: -350, createdDaysAgo: 356, paidDaysAgo: 352, completedDaysAgo: 160 },
      { key: "h7-tarek-completed", studentEmail: "tarek@student.thikana.app", seatPath: "h-7:101:D", status: BookingStatus.COMPLETED, months: 6, startInDays: -380, createdDaysAgo: 386, paidDaysAgo: 382, completedDaysAgo: 190 },
      // Dhanmondi — h-8
      { key: "h8-rukaiya", studentEmail: "rukaiya@student.thikana.app", seatPath: "h-8:201:A", status: BookingStatus.PAID, months: 12, startInDays: -28, createdDaysAgo: 33, paidDaysAgo: 29 },
      { key: "h8-mitu", studentEmail: "mitu@student.thikana.app", seatPath: "h-8:201:B", status: BookingStatus.PAID, months: 6, startInDays: -14, createdDaysAgo: 18, paidDaysAgo: 15 },
      { key: "h8-tahmina", studentEmail: "tahmina@student.thikana.app", seatPath: "h-8:201:C", status: BookingStatus.PAID, months: 12, startInDays: -95, createdDaysAgo: 100, paidDaysAgo: 96 },
      { key: "h8-tania", studentEmail: "tania@student.thikana.app", seatPath: "h-8:201:D", status: BookingStatus.PAID, months: 6, startInDays: -8, createdDaysAgo: 12, paidDaysAgo: 9 },
      { key: "h8-sumaiya-completed", studentEmail: "sumaiya@student.thikana.app", seatPath: "h-8:202:A", status: BookingStatus.COMPLETED, months: 6, startInDays: -400, createdDaysAgo: 406, paidDaysAgo: 402, completedDaysAgo: 230 },
      // Mirpur — h-9
      { key: "h9-arman", studentEmail: "arman@student.thikana.app", seatPath: "h-9:101:C", status: BookingStatus.PAID, months: 6, startInDays: -6, createdDaysAgo: 10, paidDaysAgo: 7 },
    ];

    const createdBookings = new Map<string, string>();

    for (const spec of BOOKING_SPECS) {
      const student = usersByEmail.get(spec.studentEmail);
      const seatInfo = seatByPath.get(spec.seatPath);
      if (!student || !seatInfo) continue;

      const hostelInfo = hostelByKey.get(seatInfo.hostelKey)!;
      const createdAt = daysAgo(spec.createdDaysAgo);
      const approvedAt =
        spec.status === BookingStatus.PENDING ||
        spec.status === BookingStatus.REJECTED ||
        (spec.status === BookingStatus.CANCELLED && !spec.approvedHoursAgo)
          ? null
          : spec.approvedHoursAgo != null
            ? hoursAgo(spec.approvedHoursAgo)
            : new Date(createdAt.getTime() + 3 * HOUR);

      const paymentDueAt = approvedAt
        ? spec.paymentDueInHours != null
          ? hoursFromNow(spec.paymentDueInHours)
          : new Date(approvedAt.getTime() + 48 * HOUR)
        : null;

      const paidAt = spec.paidDaysAgo != null ? daysAgo(spec.paidDaysAgo) : null;
      const completedAt =
        spec.completedDaysAgo != null ? daysAgo(spec.completedDaysAgo) : null;
      const cancelledAt =
        spec.status === BookingStatus.CANCELLED
          ? spec.cancelledDaysAgo != null
            ? daysAgo(spec.cancelledDaysAgo)
            : hoursAgo(4)
          : null;

      const totalAmount = seatInfo.monthlyRent * spec.months;

      const booking = await prisma.booking.create({
        data: {
          studentId: student.id,
          seatId: seatInfo.id,
          status: spec.status,
          startDate: dateOnly(spec.startInDays),
          months: spec.months,
          monthlyRent: seatInfo.monthlyRent,
          totalAmount,
          note: spec.note ?? null,
          rejectionReason: spec.rejectionReason ?? null,
          cancelReason: spec.cancelReason ?? null,
          approvedById: approvedAt ? hostelInfo.managerId : null,
          approvedAt,
          paymentDueAt,
          paidAt,
          completedAt,
          cancelledAt,
          createdAt,
        },
      });
      createdBookings.set(spec.key, booking.id);

      if (paidAt) {
        const refunded = spec.status === BookingStatus.CANCELLED;
        const payment = await prisma.payment.create({
          data: {
            bookingId: booking.id,
            amount: totalAmount,
            currency: "bdt",
            status: refunded ? PaymentStatus.REFUNDED : PaymentStatus.SUCCEEDED,
            stripeSessionId: `cs_seed_${spec.key}`,
            stripePaymentIntentId: `pi_seed_${spec.key}`,
            paidAt,
            refundedAt: refunded ? cancelledAt : null,
            createdAt: new Date(paidAt.getTime() - 20 * 60 * 1000),
          },
        });

        await prisma.invoice.create({
          data: {
            invoiceNumber: nextInvoiceNumber(),
            paymentId: payment.id,
            bookingId: booking.id,
            studentId: student.id,
            currency: "bdt",
            subtotal: totalAmount,
            totalAmount,
            status: refunded ? InvoiceStatus.REFUNDED : InvoiceStatus.ISSUED,
            issuedAt: paidAt,
            snapshot: {
              studentName: student.fullName,
              studentEmail: student.email,
              studentPhone: student.phoneNumber,
              hostelName: hostelInfo.name,
              hostelAddress: `${hostelInfo.address}, ${hostelInfo.area}, ${hostelInfo.city}`,
              roomNumber: seatInfo.roomNumber,
              floor: seatInfo.floor,
              isAc: seatInfo.isAc,
              seatLabel: seatInfo.label,
              startDate: dateOnly(spec.startInDays).toISOString().slice(0, 10),
              months: spec.months,
              monthlyRent: seatInfo.monthlyRent,
              totalAmount,
              stripeSessionId: payment.stripeSessionId,
            },
          },
        });
      }
    }

    // Add a couple expired checkout attempts matching demo history
    const tanvirApprovedId = createdBookings.get("tanvir-approved");
    if (tanvirApprovedId) {
      await prisma.payment.create({
        data: {
          bookingId: tanvirApprovedId,
          amount: 6 * 470000,
          currency: "bdt",
          status: PaymentStatus.EXPIRED,
          stripeSessionId: "cs_seed_tanvir_retry",
          createdAt: hoursAgo(5),
        },
      });
    }

    console.log(`Seeded ${createdBookings.size} bookings with payments & invoices.`);

    // Audit logs
    const admin = usersByEmail.get("admin@thikana.app");
    const arif = usersByEmail.get("arif@student.thikana.app");
    const sabbirM = usersByEmail.get("sabbir.m@thikana.app");
    const farhana = usersByEmail.get("farhana@thikana.app");
    const mirpur = hostelByKey.get("h-9");
    const dhanmondi = hostelByKey.get("h-8");
    const shafinBookingId = createdBookings.get("h7-shafin-refund");

    if (admin) {
      await prisma.auditLog.createMany({
        data: [
          ...(shafinBookingId
            ? [
                {
                  actorId: admin.id,
                  action: "BOOKING_CANCELLED",
                  targetType: "Booking",
                  targetId: shafinBookingId,
                  metadata: { reason: "Refund issued by admin", hostel: "Uttara Study Lodge" },
                  createdAt: daysAgo(8),
                },
              ]
            : []),
          ...(arif
            ? [
                {
                  actorId: admin.id,
                  action: "USER_BLOCKED",
                  targetType: "User",
                  targetId: arif.id,
                  metadata: { name: "Arif Chowdhury", reason: "Repeated applications with invalid student ID" },
                  createdAt: daysAgo(9),
                },
              ]
            : []),
          ...(sabbirM
            ? [
                {
                  actorId: admin.id,
                  action: "USER_BLOCKED",
                  targetType: "User",
                  targetId: sabbirM.id,
                  metadata: { name: "Sabbir Hossain", reason: "Inactive manager account" },
                  createdAt: daysAgo(3),
                },
              ]
            : []),
          ...(mirpur
            ? [
                {
                  actorId: admin.id,
                  action: "HOSTEL_PUBLISHED",
                  targetType: "Hostel",
                  targetId: mirpur.id,
                  metadata: { name: "Mirpur Metro Hostel", manager: "Farhana Akter" },
                  createdAt: daysAgo(43),
                },
              ]
            : []),
          ...(farhana
            ? [
                {
                  actorId: admin.id,
                  action: "ROLE_CHANGED",
                  targetType: "User",
                  targetId: farhana.id,
                  metadata: { name: "Farhana Akter", from: "STUDENT", to: "MANAGER" },
                  createdAt: daysAgo(130),
                },
              ]
            : []),
          ...(dhanmondi
            ? [
                {
                  actorId: admin.id,
                  action: "HOSTEL_PUBLISHED",
                  targetType: "Hostel",
                  targetId: dhanmondi.id,
                  metadata: { name: "Dhanmondi Corner Stay", manager: "Farhana Akter" },
                  createdAt: daysAgo(75),
                },
              ]
            : []),
        ],
      });
    }
  }

  // Seed Reviews (idempotent via unique [studentId, hostelId])
  const REVIEW_SEEDS: Array<[string, string, number, string, number]> = [
    ["rafiul@student.thikana.app", "h-1", 5, "Generator kicks in within seconds — never lost a study night during load shedding. The caretaker is strict about quiet hours, which I actually appreciate.", 18],
    ["imran@student.thikana.app", "h-1", 4, "Clean rooms and the canteen food is genuinely good. Water pressure on the second floor could be better.", 42],
    ["tarek@student.thikana.app", "h-1", 4, "Good value for the rent. Walking distance to the campus gate and the bus stand.", 70],
    ["mehedi@student.thikana.app", "h-1", 5, "AC rooms stay cool even in May. The study room downstairs stays open till midnight.", 25],
    ["fahim@student.thikana.app", "h-1", 4, "Solid place. WiFi got much better after they installed the new router last month.", 6],
    ["student@thikana.app", "h-2", 4, "Lived here for six months. Rooms are basic but very clean, and the rooftop is a great place to unwind after class.", 120],
    ["jubayer@student.thikana.app", "h-2", 5, "Newly furnished and the manager replies fast. Best seat in Jashore at this price.", 9],
    ["sadia@student.thikana.app", "h-3", 5, "Felt safe from day one — CCTV at every entrance and a resident warden. The attached bathroom is a big plus.", 60],
    ["mim@student.thikana.app", "h-3", 4, "Bright rooms with a lovely balcony. Kitchen access is handy if you want to cook your own meals.", 30],
    ["jannatul@student.thikana.app", "h-3", 5, "The AC room is worth every taka. Inverter backup kept the fans running all summer.", 50],
    ["sayma@student.thikana.app", "h-3", 5, "Quiet, clean and only ten minutes from campus. Would recommend to any first-year student.", 20],
    ["imran@student.thikana.app", "h-5", 5, "Stayed a full semester here. The study room and prayer space were thoughtfully kept up.", 110],
    ["rifat@student.thikana.app", "h-5", 4, "Rooms are spacious and the rent is fair. Parking fills up fast in the evenings.", 40],
    ["nabila@student.thikana.app", "h-6", 5, "The location in Lalmatia is unbeatable — buses everywhere. Laundry service is reliable.", 55],
    ["sumaiya@student.thikana.app", "h-6", 4, "Rooms are a bit compact but spotless, and the canteen serves proper home-style meals.", 45],
    ["mim@student.thikana.app", "h-6", 5, "Best hostel I've stayed in around Dhaka. The study room is quiet and well lit.", 220],
    ["nafisa@student.thikana.app", "h-6", 5, "Manager is responsive and everything works. Great security for female students.", 15],
    ["sajid@student.thikana.app", "h-7", 4, "Affordable for Uttara. The upper floors have noticeably better airflow.", 150],
    ["tarek@student.thikana.app", "h-7", 4, "Clean, practical and close to the airport road buses.", 180],
    ["rukaiya@student.thikana.app", "h-8", 5, "A calm lane in Dhanmondi with cafés nearby. Rooms get plenty of morning light.", 120],
    ["mitu@student.thikana.app", "h-8", 4, "Good AC rooms and a lovely rooftop. The lift is out of service occasionally.", 90],
    ["tahmina@student.thikana.app", "h-8", 5, "Attached bathroom is spacious and there is filtered water on every floor.", 35],
  ];

  for (const [email, hostelKey, rating, comment, days] of REVIEW_SEEDS) {
    const student = usersByEmail.get(email);
    const hostel = hostelByKey.get(hostelKey);
    if (!student || !hostel) continue;

    await prisma.review.upsert({
      where: {
        studentId_hostelId: { studentId: student.id, hostelId: hostel.id },
      },
      update: {},
      create: {
        studentId: student.id,
        hostelId: hostel.id,
        rating,
        comment,
        status: ReviewStatus.APPROVED,
        createdAt: daysAgo(days),
      },
    });
  }

  console.log(`Seeded ${REVIEW_SEEDS.length} reviews.`);
  console.log("Seed complete!");
  console.log("Default credentials:");
  console.log("  Admin   : rokonjust@gmail.com / Pass@135");
  console.log("  Admin   : admin@thikana.app / Password@123");
  console.log("  Manager : manager@thikana.app / Password@123");
  console.log("  Student : student@thikana.app / Password@123");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
