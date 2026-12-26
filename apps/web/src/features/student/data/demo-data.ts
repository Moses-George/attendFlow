export type StudentCourse = {
  slug: string;
  code: string;
  title: string;
  lecturer: string;
  sessionsAttended: number;
  sessionsTotal: number;
  minimum: number;
  nextClass: string;
  room: string;
};

export type AttendanceRecord = {
  courseCode: string;
  courseName: string;
  session: string;
  date: string;
  time: string;
  status: "Present" | "Absent" | "Pending";
  assurance: string;
};

export const demoCourses: StudentCourse[] = [
  {
    slug: "csc-401",
    code: "CSC 401",
    title: "Artificial Intelligence",
    lecturer: "Dr. Chidi Okafor",
    sessionsAttended: 18,
    sessionsTotal: 20,
    minimum: 75,
    nextClass: "Today, 10:00–12:00",
    room: "Lecture Theatre 2",
  },
  {
    slug: "csc-403",
    code: "CSC 403",
    title: "Computer Networks",
    lecturer: "Dr. Ngozi Nnamdi",
    sessionsAttended: 14,
    sessionsTotal: 20,
    minimum: 75,
    nextClass: "Tuesday, 09:00",
    room: "Lecture Theatre 1",
  },
  {
    slug: "mth-301",
    code: "MTH 301",
    title: "Numerical Analysis",
    lecturer: "Prof. Amina Yusuf",
    sessionsAttended: 17,
    sessionsTotal: 20,
    minimum: 75,
    nextClass: "Wednesday, 12:00",
    room: "Tutorial Room 5",
  },
  {
    slug: "csc-405",
    code: "CSC 405",
    title: "Machine Learning",
    lecturer: "Dr. Chidi Okafor",
    sessionsAttended: 16,
    sessionsTotal: 20,
    minimum: 75,
    nextClass: "Thursday, 14:00",
    room: "Computer Lab 3",
  },
];

export const demoAttendance: AttendanceRecord[] = [
  {
    courseCode: "CSC 401",
    courseName: "Artificial Intelligence",
    session: "Lecture 21 · Neural networks",
    date: "07 Dec",
    time: "10:02",
    status: "Present",
    assurance: "Standard",
  },
  {
    courseCode: "CSC 403",
    courseName: "Computer Networks",
    session: "Lecture 18 · Routing",
    date: "06 Dec",
    time: "09:04",
    status: "Absent",
    assurance: "Correction pending",
  },
  {
    courseCode: "MTH 301",
    courseName: "Numerical Analysis",
    session: "Lecture 16 · Interpolation",
    date: "05 Dec",
    time: "11:01",
    status: "Present",
    assurance: "Enhanced",
  },
  {
    courseCode: "CSC 401",
    courseName: "Artificial Intelligence",
    session: "Lecture 20 · Search strategies",
    date: "03 Dec",
    time: "10:03",
    status: "Present",
    assurance: "Enhanced",
  },
];

export const demoLiveClass = {
  courseSlug: "csc-401",
  courseCode: "CSC 401",
  courseTitle: "Artificial Intelligence",
  lecture: "Lecture 21 · LT 2",
  closesIn: "04:32",
  startsAt: "Today · 10:00–12:00",
  room: "Lecture Theatre 2",
  lecturer: "Dr. Chidi Okafor",
};

export function attendancePercentage(course: StudentCourse) {
  return Math.round((course.sessionsAttended / course.sessionsTotal) * 100);
}

export const overallAttendance = {
  attended: 65,
  total: 80,
  percentage: 81.3,
};
