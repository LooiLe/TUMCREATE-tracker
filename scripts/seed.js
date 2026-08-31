// TUMCREATE Progress — Supabase Database Seeder (Prisma ORM)
// Seeds initial users, projects, memberships, milestones, KPIs, folders, documents, updates, signals, audit logs.

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INITIAL_USERS = [
  {
    id: 'user-1',
    name: 'Dr. Markus Weber',
    email: 'markus.weber@tum-create.edu.sg',
    institutionalId: 'TUM-2041',
    role: 'pi',
    title: 'Principal Investigator — Battery Systems',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    bio: 'Leading battery chemistry degradation research, thermal management models, and fast-charging grid interconnects with 12+ years in electrochemistry.',
    skills: ['Lithium-Ion Degradation', 'Thermal Modeling', 'COMSOL Multiphysics', 'Battery Management Systems (BMS)', 'State of Health (SOH)'],
    location: 'CREATE Tower, Level 10, Lab B-04',
  },
  {
    id: 'user-2',
    name: 'Alice Chen',
    email: 'alice.chen@tum-create.edu.sg',
    institutionalId: 'TUM-5120',
    role: 'research_fellow',
    title: 'Research Fellow — Thermal Modeling',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    bio: 'Specializing in finite element analysis, computational fluid dynamics for micro-channel battery cooling, and embedded temperature sensor arrays.',
    skills: ['FEA / CFD Simulation', 'PyTorch Physics-Informed ML', 'ANSYS Fluent', 'Thermal Imaging', 'Embedded C/C++'],
    location: 'CREATE Tower, Level 10, Desk 10-14',
  },
  {
    id: 'user-3',
    name: 'Dr. Priyanshu Sharma',
    email: 'priyanshu.sharma@tum-create.edu.sg',
    institutionalId: 'TUM-1088',
    role: 'pi',
    title: 'Principal Investigator — Fleet AI & Autonomous Systems',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    bio: 'Directing autonomous fleet dispatch algorithms, multi-agent reinforcement learning for traffic coordination, and urban transit simulation.',
    skills: ['Fleet Dispatch Optimization', 'Multi-Agent Reinforcement Learning', 'SUMO Simulation', 'Autonomous Vehicles', 'Python/Rust'],
    location: 'CREATE Tower, Level 11, Office 11-02',
  },
  {
    id: 'user-4',
    name: 'Benjamin Koh',
    email: 'benjamin.koh@tum-create.edu.sg',
    institutionalId: 'TUM-8832',
    role: 'research_engineer',
    title: 'Robotics Software Engineer',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    bio: 'Working on LiDAR point cloud registration, Kalman filter trajectory tracking, and ROS2 micro-service architecture for robotic shuttles.',
    skills: ['ROS 2 Humble', 'PointNet / 3D Vision', 'C++ 20', 'LiDAR SLAM', 'Cartographer'],
    location: 'CREATE Tower, Level 11, Robotics Bay',
  },
  {
    id: 'user-5',
    name: 'Elena Rostova',
    email: 'elena.rostova@tum-create.edu.sg',
    institutionalId: 'TUM-3391',
    role: 'intern',
    title: 'Research Intern — FPGA & Embedded Systems',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    bio: 'Designing custom bitstreams, systolic array matrix multipliers, and high-throughput PCIe interfaces for edge neural network acceleration.',
    skills: ['SystemVerilog / VHDL', 'Xilinx Vivado / Vitis', 'AXI-Stream Bus', 'FPGA Timing Closure', 'Fixed-Point Quantization'],
    location: 'CREATE Tower, Level 10, Hardware Lab A',
  },
  {
    id: 'user-6',
    name: 'Prof. Dr. Sarah Lim',
    email: 'sarah.lim@tum-create.edu.sg',
    institutionalId: 'TUM-0001',
    role: 'admin',
    title: 'Director of Research Operations & Systems Admin',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    bio: 'Overseeing TUMCREATE research strategy, cross-institutional collaborations with TUM, NTU, and NUS, and institutional data governance.',
    skills: ['Research Portfolio Management', 'Governance & Compliance', 'Grant Allocation', 'Strategic Partnerships', 'Systems Administration'],
    location: 'CREATE Tower, Level 11, Executive Suite 11-01',
  },
];

const INITIAL_PROJECTS = [
  {
    id: 'proj-1',
    name: 'Next-Gen Battery Degradation Modeling',
    description: 'Physics-informed machine learning models to forecast lithium-ion battery state-of-health under tropical ambient temperatures.',
    leadId: 'user-1',
    memberIds: ['user-1', 'user-2', 'user-5'],
    status: 'on_track',
    startDate: new Date('2026-01-15'),
    targetEndDate: new Date('2026-12-31'),
  },
  {
    id: 'proj-2',
    name: 'Autonomous Shuttle Fleet Dispatch AI',
    description: 'Dynamic real-time routing and demand-responsive dispatch algorithms for autonomous electric micro-shuttles.',
    leadId: 'user-3',
    memberIds: ['user-3', 'user-4'],
    status: 'at_risk',
    startDate: new Date('2026-02-01'),
    targetEndDate: new Date('2027-03-31'),
  },
  {
    id: 'proj-3',
    name: 'Real-Time Edge Perception Accelerator',
    description: 'Custom FPGA-based hardware accelerator board for ultra-low-latency point cloud LiDAR processing on edge compute nodes.',
    leadId: 'user-5',
    memberIds: ['user-5', 'user-2', 'user-4'],
    status: 'blocked',
    startDate: new Date('2025-11-01'),
    targetEndDate: new Date('2026-09-30'),
  },
  {
    id: 'proj-4',
    name: 'High-Power Pantograph Fast Charging Rig',
    description: 'High-amperage robotic charging interface prototype for urban heavy-duty electric logistics vehicles.',
    leadId: 'user-1',
    memberIds: ['user-1', 'user-2'],
    status: 'on_track',
    startDate: new Date('2026-03-01'),
    targetEndDate: new Date('2027-01-15'),
  },
];

const INITIAL_MILESTONES = [
  {
    id: 'ms-1',
    projectId: 'proj-1',
    name: 'High-Temperature Cycle Test Bench Calibration',
    targetDate: new Date('2026-04-15'),
    status: 'completed',
    description: 'All 16 environmental test chambers verified with NIST-calibrated thermocouples.',
  },
  {
    id: 'ms-2',
    projectId: 'proj-1',
    name: 'PINN (Physics-Informed Neural Net) Model Baseline',
    targetDate: new Date('2026-09-01'),
    status: 'in_progress',
    description: 'Achieve < 3% RMSE on cyclic voltammetry test datasets.',
  },
  {
    id: 'ms-3',
    projectId: 'proj-1',
    name: 'Paper Submission — IEEE Trans. Transportation Electrification',
    targetDate: new Date('2026-11-15'),
    status: 'upcoming',
  },
  {
    id: 'ms-4',
    projectId: 'proj-2',
    name: 'Multi-Agent Simulator Integration with SUMO',
    targetDate: new Date('2026-05-30'),
    status: 'completed',
  },
  {
    id: 'ms-5',
    projectId: 'proj-2',
    name: 'Demand-Responsive Dispatch Benchmark vs Static Baseline',
    targetDate: new Date('2026-08-30'),
    status: 'delayed',
    description: 'Pending resolution of simulator deadlocks under peak passenger surge.',
  },
  {
    id: 'ms-6',
    projectId: 'proj-2',
    name: 'Hardware-in-the-Loop Test on Physical Shuttle Testbed',
    targetDate: new Date('2026-12-10'),
    status: 'upcoming',
  },
  {
    id: 'ms-7',
    projectId: 'proj-3',
    name: 'FPGA Bitstream Synthesis for PointNet Architecture',
    targetDate: new Date('2026-06-15'),
    status: 'completed',
  },
  {
    id: 'ms-8',
    projectId: 'proj-3',
    name: 'PCIe Gen4 Driver & Host Interface Verification',
    targetDate: new Date('2026-08-20'),
    status: 'delayed',
    description: 'Blocked on vendor toolchain licensing glitch and memory timing closure.',
  },
  {
    id: 'ms-9',
    projectId: 'proj-3',
    name: 'Live On-Vehicle Test of 120 FPS 64-Beam LiDAR Processing',
    targetDate: new Date('2026-10-15'),
    status: 'upcoming',
  },
];

const INITIAL_KPIS = [
  {
    id: 'kpi-1',
    projectId: 'proj-1',
    name: 'Cycle Life Retention @ 45°C',
    target: '> 80.0%',
    current: '94.2%',
    unit: '% retention',
    status: 'on_track',
    notes: 'Exceeding target degradation curves after 500 hours continuous cycling.',
  },
  {
    id: 'kpi-2',
    projectId: 'proj-1',
    name: 'Fast Charge C-Rate Limit',
    target: '4.0 C',
    current: '3.2 C',
    unit: 'C-rate',
    status: 'at_risk',
    notes: 'Thermal gradients at cell core limit sustained charging above 3.2 C without cooling enhancement.',
  },
  {
    id: 'kpi-3',
    projectId: 'proj-2',
    name: 'Peak Passenger Wait Time',
    target: '< 4.0 min',
    current: '3.8 min',
    unit: 'minutes',
    status: 'on_track',
    notes: 'Synthetic Jurong Island peak hour simulation baseline met.',
  },
  {
    id: 'kpi-4',
    projectId: 'proj-2',
    name: 'Fleet Empty Travel Ratio',
    target: '< 15.0%',
    current: '19.4%',
    unit: '% of fleet km',
    status: 'at_risk',
    notes: 'Rebalancing heuristic currently sends too many empty shuttles across depot boundaries.',
  },
  {
    id: 'kpi-5',
    projectId: 'proj-3',
    name: 'LiDAR Processing Frame Rate',
    target: '> 100 FPS',
    current: '128 FPS',
    unit: 'frames/sec',
    status: 'on_track',
    notes: 'PointNet hardware pipeline easily reaches 128 FPS on test bitstream.',
  },
  {
    id: 'kpi-6',
    projectId: 'proj-3',
    name: 'PCIe Host Throughput',
    target: '12.0 GB/s',
    current: '4.8 GB/s',
    unit: 'GB/s',
    status: 'blocked',
    notes: 'PHY timing violation at 250 MHz prevents full Gen4 x8 bandwidth.',
  },
];

const INITIAL_FOLDERS = [
  {
    id: 'f-1',
    name: 'Architecture & Schematics',
    projectId: 'proj-1',
    parentId: null,
    createdBy: 'user-1',
    createdAt: new Date('2026-08-01T10:00:00.000Z'),
  },
  {
    id: 'f-2',
    name: 'Test Logs & Datasets',
    projectId: 'proj-1',
    parentId: null,
    createdBy: 'user-2',
    createdAt: new Date('2026-08-05T12:00:00.000Z'),
  },
  {
    id: 'f-3',
    name: 'Simulation Scripts',
    projectId: 'proj-2',
    parentId: null,
    createdBy: 'user-3',
    createdAt: new Date('2026-08-10T09:00:00.000Z'),
  },
  {
    id: 'f-4',
    name: 'FPGA Bitstreams & RTL',
    projectId: 'proj-3',
    parentId: null,
    createdBy: 'user-5',
    createdAt: new Date('2026-08-12T14:00:00.000Z'),
  },
  {
    id: 'f-5',
    name: 'General Lab Protocols',
    projectId: null,
    parentId: null,
    createdBy: 'user-1',
    createdAt: new Date('2026-08-01T08:00:00.000Z'),
  },
];

const INITIAL_DOCUMENTS = [
  {
    id: 'doc-1',
    name: 'Solid_State_Cell_Thermal_Degradation_Report.pdf',
    size: 2450000,
    mimeType: 'application/pdf',
    url: 'https://nas.internal.tum-create/battery/run_45c_report.pdf',
    projectId: 'proj-1',
    folderId: 'f-2',
    uploadedBy: 'user-2',
    tags: ['battery', 'degradation', 'lab-report'],
    description: 'Comprehensive 500-hour thermal degradation analysis and impedance spectroscopy plots.',
    createdAt: new Date('2026-08-25T16:35:00.000Z'),
  },
  {
    id: 'doc-2',
    name: 'Battery_Pack_Thermal_Simulation_Mesh.step',
    size: 18400000,
    mimeType: 'application/step',
    url: 'https://nas.internal.tum-create/battery/pack_mesh.step',
    projectId: 'proj-1',
    folderId: 'f-1',
    uploadedBy: 'user-1',
    tags: ['cad', 'thermal', 'mesh'],
    description: '3D CAD geometry for ANSYS Fluent cooling channel fluid-structure interaction analysis.',
    createdAt: new Date('2026-08-18T10:15:00.000Z'),
  },
  {
    id: 'doc-3',
    name: 'Dynamic_Fleet_Dispatch_Benchmark_Matrix.xlsx',
    size: 840000,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    url: 'https://nas.internal.tum-create/fleet/dispatch_matrix.xlsx',
    projectId: 'proj-2',
    folderId: 'f-3',
    uploadedBy: 'user-4',
    tags: ['dispatch', 'simulation', 'excel'],
    description: 'Raw performance data comparing dynamic rebalancing vs static hub-and-spoke routes.',
    createdAt: new Date('2026-08-24T15:20:00.000Z'),
  },
  {
    id: 'doc-4',
    name: 'PointNet_FPGA_Top_Level_Architecture.pdf',
    size: 4200000,
    mimeType: 'application/pdf',
    url: 'https://nas.internal.tum-create/fpga/pointnet_arch.pdf',
    projectId: 'proj-3',
    folderId: 'f-4',
    uploadedBy: 'user-5',
    tags: ['fpga', 'architecture', 'spec'],
    description: 'Block diagram, pipeline register staging, and PCIe AXI-Stream memory map specification.',
    createdAt: new Date('2026-08-22T09:40:00.000Z'),
  },
  {
    id: 'doc-5',
    name: 'TUMCREATE_Lab_Safety_and_Laser_Protocols.pdf',
    size: 1150000,
    mimeType: 'application/pdf',
    url: 'https://nas.internal.tum-create/safety/laser_protocols.pdf',
    projectId: null,
    folderId: 'f-5',
    uploadedBy: 'user-1',
    tags: ['safety', 'protocols', 'guidelines'],
    description: 'Standard operating procedure for Class 4 LiDAR testing and high-voltage battery test benches.',
    createdAt: new Date('2026-08-02T11:00:00.000Z'),
  },
];

const INITIAL_UPDATES = [
  {
    id: 'upd-1',
    authorId: 'user-2',
    projectId: 'proj-1',
    text: 'Completed 500-hour thermal degradation run at 45°C. The capacity retention is 94.2%, which is 2.1% higher than anticipated by the Arrhenius baseline. Attached the official research degradation report.',
    updateType: 'completed',
    visibility: 'project',
    tags: ['battery', 'thermal', 'lab-results'],
    links: [{ title: 'Thermal Test Summary Sheet', url: 'https://nas.internal.tum-create/battery/run_45c_0500.xlsx' }],
    documentIds: ['doc-1'],
    signals: [
      {
        id: 'sig-1',
        userId: 'user-1',
        type: 'kudos',
        note: 'Excellent result. Exceeds the grant milestone benchmark.',
        createdAt: new Date('2026-08-25T17:00:00.000Z')
      }
    ],
    createdAt: new Date('2026-08-25T16:30:00.000Z'),
    updatedAt: new Date('2026-08-25T16:30:00.000Z'),
  },
  {
    id: 'upd-2',
    authorId: 'user-5',
    projectId: 'proj-3',
    text: 'BLOCKED: Encountering timing violations on the PCIe Gen4 PHY core at 250 MHz during place-and-route. Need to consult hardware vendor or restructure the pipeline registers before synthesis will pass.',
    updateType: 'blocked',
    visibility: 'project',
    tags: ['fpga', 'hardware', 'blocker', 'pcie'],
    documentIds: ['doc-4'],
    signals: [
      {
        id: 'sig-2',
        userId: 'user-4',
        type: 'offer_help',
        note: 'I have the Xilinx license patch & timing closure constraints script. Let us sync at Level 11 lab!',
        createdAt: new Date('2026-08-26T09:00:00.000Z')
      }
    ],
    createdAt: new Date('2026-08-26T08:45:00.000Z'),
    updatedAt: new Date('2026-08-26T08:45:00.000Z'),
  },
  {
    id: 'upd-8',
    authorId: 'user-4',
    projectId: 'proj-2',
    text: 'BLOCKED: High memory consumption in the multi-agent microscopic traffic simulator when running full-island Singapore mesh with > 50,000 agents simultaneously.',
    updateType: 'blocked',
    visibility: 'project',
    tags: ['simulator', 'memory', 'performance'],
    isResolved: true,
    resolvedAt: new Date('2026-08-27T10:00:00.000Z'),
    resolvedById: 'user-3',
    resolutionNote: 'Refactored vehicle state representations into flat TypedArrays and added spatial quadtree bounding boxes. Simulation now runs with 85k agents at 4.2x real-time.',
    signals: [],
    createdAt: new Date('2026-08-26T14:00:00.000Z'),
    updatedAt: new Date('2026-08-27T10:00:00.000Z'),
  },
  {
    id: 'upd-3',
    authorId: 'user-4',
    projectId: 'proj-2',
    text: 'Working on refining the dynamic re-balancing heuristic in our dispatch loop. Testing whether prioritizing charging depot proximity reduces passenger wait times by > 12% in synthetic Jurong Island traffic.',
    updateType: 'working_on',
    visibility: 'project',
    tags: ['dispatch', 'algorithm', 'simulation'],
    documentIds: ['doc-3'],
    signals: [],
    createdAt: new Date('2026-08-26T09:15:00.000Z'),
    updatedAt: new Date('2026-08-26T09:15:00.000Z'),
  },
  {
    id: 'upd-4',
    authorId: 'user-1',
    projectId: 'proj-1',
    text: 'Decided to adopt the dual-foil electrochemical model for our second journal paper rather than pure empirical equivalent circuits. This aligns better with the experimental impedance spectroscopy data from NTU collaborators.',
    updateType: 'decision',
    visibility: 'organisation',
    tags: ['architecture', 'publication', 'methodology'],
    signals: [],
    createdAt: new Date('2026-08-24T14:10:00.000Z'),
    updatedAt: new Date('2026-08-24T14:10:00.000Z'),
  },
  {
    id: 'upd-5',
    authorId: 'user-3',
    projectId: null,
    text: 'Exciting news: TUMCREATE is hosting the Autonomous Mobility Workshop on October 14th! If anyone has recent simulation or hardware demos to showcase, please ping me by next Friday.',
    updateType: 'opportunity',
    visibility: 'organisation',
    tags: ['event', 'collaboration', 'workshop'],
    signals: [],
    createdAt: new Date('2026-08-23T11:00:00.000Z'),
    updatedAt: new Date('2026-08-23T11:00:00.000Z'),
  },
  {
    id: 'upd-6',
    authorId: 'user-2',
    projectId: 'proj-1',
    text: 'Draft notes on electrolyte additive performance under pulsed charge rates. Keeping this private while verifying calibration curves.',
    updateType: 'working_on',
    visibility: 'private_draft',
    tags: ['draft', 'chemistry'],
    signals: [],
    createdAt: new Date('2026-08-26T07:20:00.000Z'),
    updatedAt: new Date('2026-08-26T07:20:00.000Z'),
  },
  {
    id: 'upd-7',
    authorId: 'user-1',
    projectId: 'proj-4',
    text: 'Confidential coordination note: The patent disclosure for the robotic pantograph connector latch has been reviewed by the TUM IP office. Scheduled call with the patent attorney on Thursday.',
    updateType: 'general',
    visibility: 'restricted',
    restrictedUserIds: ['user-1', 'user-2'],
    tags: ['patents', 'ip', 'restricted'],
    signals: [],
    createdAt: new Date('2026-08-25T11:00:00.000Z'),
    updatedAt: new Date('2026-08-25T11:00:00.000Z'),
  },
];

const INITIAL_AUDIT_LOGS = [
  {
    id: 'log-1',
    actorId: 'user-1',
    action: 'Created Milestone "Cell Level Degradation Curves"',
    targetType: 'milestone',
    targetId: 'ms-1',
    timestamp: new Date('2026-08-20T08:30:00.000Z'),
    details: 'Set target date to 2026-08-30 for Project Next-Gen Battery Degradation Modeling.',
  },
  {
    id: 'log-2',
    actorId: 'user-2',
    action: 'Uploaded Document "Battery_Degradation_Lab_Test_Report_Aug2026.pdf"',
    targetType: 'document',
    targetId: 'doc-1',
    timestamp: new Date('2026-08-25T16:35:00.000Z'),
    details: 'Uploaded 2.4 MB PDF file into Research Papers & Reports folder.',
  },
  {
    id: 'log-3',
    actorId: 'user-3',
    action: 'Updated Project Status to "At Risk"',
    targetType: 'project',
    targetId: 'proj-2',
    timestamp: new Date('2026-08-26T08:15:00.000Z'),
    details: 'Flagged fleet simulation memory leaks under multi-threaded congestion load.',
  },
  {
    id: 'log-4',
    actorId: 'user-6',
    action: 'Assigned User Role "project_lead" to Dr. Markus Weber',
    targetType: 'permission',
    targetId: 'user-1',
    timestamp: new Date('2026-08-01T09:00:00.000Z'),
    details: 'Granted project lead privileges for battery systems research initiative.',
  },
  {
    id: 'log-5',
    actorId: 'user-5',
    action: 'Updated KPI "Inference Latency Target" to "7.4 ms"',
    targetType: 'kpi',
    targetId: 'kpi-3',
    timestamp: new Date('2026-08-26T10:45:00.000Z'),
    details: 'Status changed from at_risk to on_track following systolic array pipelining.',
  },
  {
    id: 'log-6',
    actorId: 'user-4',
    action: 'Published Activity Update with Type "blocked"',
    targetType: 'update',
    targetId: 'upd-4',
    timestamp: new Date('2026-08-26T10:05:00.000Z'),
    details: 'Flagged memory leak blocker on SUMO micro-simulation bridge.',
  },
];

async function seed() {
  console.log('--- Seeding TUMCREATE Progress Database in Supabase ---');

  // 1. Users
  console.log(`1. Seeding ${INITIAL_USERS.length} users...`);
  for (const u of INITIAL_USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        email: u.email,
        institutionalId: u.institutionalId,
        role: u.role,
        title: u.title,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        skills: u.skills,
        location: u.location,
      },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        institutionalId: u.institutionalId,
        role: u.role,
        title: u.title,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        skills: u.skills,
        location: u.location,
      },
    });
  }

  // 2. Projects & Memberships
  console.log(`2. Seeding ${INITIAL_PROJECTS.length} projects & memberships...`);
  for (const p of INITIAL_PROJECTS) {
    await prisma.project.upsert({
      where: { id: p.id },
      update: {
        name: p.name,
        description: p.description,
        leadId: p.leadId,
        status: p.status,
        startDate: p.startDate,
        targetEndDate: p.targetEndDate,
      },
      create: {
        id: p.id,
        name: p.name,
        description: p.description,
        leadId: p.leadId,
        status: p.status,
        startDate: p.startDate,
        targetEndDate: p.targetEndDate,
      },
    });

    // Memberships
    for (const memberId of p.memberIds) {
      await prisma.projectMembership.upsert({
        where: {
          userId_projectId: {
            userId: memberId,
            projectId: p.id,
          },
        },
        update: {
          role: memberId === p.leadId ? 'project_lead' : 'member',
        },
        create: {
          userId: memberId,
          projectId: p.id,
          role: memberId === p.leadId ? 'project_lead' : 'member',
        },
      });
    }
  }

  // 3. Milestones
  console.log(`3. Seeding ${INITIAL_MILESTONES.length} milestones...`);
  for (const m of INITIAL_MILESTONES) {
    await prisma.milestone.upsert({
      where: { id: m.id },
      update: {
        projectId: m.projectId,
        name: m.name,
        targetDate: m.targetDate,
        status: m.status,
        description: m.description,
      },
      create: {
        id: m.id,
        projectId: m.projectId,
        name: m.name,
        targetDate: m.targetDate,
        status: m.status,
        description: m.description,
      },
    });
  }

  // 4. KPIs
  console.log(`4. Seeding ${INITIAL_KPIS.length} KPIs...`);
  for (const k of INITIAL_KPIS) {
    await prisma.projectKPI.upsert({
      where: { id: k.id },
      update: {
        projectId: k.projectId,
        name: k.name,
        target: k.target,
        current: k.current,
        unit: k.unit,
        status: k.status,
        notes: k.notes,
      },
      create: {
        id: k.id,
        projectId: k.projectId,
        name: k.name,
        target: k.target,
        current: k.current,
        unit: k.unit,
        status: k.status,
        notes: k.notes,
      },
    });
  }

  // 5. Folders
  console.log(`5. Seeding ${INITIAL_FOLDERS.length} folders...`);
  for (const f of INITIAL_FOLDERS) {
    await prisma.folder.upsert({
      where: { id: f.id },
      update: {
        name: f.name,
        projectId: f.projectId,
        parentId: f.parentId,
        createdBy: f.createdBy,
        createdAt: f.createdAt,
      },
      create: {
        id: f.id,
        name: f.name,
        projectId: f.projectId,
        parentId: f.parentId,
        createdBy: f.createdBy,
        createdAt: f.createdAt,
      },
    });
  }

  // 6. Documents
  console.log(`6. Seeding ${INITIAL_DOCUMENTS.length} documents...`);
  for (const d of INITIAL_DOCUMENTS) {
    await prisma.document.upsert({
      where: { id: d.id },
      update: {
        name: d.name,
        size: d.size,
        mimeType: d.mimeType,
        url: d.url,
        projectId: d.projectId,
        folderId: d.folderId,
        uploadedBy: d.uploadedBy,
        tags: d.tags,
        description: d.description,
        createdAt: d.createdAt,
      },
      create: {
        id: d.id,
        name: d.name,
        size: d.size,
        mimeType: d.mimeType,
        url: d.url,
        projectId: d.projectId,
        folderId: d.folderId,
        uploadedBy: d.uploadedBy,
        tags: d.tags,
        description: d.description,
        createdAt: d.createdAt,
      },
    });
  }

  // 7. Updates & Signals & Audience
  console.log(`7. Seeding ${INITIAL_UPDATES.length} updates...`);
  for (const u of INITIAL_UPDATES) {
    await prisma.update.upsert({
      where: { id: u.id },
      update: {
        authorId: u.authorId,
        projectId: u.projectId,
        text: u.text,
        updateType: u.updateType,
        visibility: u.visibility,
        tags: u.tags,
        links: u.links || [],
        isResolved: u.isResolved || false,
        resolvedAt: u.resolvedAt,
        resolvedById: u.resolvedById,
        resolutionNote: u.resolutionNote,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      },
      create: {
        id: u.id,
        authorId: u.authorId,
        projectId: u.projectId,
        text: u.text,
        updateType: u.updateType,
        visibility: u.visibility,
        tags: u.tags,
        links: u.links || [],
        isResolved: u.isResolved || false,
        resolvedAt: u.resolvedAt,
        resolvedById: u.resolvedById,
        resolutionNote: u.resolutionNote,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      },
    });

    // Signals
    if (u.signals && u.signals.length > 0) {
      for (const s of u.signals) {
        await prisma.collaborationSignal.upsert({
          where: { id: s.id },
          update: {
            updateId: u.id,
            userId: s.userId,
            type: s.type,
            note: s.note,
            createdAt: s.createdAt,
          },
          create: {
            id: s.id,
            updateId: u.id,
            userId: s.userId,
            type: s.type,
            note: s.note,
            createdAt: s.createdAt,
          },
        });
      }
    }

    // Restricted Audience
    if (u.restrictedUserIds && u.restrictedUserIds.length > 0) {
      for (const audUserId of u.restrictedUserIds) {
        await prisma.updateAudience.upsert({
          where: {
            updateId_userId: {
              updateId: u.id,
              userId: audUserId,
            },
          },
          update: {},
          create: {
            updateId: u.id,
            userId: audUserId,
          },
        });
      }
    }

    // Document links
    if (u.documentIds && u.documentIds.length > 0) {
      for (const docId of u.documentIds) {
        await prisma.updateDocument.upsert({
          where: {
            updateId_documentId: {
              updateId: u.id,
              documentId: docId,
            },
          },
          update: {},
          create: {
            updateId: u.id,
            documentId: docId,
          },
        });
      }
    }
  }

  // 8. Audit Logs
  console.log(`8. Seeding ${INITIAL_AUDIT_LOGS.length} audit logs...`);
  for (const log of INITIAL_AUDIT_LOGS) {
    await prisma.auditLog.upsert({
      where: { id: log.id },
      update: {
        actorId: log.actorId,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        details: log.details,
        timestamp: log.timestamp,
      },
      create: {
        id: log.id,
        actorId: log.actorId,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        details: log.details,
        timestamp: log.timestamp,
      },
    });
  }

  console.log('✅ Supabase database successfully seeded with all initial data!');
}

seed()
  .catch((err) => {
    console.error('❌ Error during seeding:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
