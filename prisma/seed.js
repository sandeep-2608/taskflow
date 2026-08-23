// Seed script to populate database with initial data required.

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data (order respects FK constraints)
  await prisma.taskAssignment.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.orgMember.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const org1 = await prisma.organization.create({ data: { name: "Org One" } });
  const org2 = await prisma.organization.create({ data: { name: "Org Two" } });

  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: "alice@example.com",
        name: "Alice",
        passwordHash: "placeholder",
      },
    }),
    prisma.user.create({
      data: {
        email: "bob@example.com",
        name: "Bob",
        passwordHash: "placeholder",
      },
    }),
    prisma.user.create({
      data: {
        email: "carol@example.com",
        name: "Carol",
        passwordHash: "placeholder",
      },
    }),
    prisma.user.create({
      data: {
        email: "dave@example.com",
        name: "Dave",
        passwordHash: "placeholder",
      },
    }),
    prisma.user.create({
      data: {
        email: "erin@example.com",
        name: "Erin",
        passwordHash: "placeholder",
      },
    }),
  ]);

  await prisma.orgMember.createMany({
    data: [
      { userId: users[0].id, organizationId: org1.id, role: "org_admin" },
      { userId: users[1].id, organizationId: org1.id, role: "member" },
      { userId: users[2].id, organizationId: org1.id, role: "member" },
      { userId: users[3].id, organizationId: org2.id, role: "org_admin" },
      { userId: users[4].id, organizationId: org2.id, role: "member" },
    ],
  });

  const project1 = await prisma.project.create({
    data: {
      name: "Project Alpha",
      description: "First project",
      organizationId: org1.id,
    },
  });
  const project2 = await prisma.project.create({
    data: {
      name: "Project Beta",
      description: "Second project",
      organizationId: org1.id,
    },
  });
  const project3 = await prisma.project.create({
    data: {
      name: "Project Gamma",
      description: "Third project",
      organizationId: org2.id,
    },
  });

  const tasksData = [
    {
      title: "Task 1",
      projectId: project1.id,
      status: "todo",
      priority: "low",
    },
    {
      title: "Task 2",
      projectId: project1.id,
      status: "in_progress",
      priority: "medium",
    },
    {
      title: "Task 3",
      projectId: project1.id,
      status: "review",
      priority: "high",
    },
    {
      title: "Task 4",
      projectId: project1.id,
      status: "done",
      priority: "urgent",
    },
    {
      title: "Task 5",
      projectId: project2.id,
      status: "todo",
      priority: "medium",
    },
    {
      title: "Task 6",
      projectId: project2.id,
      status: "in_progress",
      priority: "high",
    },
    {
      title: "Task 7",
      projectId: project2.id,
      status: "review",
      priority: "urgent",
    },
    {
      title: "Task 8",
      projectId: project3.id,
      status: "todo",
      priority: "low",
    },
    {
      title: "Task 9",
      projectId: project3.id,
      status: "in_progress",
      priority: "medium",
    },
    {
      title: "Task 10",
      projectId: project3.id,
      status: "done",
      priority: "high",
    },
  ];

  const tasks = [];
  for (const t of tasksData) {
    const created = await prisma.task.create({ data: t });
    tasks.push(created);
  }

  await prisma.taskAssignment.createMany({
    data: [
      { taskId: tasks[0].id, userId: users[1].id },
      { taskId: tasks[1].id, userId: users[2].id },
      { taskId: tasks[2].id, userId: users[1].id },
    ],
  });

  await prisma.comment.createMany({
    data: [
      {
        taskId: tasks[0].id,
        authorId: users[1].id,
        body: "Initial comment on task 1",
      },
      {
        taskId: tasks[1].id,
        authorId: users[2].id,
        body: "Please review task 2",
      },
      {
        taskId: tasks[2].id,
        authorId: users[1].id,
        body: "Task 3 is ready for QA",
      },
    ],
  });

  console.log("Seed completed");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
