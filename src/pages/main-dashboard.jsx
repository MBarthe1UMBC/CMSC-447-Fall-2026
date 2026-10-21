import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function MainDashboard() {
  const navigate = useNavigate();

  // 1. State for your sidebar entries
  const [entries, setEntries] = useState([
    { id: 1, title: 'Project Alpha', content: 'Details and notes for Project Alpha.' },
    { id: 2, title: 'Supabase Notes', content: 'Database keys, schema, and API credentials.' },
    { id: 3, title: 'React Router Guide', content: 'How to handle routes and navigation.' },
  ]);

  // Track which entry is currently selected (defaults to the first one, or null)
  const [selectedId, setSelectedId] = useState(1);

  // Find the currently selected entry object to display its content on the right
  const activeEntry = entries.find((e) => e.id === selectedId);

  // Function to handle clicking the "Default / New Entry" at the bottom
  const handleAddNewEntry = () => {
    const newId = entries.length + 1;
    const newEntry = { id: newId, title: `New Entry ${newId}`, content: 'This is a brand new entry workspace.' };
    setEntries([...entries, newEntry]); // Add it to the list
    setSelectedId(newId); // Automatically select it
  };

  const handleLogout = () => {
    // Optional: add sign out logic here later, then navigate back to login
    navigate('/');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>
      
      {/* ================= LEFT SIDEBAR ================= */}
      <div style={{ 
        width: '260px', 
        backgroundColor: '#f8fafc', 
        borderRight: '1px solid #e2e8f0', 
        display: 'flex', 
        flexDirection: 'column',
        padding: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '18px' }}>Dashboard</h3>
          <button 
            onClick={handleLogout} 
            style={{ padding: '4px 8px', fontSize: '12px', cursor: 'pointer' }}
          >
            Logout
          </button>
        </div>

        {/* Scrollable list container */}
        <div style={{ 
          flexGrow: 1, 
          minHeight: 0,
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '8px',
          paddingRight: '4px'
        }}>
          {/* Map through entries */}
          {entries.map((entry) => (
            <div
              key={entry.id}
              onClick={() => setSelectedId(entry.id)}
              style={{
                padding: '10px 12px',
                backgroundColor: selectedId === entry.id ? '#3b82f6' : '#ffffff',
                color: selectedId === entry.id ? '#ffffff' : '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                flexShrink: 0,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {entry.title}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAddNewEntry}
          style={{
            flexShrink: 0,
            marginTop: '8px',
            padding: '10px 12px',
            backgroundColor: '#f1f5f9',
            border: '1px dashed #94a3b8',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            textAlign: 'center',
            color: '#475569',
          }}
        >
          ➕ Add New Entry
        </button>
      </div>

      {/* ================= RIGHT MAIN CONTENT AREA ================= */}
      <div style={{ flexGrow: 1, padding: '40px', backgroundColor: '#ffffff', overflowY: 'auto' }}>
        {activeEntry ? (
          <div>
            <h1>{activeEntry.title}</h1>
            <p style={{ color: '#475569', fontSize: '16px', lineHeight: '1.5' }}>
              {activeEntry.content}
            </p>
          </div>
        ) : (
          <h2>Select an entry from the sidebar</h2>
        )}
      </div>

    </div>
  );
}

export default MainDashboard
