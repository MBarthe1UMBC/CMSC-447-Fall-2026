import React, { useState } from 'react';
import './SidebarList.css'; // Optional: for styling the scroll box

export default function SidebarList() {
  // 1. Mock data for your entries
  const [entries, setEntries] = useState([
    { id: 1, title: 'Project Alpha' },
    { id: 2, title: 'Supabase Notes' },
    { id: 3, title: 'React Router Guide' },
    { id: 4, title: 'UI Design Ideas' },
    { id: 5, title: 'Bug Fixes' },
    // ... imagine you have many entries here
  ]);

  // Track which entry is currently selected
  const [selectedId, setSelectedId] = useState(null);

  const handleSelect = (id) => {
    setSelectedId(id);
    console.log(`Clicked entry: ${id}`);
  };

  const handleDefaultClick = () => {
    console.log('Clicked the bottom default entry!');
    setSelectedId('default');
  };

  return (
    <div className="sidebar-container">
      <h3>Entries</h3>

      {/* 2. Scrollable box container */}
      <div className="scrollable-list">
        {/* Map through regular entries */}
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={`sidebar-item ${selectedId === entry.id ? 'active' : ''}`}
            onClick={() => handleSelect(entry.id)}
          >
            {entry.title}
          </div>
        ))}

        {/* 3. The default item always fixed at the bottom of the scroll list */}
        <div
          className={`sidebar-item default-item ${selectedId === 'default' ? 'active' : ''}`}
          onClick={handleDefaultClick}
        >
          ➕ Default / New Entry
        </div>
      </div>
    </div>
  );
}