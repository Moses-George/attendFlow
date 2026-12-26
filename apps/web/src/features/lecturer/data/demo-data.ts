export type LecturerCourse = {
  code: string;
  slug: string;
  title: string;
  department: string;
  level: string;
  enrolled: number;
  attendance: number;
  sessions: number;
  nextSession: string;
  room: string;
};

export const lecturerCourses: LecturerCourse[] = [
  {
    code: "CSC 401",
    slug: "csc-401",
    title: "Artificial Intelligence",
    department: "Computer Science",
    level: "400 level",
    enrolled: 120,
    attendance: 87,
    sessions: 20,
    nextSession: "Today, 10:00 · Live",
    room: "Lecture Theatre 2",
  },
  {
    code: "CSC 403",
    slug: "csc-403",
    title: "Computer Networks",
    department: "Computer Science",
    level: "400 level",
    enrolled: 116,
    attendance: 80,
    sessions: 20,
    nextSession: "Tue, 09:00 · LT 1",
    room: "Lecture Theatre 1",
  },
  {
    code: "CSC 405",
    slug: "csc-405",
    title: "Machine Learning",
    department: "Computer Science",
    level: "400 level",
    enrolled: 112,
    attendance: 85,
    sessions: 18,
    nextSession: "Wed, 11:00 · Lab 3",
    room: "Computer Lab 3",
  },
];

export const lecturerRoster = [
  { name: "Tolu Adeyemi", matric: "CSC/2023/0142", status: "Present", assurance: "Standard" },
  { name: "Amina Bello", matric: "CSC/2023/0081", status: "Verifying", assurance: "Pending" },
  { name: "Daniel Eze", matric: "CSC/2023/0104", status: "Needs review", assurance: "Pending" },
  { name: "Zainab Yusuf", matric: "CSC/2023/0189", status: "Present", assurance: "Enhanced" },
  { name: "Emeka Nwosu", matric: "CSC/2023/0118", status: "Present", assurance: "Standard" },
];

export const reviewItems = [
  { subject: "Daniel Eze · CSC/2023/0104", type: "Verification", reason: "Camera check unclear", received: "Today, 10:03", href: "/lecturer/review/attempt" },
  { subject: "CSC 401 · 3 students", type: "Pattern flag", reason: "Shared device + repeated co-marks", received: "Today, 02:10", href: "/lecturer/review/flag" },
  { subject: "Tolu Adeyemi · CSC/2023/0142", type: "Correction", reason: "Connection lost during CSC 403", received: "2 Dec, 09:12", href: "/lecturer/review/correction" },
  { subject: "Maryam Lawal · CSC/2023/0164", type: "Verification", reason: "Non-biometric confirmation", received: "Today, 10:04", href: "/lecturer/review/attempt" },
];

export const supportStudents = [
  { name: "Amina Bello", matric: "CSC/2023/0081", rate: "70%", sessions: "14 / 20", probability: "76%", factors: "Missed last 3 sessions; needs 9 of 10 remaining" },
  { name: "Samuel Ojo", matric: "CSC/2023/0176", rate: "65%", sessions: "13 / 20", probability: "83%", factors: "4-session absence streak; needs 10 of 10" },
  { name: "Grace Okon", matric: "CSC/2023/0072", rate: "75%", sessions: "15 / 20", probability: "62%", factors: "Recent rate declining; needs 8 of 10" },
];

export const attendanceTrend = [78, 84, 81, 86, 79, 82, 87, 85, 80, 84, 83, 87];
