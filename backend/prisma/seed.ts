import path from 'path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { LEAVES_DIR, RESUMES_DIR } from '../src/config/upload';
import { createSimplePdfFile } from '../src/utils/pdfGenerator';

const prisma = new PrismaClient();

const dateOffsetIso = (daysOffset: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
};

const toDateObj = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

async function main() {
  console.log('Seeding Vighnotech HRMS PostgreSQL database...');

  // 1. Seed default HR Admin user
  const passwordHash = await bcrypt.hash('Admin@123', 12);
  await prisma.user.upsert({
    where: { email: 'hr@vighnotech.com' },
    update: {},
    create: {
      fullName: 'Priya Sharma (HR Lead)',
      email: 'hr@vighnotech.com',
      passwordHash,
      role: 'HR_ADMIN',
    },
  });

  // 2. Seed Employees (idempotent via unique email)
  const employeeSeedData = [
    {
      employeeCode: 'VT-1001',
      fullName: 'Aarav Patel',
      email: 'aarav.patel@vighnotech.com',
      phone: '+91 98765 43210',
      position: 'Senior Full Stack Developer',
      department: 'Engineering',
      role: 'SENIOR' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2023-04-10'),
      experience: 6,
    },
    {
      employeeCode: 'VT-1002',
      fullName: 'Meera Nair',
      email: 'meera.nair@vighnotech.com',
      phone: '+91 98234 56789',
      position: 'UI/UX Design Lead',
      department: 'Design',
      role: 'TEAM_LEAD' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2022-09-15'),
      experience: 7,
    },
    {
      employeeCode: 'VT-1003',
      fullName: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@vighnotech.com',
      phone: '+91 97654 32109',
      position: 'Backend Engineer',
      department: 'Engineering',
      role: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2024-01-22'),
      experience: 3.5,
    },
    {
      employeeCode: 'VT-1004',
      fullName: 'Ananya Verma',
      email: 'ananya.verma@vighnotech.com',
      phone: '+91 99876 54321',
      position: 'Product Manager',
      department: 'Product',
      role: 'MANAGER' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2021-11-01'),
      experience: 8,
    },
    {
      employeeCode: 'VT-1005',
      fullName: 'Kabir Malhotra',
      email: 'kabir.malhotra@vighnotech.com',
      phone: '+91 98111 22334',
      position: 'Frontend Developer',
      department: 'Engineering',
      role: 'JUNIOR' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2025-02-03'),
      experience: 1.5,
    },
    {
      employeeCode: 'VT-1006',
      fullName: 'Sneha Kulkarni',
      email: 'sneha.kulkarni@vighnotech.com',
      phone: '+91 98450 67890',
      position: 'People Operations Specialist',
      department: 'Human Resources',
      role: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2023-08-14'),
      experience: 4,
    },
    {
      employeeCode: 'VT-1007',
      fullName: 'Vikram Singh',
      email: 'vikram.singh@vighnotech.com',
      phone: '+91 97001 44556',
      position: 'Growth Marketing Strategist',
      department: 'Marketing',
      role: 'SENIOR' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2023-01-09'),
      experience: 5.5,
    },
    {
      employeeCode: 'VT-1008',
      fullName: 'Diya Chatterjee',
      email: 'diya.chatterjee@vighnotech.com',
      phone: '+91 96321 77889',
      position: 'QA Automation Intern',
      department: 'Engineering',
      role: 'INTERN' as const,
      status: 'ACTIVE' as const,
      dateOfJoining: toDateObj('2026-06-01'),
      experience: 0.5,
    },
  ];

  const employees = [];
  for (const emp of employeeSeedData) {
    const saved = await prisma.employee.upsert({
      where: { email: emp.email },
      update: {},
      create: emp,
    });
    employees.push(saved);
  }

  // 3. Seed Candidates with real downloadable PDF resumes
  const candidateSeedData = [
    {
      fullName: 'Siddharth Rao',
      email: 'siddharth.rao@example.com',
      phone: '+91 98123 45670',
      position: 'Senior React Developer',
      department: 'Engineering',
      experience: 4.5,
      status: 'ONGOING' as const,
      notes: 'Strong TypeScript, React Query, and system design round cleared.',
      resumeFile: 'siddharth-rao-resume.pdf',
      resumeOriginalName: 'Siddharth_Rao_Resume.pdf',
      skills: 'React, TypeScript, Next.js, Tailwind CSS, PostgreSQL, Node.js',
    },
    {
      fullName: 'Neha Joshi',
      email: 'neha.joshi@example.com',
      phone: '+91 98456 78901',
      position: 'Product Designer',
      department: 'Design',
      experience: 3,
      status: 'SCHEDULED' as const,
      notes: 'Portfolio walkthrough scheduled for Thursday 3 PM.',
      resumeFile: 'neha-joshi-resume.pdf',
      resumeOriginalName: 'Neha_Joshi_Portfolio_Resume.pdf',
      skills: 'Figma, Design Systems, Prototyping, User Research, Accessibility',
    },
    {
      fullName: 'Arjun Menon',
      email: 'arjun.menon@example.com',
      phone: '+91 97321 65498',
      position: 'Node.js Backend Engineer',
      department: 'Engineering',
      experience: 5,
      status: 'NEW' as const,
      notes: 'Experienced with PostgreSQL tuning, Prisma, and microservices.',
      resumeFile: 'arjun-menon-resume.pdf',
      resumeOriginalName: 'Arjun_Menon_Backend_Resume.pdf',
      skills: 'Node.js, Express, PostgreSQL, Prisma, Docker, Redis, AWS',
    },
    {
      fullName: 'Ritika Kapoor',
      email: 'ritika.kapoor@example.com',
      phone: '+91 99102 33445',
      position: 'HR Coordinator',
      department: 'Human Resources',
      experience: 2,
      status: 'ONGOING' as const,
      notes: 'Great communication and onboarding workflow experience.',
      resumeFile: 'ritika-kapoor-resume.pdf',
      resumeOriginalName: 'Ritika_Kapoor_HR_Resume.pdf',
      skills: 'Talent Acquisition, Payroll Ops, Onboarding, HRMS Administration',
    },
    {
      fullName: 'Devansh Gupta',
      email: 'devansh.gupta@example.com',
      phone: '+91 98990 11223',
      position: 'Frontend Intern',
      department: 'Engineering',
      experience: 0.5,
      status: 'NEW' as const,
      notes: 'Final year CS student with strong open-source portfolio.',
      resumeFile: 'devansh-gupta-resume.pdf',
      resumeOriginalName: 'Devansh_Gupta_Intern_CV.pdf',
      skills: 'JavaScript, React, HTML5, CSS3, Git, REST APIs',
    },
    {
      fullName: 'Tanvi Kulkarni',
      email: 'tanvi.kulkarni@example.com',
      phone: '+91 97600 88991',
      position: 'Performance Marketing Lead',
      department: 'Marketing',
      experience: 6,
      status: 'REJECTED' as const,
      notes: 'Compensation expectations outside current band.',
      resumeFile: 'tanvi-kulkarni-resume.pdf',
      resumeOriginalName: 'Tanvi_Kulkarni_Resume.pdf',
      skills: 'Paid Acquisition, Analytics, SEO, CRM Lifecycle Campaigns',
    },
  ];

  for (const cand of candidateSeedData) {
    const pdfFullPath = path.join(RESUMES_DIR, cand.resumeFile);
    createSimplePdfFile(pdfFullPath, `Resume - ${cand.fullName}`, [
      `Target Role: ${cand.position} (${cand.department})`,
      `Email: ${cand.email}  |  Phone: ${cand.phone}`,
      `Total Experience: ${cand.experience} years`,
      `Core Skills: ${cand.skills}`,
      '',
      'Summary:',
      cand.notes,
      '',
      'Generated sample resume PDF for Vighnotech HRMS verification.',
    ]);

    const existingEmployee = await prisma.employee.findUnique({ where: { email: cand.email } });
    if (!existingEmployee) {
      await prisma.candidate.upsert({
        where: { email: cand.email },
        update: {},
        create: {
          fullName: cand.fullName,
          email: cand.email,
          phone: cand.phone,
          position: cand.position,
          department: cand.department,
          experience: cand.experience,
          status: cand.status,
          notes: cand.notes,
          resumePath: cand.resumeFile,
          resumeOriginalName: cand.resumeOriginalName,
        },
      });
    }
  }

  // 4. Seed Today's Attendance records
  const todayIso = dateOffsetIso(0);
  const todayDate = toDateObj(todayIso);

  const attendanceSeed = [
    {
      empIndex: 0,
      status: 'PRESENT' as const,
      task: 'Finalize PostgreSQL query optimization and JWT auth middleware',
      checkInTime: '09:15 AM',
    },
    {
      empIndex: 1,
      status: 'WORK_FROM_HOME' as const,
      task: 'Review responsive HRMS Figma components & mobile drawer specs',
      checkInTime: '09:30 AM',
    },
    {
      empIndex: 2,
      status: 'PRESENT' as const,
      task: 'Build leave calendar aggregation API and unit tests',
      checkInTime: '09:42 AM',
    },
    {
      empIndex: 3,
      status: 'PRESENT' as const,
      task: 'Q4 roadmap sprint planning and stakeholder demo prep',
      checkInTime: '09:05 AM',
    },
    {
      empIndex: 4,
      status: 'MEDICAL_LEAVE' as const,
      task: 'Out on approved medical leave - handover completed with Aarav',
      checkInTime: '',
    },
    {
      empIndex: 5,
      status: 'PRESENT' as const,
      task: 'Coordinate candidate technical panels & onboarding kit dispatch',
      checkInTime: '09:20 AM',
    },
    {
      empIndex: 6,
      status: 'HALF_DAY' as const,
      task: 'Publish Q4 hiring campaign metrics and LinkedIn creatives',
      checkInTime: '09:50 AM',
    },
    {
      empIndex: 7,
      status: 'ABSENT' as const,
      task: 'Pending attendance confirmation for end-to-end test suite',
      checkInTime: '',
    },
  ];

  for (const item of attendanceSeed) {
    const emp = employees[item.empIndex];
    if (!emp) continue;
    await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: emp.id,
          date: todayDate,
        },
      },
      update: {},
      create: {
        employeeId: emp.id,
        date: todayDate,
        status: item.status,
        task: item.task,
        checkInTime: item.checkInTime || null,
      },
    });
  }

  // 5. Seed Leave Requests (only if none exist yet to keep seed idempotent)
  const existingLeavesCount = await prisma.leaveRequest.count();
  if (existingLeavesCount === 0) {
    const leaveDocs = [
      {
        file: 'kabir-medical-certificate.pdf',
        original: 'Kabir_Malhotra_Medical_Certificate.pdf',
        title: 'Medical Leave Certificate - Kabir Malhotra',
        lines: [
          'Employee: Kabir Malhotra (VT-1005)',
          'Department: Engineering',
          'Diagnosis: Seasonal Viral Fever - 2 days bed rest advised.',
          'Issued by: City Care Clinic, Verified Document.',
        ],
      },
      {
        file: 'vikram-travel-leave-doc.pdf',
        original: 'Vikram_Singh_Leave_Request.pdf',
        title: 'Annual Leave Supporting Document - Vikram Singh',
        lines: [
          'Employee: Vikram Singh (VT-1007)',
          'Department: Marketing',
          'Reason: Family wedding travel & pre-approved handover checklist.',
        ],
      },
      {
        file: 'meera-annual-leave-plan.pdf',
        original: 'Meera_Nair_Handover_Doc.pdf',
        title: 'Leave Handover Document - Meera Nair',
        lines: [
          'Employee: Meera Nair (VT-1002)',
          'Department: Design',
          'Backup Contact: Aarav Patel for design review sign-offs.',
        ],
      },
    ];

    for (const doc of leaveDocs) {
      createSimplePdfFile(path.join(LEAVES_DIR, doc.file), doc.title, doc.lines);
    }

    await prisma.leaveRequest.createMany({
      data: [
        {
          // APPROVED covering TODAY so "Today" button immediately shows approved leave!
          employeeId: employees[4].id, // Kabir Malhotra
          leaveType: 'SICK',
          startDate: toDateObj(dateOffsetIso(0)),
          endDate: toDateObj(dateOffsetIso(1)),
          reason: 'Recovering from seasonal fever; doctor advised 2 days rest.',
          status: 'APPROVED',
          documentPath: leaveDocs[0].file,
          documentOriginalName: leaveDocs[0].original,
          documentMimeType: 'application/pdf',
          reviewedAt: new Date(),
        },
        {
          // Second APPROVED covering TODAY
          employeeId: employees[6].id, // Vikram Singh
          leaveType: 'CASUAL',
          startDate: toDateObj(dateOffsetIso(-1)),
          endDate: toDateObj(dateOffsetIso(0)),
          reason: 'Family ceremony out of town (pre-approved).',
          status: 'APPROVED',
          documentPath: leaveDocs[1].file,
          documentOriginalName: leaveDocs[1].original,
          documentMimeType: 'application/pdf',
          reviewedAt: new Date(),
        },
        {
          // APPROVED later this week/month
          employeeId: employees[1].id, // Meera Nair
          leaveType: 'ANNUAL',
          startDate: toDateObj(dateOffsetIso(3)),
          endDate: toDateObj(dateOffsetIso(5)),
          reason: 'Planned annual family vacation with handover completed.',
          status: 'APPROVED',
          documentPath: leaveDocs[2].file,
          documentOriginalName: leaveDocs[2].original,
          documentMimeType: 'application/pdf',
          reviewedAt: new Date(),
        },
        {
          // PENDING leave (should NOT appear on Approved Leaves Calendar until approved!)
          employeeId: employees[2].id, // Rohan Deshmukh
          leaveType: 'CASUAL',
          startDate: toDateObj(dateOffsetIso(2)),
          endDate: toDateObj(dateOffsetIso(2)),
          reason: 'Personal administrative appointment at bank and passport office.',
          status: 'PENDING',
        },
        {
          // PENDING leave
          employeeId: employees[5].id, // Sneha Kulkarni
          leaveType: 'SICK',
          startDate: toDateObj(dateOffsetIso(4)),
          endDate: toDateObj(dateOffsetIso(5)),
          reason: 'Scheduled dental procedure and recovery day.',
          status: 'PENDING',
        },
        {
          // REJECTED leave (should NOT appear on Approved Leaves Calendar!)
          employeeId: employees[0].id, // Aarav Patel
          leaveType: 'UNPAID',
          startDate: toDateObj(dateOffsetIso(6)),
          endDate: toDateObj(dateOffsetIso(7)),
          reason: 'Requested dates overlap with major production release window.',
          status: 'REJECTED',
          reviewedAt: new Date(),
        },
      ],
    });
  }

  console.log('Seed completed successfully!');
  console.log('Default HR Login -> Email: hr@vighnotech.com | Password: Admin@123');
}

main()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
