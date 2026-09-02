// TUMCREATE Progress — Supabase Database Seeder (Prisma ORM)
// Aligned with PRD v7.0 (Simplified Single-Project Workspace)

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INITIAL_USERS = [
  {
    id: 'user_1',
    name: 'Prof. Dr. Markus Bauer',
    email: 'markus.bauer@tum-create.edu.sg',
    role: 'pi',
    isAdministrator: true,
    availabilityStatus: 'active',
    availabilityNote: 'In office (CREATE Tower, Level 10)',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    title: 'Principal Investigator & Project Director',
    institutionalId: 'TUM-PI-001',
  },
  {
    id: 'user_2',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@tum-create.edu.sg',
    role: 'research_fellow',
    isAdministrator: false,
    availabilityStatus: 'active',
    availabilityNote: 'Conducting hardware trials in Lab B',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    title: 'Senior Research Fellow (Embedded Systems)',
    institutionalId: 'TUM-RF-042',
  },
  {
    id: 'user_3',
    name: 'Chen Wei',
    email: 'chen.wei@tum-create.edu.sg',
    role: 'research_engineer',
    isAdministrator: false,
    availabilityStatus: 'active',
    availabilityNote: 'Focusing on Cloud Telemetry API',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    title: 'Lead Software & Systems Engineer',
    institutionalId: 'TUM-RE-088',
  },
  {
    id: 'user_4',
    name: 'Aisha Al-Mansoor',
    email: 'aisha.mansoor@tum-create.edu.sg',
    role: 'research_fellow',
    isAdministrator: false,
    availabilityStatus: 'vacation',
    availabilityNote: 'Attending IEEE ITSC Conference (Returning next Monday)',
    returnDate: '2026-09-08',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    title: 'Research Fellow (Computer Vision & Perception)',
    institutionalId: 'TUM-RF-055',
  },
  {
    id: 'user_5',
    name: 'Marcus Tan',
    email: 'marcus.tan@tum-create.edu.sg',
    role: 'research_assistant',
    isAdministrator: false,
    availabilityStatus: 'active',
    availabilityNote: 'Benchmarking edge inferencing on Jetson Orin',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    title: 'Graduate Research Assistant',
    institutionalId: 'TUM-RA-019',
  },
];

const INITIAL_WORKING_AREAS = [
  {
    id: 'wa_1',
    name: 'Hardware & Embedded',
    isActive: true,
    displayOrder: 1,
    description: 'Sensor rigs, edge compute boards, battery telemetry',
  },
  {
    id: 'wa_2',
    name: 'Cloud & Infrastructure',
    isActive: true,
    displayOrder: 2,
    description: 'API gateways, data streaming pipelines, time-series DB',
  },
  {
    id: 'wa_3',
    name: 'ML & Perception',
    isActive: true,
    displayOrder: 3,
    description: 'Object detection models, occupancy estimation, calibration',
  },
  {
    id: 'wa_4',
    name: 'Safety & Standards',
    isActive: true,
    displayOrder: 4,
    description: 'ISO 26262 compliance, fault isolation, thermal failsafes',
  },
  {
    id: 'wa_5',
    name: 'Fleet Telemetry',
    isActive: true,
    displayOrder: 5,
    description: 'Real-time shuttle health metrics and charging state',
  },
];

const INITIAL_ACTIONS = [
  {
    id: 'act_1',
    title: 'Flash and benchmark firmware build v2.4 on Jetson Orin Nano',
    notes: 'Confirm CAN bus communication is stable at 500kbps under heavy inference load.',
    ownerId: 'user_2',
    workingAreaId: 'wa_1',
    priority: 'urgent',
    status: 'in_progress',
    dueDate: '2026-09-04',
    createdBy: 'user_1',
  },
  {
    id: 'act_2',
    title: 'Deploy rate-limiting middleware for fleet telemetry ingress endpoint',
    notes: 'Target throughput: 1,200 requests/sec with Redis token bucket algorithm.',
    ownerId: 'user_3',
    workingAreaId: 'wa_2',
    priority: 'high',
    status: 'todo',
    dueDate: '2026-09-06',
    createdBy: 'user_1',
  },
  {
    id: 'act_3',
    title: 'Calibrate multi-camera stereo baseline on Test Rig Alpha',
    notes: 'Awaiting replacement 6mm lenses from optics supplier before concluding calibration matrix.',
    ownerId: 'user_4',
    workingAreaId: 'wa_3',
    priority: 'high',
    status: 'blocked',
    dueDate: '2026-09-03',
    createdBy: 'user_1',
  },
  {
    id: 'act_4',
    title: 'Prepare thermal dissipation stress test documentation for Safety Audit',
    notes: 'Compile heat sink thermal camera captures across 45C ambient chamber runs.',
    ownerId: 'user_5',
    workingAreaId: 'wa_4',
    priority: 'medium',
    status: 'in_progress',
    dueDate: '2026-09-08',
    createdBy: 'user_2',
  },
  {
    id: 'act_5',
    title: 'Draft quarterly progress summary deck for Land Transport Authority (LTA)',
    notes: 'Highlight milestone completion rate and autonomous shuttle pilot schedule.',
    ownerId: 'user_1',
    workingAreaId: 'wa_5',
    priority: 'urgent',
    status: 'in_progress',
    dueDate: '2026-09-05',
    createdBy: 'user_1',
  },
  {
    id: 'act_6',
    title: 'Configure Prometheus alerting rules for MQTT broker packet drops',
    notes: 'Trigger alert whenever MQTT message drop rate exceeds 0.05% over 5-minute rolling window.',
    ownerId: 'user_3',
    workingAreaId: 'wa_2',
    priority: 'medium',
    status: 'completed',
    dueDate: '2026-08-30',
    createdBy: 'user_1',
  },
];

const INITIAL_KPIS = [
  {
    id: 'kpi_1',
    name: 'Autonomous Shuttle Telemetry Ingress Latency < 100ms',
    description: 'Ensure end-to-end telemetry message propagation from on-vehicle edge sensors to cloud dashboard.',
    targetOutcome: 'p99 latency under 100ms at 1,000 req/sec',
    unit: 'ms',
    ownerId: 'user_3',
    status: 'on_track',
    createdBy: 'user_1',
  },
  {
    id: 'kpi_2',
    name: 'Multi-Sensor Perception 3D Detection Accuracy >= 92%',
    description: 'Verify pedestrian and cyclist detection across daylight, heavy rain, and dusk conditions in Singapore.',
    targetOutcome: '92% mAP on Singapore Urban Dataset',
    unit: '%',
    ownerId: 'user_4',
    status: 'on_track',
    createdBy: 'user_1',
  },
  {
    id: 'kpi_3',
    name: 'ASIL-D Level Fault Isolation & Thermal Runaway Mitigation',
    description: 'Validate hardware shutdown mechanisms under battery pack temperature spikes exceeding 65°C.',
    targetOutcome: 'ISO 26262 Stage 2 Safety Certification Pass',
    unit: 'Audit Pass',
    ownerId: 'user_2',
    status: 'at_risk',
    createdBy: 'user_1',
  },
];

const INITIAL_MILESTONES = [
  {
    id: 'ms_1',
    kpiId: 'kpi_1',
    name: 'Benchmarked Kafka Ingestion Buffer under Synthetic Load',
    description: 'Simulated 50 connected shuttle sensor streams producing 2,000 msg/sec.',
    workingAreaId: 'wa_2',
    ownerId: 'user_3',
    targetDate: '2026-07-31',
    status: 'completed',
    createdBy: 'user_1',
  },
  {
    id: 'ms_2',
    kpiId: 'kpi_1',
    name: 'MQTT-SN Edge Gateway Protobuf Serialization Implementation',
    description: 'Reduced payload byte size by 68% compared to plain JSON payloads.',
    workingAreaId: 'wa_2',
    ownerId: 'user_3',
    targetDate: '2026-08-15',
    status: 'completed',
    createdBy: 'user_1',
  },
  {
    id: 'ms_3',
    kpiId: 'kpi_1',
    name: 'Global Time-Synchronization & Chrony NTP Edge Deployment',
    description: 'Align edge sensor timestamps within 2ms clock skew across fleet nodes.',
    workingAreaId: 'wa_2',
    ownerId: 'user_3',
    targetDate: '2026-09-15',
    status: 'in_progress',
    createdBy: 'user_1',
  },
  {
    id: 'ms_4',
    kpiId: 'kpi_1',
    name: 'Full Fleet Live Ingress Stress Test at NTU Campus Pilot',
    description: 'Live field deployment tracking 6 operational shuttles concurrently.',
    workingAreaId: 'wa_5',
    ownerId: 'user_3',
    targetDate: '2026-10-30',
    status: 'upcoming',
    createdBy: 'user_1',
  },
  {
    id: 'ms_5',
    kpiId: 'kpi_2',
    name: 'Rain Filter Synthetic Data Augmentation Pipeline',
    description: 'Trained model on 12,000 augmented tropical downpour frames.',
    workingAreaId: 'wa_3',
    ownerId: 'user_4',
    targetDate: '2026-08-20',
    status: 'completed',
    createdBy: 'user_1',
  },
  {
    id: 'ms_6',
    kpiId: 'kpi_2',
    name: 'TensorRT INT8 Quantization on Jetson Orin Platform',
    description: 'Maintain > 30 FPS throughput with < 1.2% precision drop.',
    workingAreaId: 'wa_1',
    ownerId: 'user_5',
    targetDate: '2026-09-20',
    status: 'in_progress',
    createdBy: 'user_1',
  },
  {
    id: 'ms_7',
    kpiId: 'kpi_2',
    name: 'Dual LiDAR Point-Cloud Spatial Alignment Calibration',
    description: 'Extrinsic calibration routine between 128-beam top LiDAR and front solid-state LiDAR.',
    workingAreaId: 'wa_3',
    ownerId: 'user_4',
    targetDate: '2026-10-15',
    status: 'blocked',
    createdBy: 'user_1',
  },
  {
    id: 'ms_8',
    kpiId: 'kpi_3',
    name: 'Isolated CAN Transceiver Fault Injection Testing',
    description: 'Injected bus-off conditions and validated automatic 50ms bus reset.',
    workingAreaId: 'wa_1',
    ownerId: 'user_2',
    targetDate: '2026-08-25',
    status: 'completed',
    createdBy: 'user_1',
  },
  {
    id: 'ms_9',
    kpiId: 'kpi_3',
    name: 'Emergency Thermal Cut-off Pyro-fuse Hardware Integration',
    description: 'Hardware trip circuit validated in environmental chamber.',
    workingAreaId: 'wa_4',
    ownerId: 'user_2',
    targetDate: '2026-09-28',
    status: 'in_progress',
    createdBy: 'user_1',
  },
  {
    id: 'ms_10',
    kpiId: 'kpi_3',
    name: 'Third-Party TÜV SÜD Functional Safety Pre-Assessment',
    description: 'Formal documentation review and test rig audit.',
    workingAreaId: 'wa_4',
    ownerId: 'user_1',
    targetDate: '2026-11-15',
    status: 'upcoming',
    createdBy: 'user_1',
  },
];

const INITIAL_CALENDAR_CATEGORIES = [
  { id: 'cat_1', name: 'Project Milestone / Review', colour: '#2563EB', isActive: true, createdBy: 'user_1' },
  { id: 'cat_2', name: 'Technical Demo & Field Test', colour: '#16A34A', isActive: true, createdBy: 'user_1' },
  { id: 'cat_3', name: 'Stakeholder / LTA Briefing', colour: '#9333EA', isActive: true, createdBy: 'user_1' },
  { id: 'cat_4', name: 'Hardware Lab Maintenance', colour: '#D97706', isActive: true, createdBy: 'user_1' },
  { id: 'cat_5', name: 'Safety & Compliance Audit', colour: '#DC2626', isActive: true, createdBy: 'user_1' },
];

const INITIAL_CALENDAR_EVENTS = [
  {
    id: 'evt_1',
    title: 'Sprint Demo & Architecture Review — Ingress v2',
    categoryId: 'cat_1',
    startAt: '2026-09-04T10:00:00Z',
    endAt: '2026-09-04T11:30:00Z',
    allDay: false,
    location: 'CREATE Tower Level 10, Seminar Room B',
    meetingUrl: 'https://tum-conf.zoom.us/j/9843210456',
    description: 'Demonstrating protobuf serialization benchmarks and MQTT broker failover testing.',
    participantIds: ['user_1', 'user_2', 'user_3', 'user_4', 'user_5'],
    createdBy: 'user_1',
  },
  {
    id: 'evt_2',
    title: 'NTU Campus Shuttle Field Pilot Dry-Run',
    categoryId: 'cat_2',
    startAt: '2026-09-08T09:00:00Z',
    endAt: '2026-09-08T16:00:00Z',
    allDay: false,
    location: 'NTU North Spine Bus Loop',
    description: 'Full live test with sensor calibration rig and real-time telemetry streaming.',
    participantIds: ['user_1', 'user_2', 'user_3', 'user_5'],
    createdBy: 'user_1',
  },
  {
    id: 'evt_3',
    title: 'Quarterly Progress Meeting with Singapore LTA',
    categoryId: 'cat_3',
    startAt: '2026-09-12T14:00:00Z',
    endAt: '2026-09-12T15:30:00Z',
    allDay: false,
    location: 'LTA Headquarters, Hampshire Road',
    description: 'Presenting KPI outcome metrics and safety test results for phase 2 permit.',
    participantIds: ['user_1', 'user_2'],
    createdBy: 'user_1',
  },
  {
    id: 'evt_4',
    title: 'Safety Interlock & Pyro-fuse Lab Inspection',
    categoryId: 'cat_5',
    startAt: '2026-09-16T11:00:00Z',
    endAt: '2026-09-16T12:30:00Z',
    allDay: false,
    location: 'CREATE Tower Environmental Chamber Lab',
    description: 'Testing high-voltage isolation under simulated thermal runaway triggers.',
    participantIds: ['user_1', 'user_2', 'user_5'],
    createdBy: 'user_2',
  },
];

const INITIAL_QUESTIONS = [
  {
    id: 'q_1',
    title: 'What is the approved baud rate for CAN-FD transceivers on the Orin carrier board?',
    details: 'We are observing occasional frame error flags when switching from 500kbps arbitration phase to 2Mbps data phase. Do we have 120-ohm termination on both ends of the test harness?',
    askerId: 'user_5',
    workingAreaId: 'wa_1',
    actionId: 'act_1',
    milestoneId: 'ms_6',
    priority: 'high',
    status: 'answered',
    acceptedAnswerId: 'ans_1',
  },
  {
    id: 'q_2',
    title: 'Replacement 6mm wide-angle lenses delayed in customs — alternative supplier options?',
    details: 'The optics vendor shipment is held up in customs until Sept 10. Does any lab in CREATE have compatible M12 mount 6mm lenses for Test Rig Alpha calibration?',
    askerId: 'user_4',
    workingAreaId: 'wa_3',
    actionId: 'act_3',
    priority: 'urgent',
    status: 'open',
  },
  {
    id: 'q_3',
    title: 'Should time-series data retention be set to 90 days or 180 days for LTA compliance?',
    details: 'According to the revised TR68 autonomous vehicle technical reference, raw CAN logs need to be archived for at least 180 days. Should we provision secondary cold storage in AWS S3 Glacier?',
    askerId: 'user_3',
    workingAreaId: 'wa_2',
    actionId: 'act_2',
    priority: 'medium',
    status: 'in_discussion',
  },
];

const INITIAL_QUESTION_ANSWERS = [
  {
    id: 'ans_1',
    questionId: 'q_1',
    authorId: 'user_2',
    body: 'We have standard 120-ohm split termination on the carrier board, but please verify jumper J14 is bridged on your test bench harness to activate the end-of-line resistor.',
    isAccepted: true,
  },
  {
    id: 'ans_2',
    questionId: 'q_3',
    authorId: 'user_1',
    body: 'Yes, provision S3 Glacier lifecycle rules to move raw packets after 30 days to cold archive for 180 days total retention.',
    isAccepted: false,
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif_1',
    recipientId: 'user_1',
    type: 'question_asked',
    title: 'New Blocker Question: Optics shipment delay',
    body: 'Aisha Al-Mansoor flagged an urgent blocker regarding 6mm replacement lenses for calibration.',
    targetType: 'question',
    targetId: 'q_2',
    isRead: false,
  },
  {
    id: 'notif_2',
    recipientId: 'user_2',
    type: 'action_assigned',
    title: 'Assigned Action: Flash and benchmark firmware v2.4',
    body: 'Prof. Dr. Markus Bauer assigned you an urgent action on Jetson Orin Nano firmware.',
    targetType: 'action',
    targetId: 'act_1',
    isRead: false,
  },
];

const INITIAL_AUDIT_LOGS = [
  {
    id: 'log_1',
    actorId: 'user_1',
    action: 'created_kpi',
    targetType: 'kpi',
    targetId: 'kpi_1',
    details: 'Created KPI: Autonomous Shuttle Telemetry Ingress Latency < 100ms',
  },
  {
    id: 'log_2',
    actorId: 'user_3',
    action: 'completed_milestone',
    targetType: 'milestone',
    targetId: 'ms_1',
    details: 'Completed milestone: Benchmarked Kafka Ingestion Buffer under Synthetic Load',
  },
  {
    id: 'log_3',
    actorId: 'user_2',
    action: 'answered_question',
    targetType: 'question',
    targetId: 'q_1',
    details: 'Answered question regarding CAN-FD transceiver termination resistors',
  },
];

async function main() {
  console.log('🌱 Starting TUMCREATE Progress PRD v7 database seed...');

  // 1. Clear existing PRD v7 data in reverse dependency order
  console.log('🧹 Cleaning old records...');
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.questionAnswer.deleteMany({});
  await prisma.question.deleteMany({});
  await prisma.calendarEvent.deleteMany({});
  await prisma.calendarCategory.deleteMany({});
  await prisma.milestone.deleteMany({});
  await prisma.kPI.deleteMany({});
  await prisma.actionItem.deleteMany({});
  await prisma.workingArea.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Insert Users
  console.log('👤 Seeding Users...');
  for (const u of INITIAL_USERS) {
    await prisma.user.create({ data: u });
  }

  // 3. Insert Working Areas
  console.log('🏷️ Seeding Working Areas...');
  for (const wa of INITIAL_WORKING_AREAS) {
    await prisma.workingArea.create({ data: wa });
  }

  // 4. Insert Action Items
  console.log('📋 Seeding Action Items...');
  for (const act of INITIAL_ACTIONS) {
    await prisma.actionItem.create({ data: act });
  }

  // 5. Insert KPIs
  console.log('🎯 Seeding KPIs...');
  for (const kpi of INITIAL_KPIS) {
    await prisma.kPI.create({ data: kpi });
  }

  // 6. Insert Milestones
  console.log('🚩 Seeding Milestones...');
  for (const ms of INITIAL_MILESTONES) {
    await prisma.milestone.create({ data: ms });
  }

  // 7. Insert Calendar Categories & Events
  console.log('📅 Seeding Calendar Categories & Events...');
  for (const cat of INITIAL_CALENDAR_CATEGORIES) {
    await prisma.calendarCategory.create({ data: cat });
  }
  for (const evt of INITIAL_CALENDAR_EVENTS) {
    await prisma.calendarEvent.create({ data: evt });
  }

  // 8. Insert Questions & Answers
  console.log('❓ Seeding Questions & Answers...');
  for (const q of INITIAL_QUESTIONS) {
    await prisma.question.create({ data: q });
  }
  for (const ans of INITIAL_QUESTION_ANSWERS) {
    await prisma.questionAnswer.create({ data: ans });
  }

  // 9. Insert Notifications & Audit Logs
  console.log('🔔 Seeding Notifications & Audit Logs...');
  for (const notif of INITIAL_NOTIFICATIONS) {
    await prisma.notification.create({ data: notif });
  }
  for (const log of INITIAL_AUDIT_LOGS) {
    await prisma.auditLog.create({ data: log });
  }

  console.log('✅ PRD v7 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
