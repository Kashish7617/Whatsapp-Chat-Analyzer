import React from 'react';

/**
 * ActiveUsersList Component
 * Displays list of users who were active for 4+ days in the last 7 days
 */
const ActiveUsersList = ({ users }) => {
  if (!users || users.length === 0) {
    return (
      <div className="active-users-container">
        <h2>Highly Active Users</h2>
        <p className="no-data">No users were active for 4+ days in the last 7 days.</p>
      </div>
    );
  }

  return (
    <div className="active-users-container">
      <h2>Highly Active Users</h2>
      <p className="subtitle">Users active for 4+ days in the last 7 days</p>
      <div className="users-list">
        {users.map((user, index) => (
          <div key={index} className="user-card">
            <div className="user-info">
              <div className="user-avatar">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <div className="user-name">{user.username}</div>
                <div className="user-stats">
                  Active on {user.activeDays} out of 7 days
                </div>
              </div>
            </div>
            <div className="active-badge">
              {user.activeDays} days
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ActiveUsersList;
