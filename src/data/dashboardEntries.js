export const dashboardEntries = [
  {
    id: 1,
    title: 'Project Alpha',
    content: 'Details and notes for Project Alpha.',
    data: [
      { task: 'Requirements review', owner: 'Avery Chen', status: 'Complete', dueDate: '2026-10-18' },
      { task: 'Dashboard prototype', owner: 'Jordan Lee', status: 'In progress', dueDate: '2026-10-28' },
      { task: 'User testing', owner: 'Sam Rivera', status: 'Planned', dueDate: '2026-11-05' },
    ],
  },
  {
    id: 2,
    title: 'Supabase Notes',
    content: 'Database schema and project configuration notes.',
    data: [
      { resource: 'profiles', type: 'Table', purpose: 'Stores user profile details' },
      { resource: 'projects', type: 'Table', purpose: 'Stores dashboard projects' },
      { resource: 'updated_at', type: 'Timestamp', purpose: 'Tracks the latest record update' },
    ],
  },
  {
    id: 3,
    title: 'React Router Guide',
    content: 'How to handle routes and navigation.',
    data: [
      { route: '/', page: 'Login', access: 'Public' },
      { route: '/dashboard', page: 'Main dashboard', access: 'Signed in' },
      { route: '/dashboard/:entryId/data', page: 'Dataset details', access: 'Signed in' },
    ],
  },
];
