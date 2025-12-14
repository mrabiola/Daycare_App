import React, { useState, useEffect } from 'react';
import axios from 'axios';

const DailyStatus = ({ onBack }) => {
  const [statusData, setStatusData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Get the API base URL
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    const fetchDailyStatus = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/daily-status`);
        setStatusData(response.data);
        setLoading(false);
      } catch (err) {
        setError('Error loading daily status');
        setLoading(false);
        console.error(err);
      }
    };

    fetchDailyStatus();
  }, [API_BASE_URL]);

  if (loading) {
    return (
      <div className="text-center my-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading today's status...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger">
        {error}
        <button 
          type="button" 
          className="btn btn-secondary mt-3"
          onClick={onBack}
        >
          Back
        </button>
      </div>
    );
  }

  // Group students by status
  const presentStudents = statusData.filter(s => s.checked_in && !s.checked_out);
  const checkedOutStudents = statusData.filter(s => s.checked_in && s.checked_out);
  const notPresentStudents = statusData.filter(s => !s.checked_in);

  return (
    <div className="daily-status">
      <h3 className="text-center mb-4">Today's Attendance</h3>
      
      <div className="mb-4">
        <div className="d-flex justify-content-between mb-2">
          <h5>Currently Present ({presentStudents.length})</h5>
          <span className="badge bg-success">In</span>
        </div>
        {presentStudents.length === 0 ? (
          <p className="text-muted">No students currently present</p>
        ) : (
          <ul className="list-group">
            {presentStudents.map(student => (
              <li key={student.id} className="list-group-item">
                <div className="d-flex justify-content-between">
                  <span>{student.name}</span>
                  <small>In: {student.check_in_time}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      
      <div className="mb-4">
        <div className="d-flex justify-content-between mb-2">
          <h5>Checked Out ({checkedOutStudents.length})</h5>
          <span className="badge bg-secondary">Out</span>
        </div>
        {checkedOutStudents.length === 0 ? (
          <p className="text-muted">No students checked out yet</p>
        ) : (
          <ul className="list-group">
            {checkedOutStudents.map(student => (
              <li key={student.id} className="list-group-item">
                <div className="d-flex justify-content-between">
                  <span>{student.name}</span>
                  <small>Out: {student.check_out_time}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      
      <div className="mb-4">
        <div className="d-flex justify-content-between mb-2">
          <h5>Not Present ({notPresentStudents.length})</h5>
          <span className="badge bg-light text-dark">Absent</span>
        </div>
        {notPresentStudents.length === 0 ? (
          <p className="text-muted">All students are present today</p>
        ) : (
          <ul className="list-group">
            {notPresentStudents.map(student => (
              <li key={student.id} className="list-group-item">
                <span>{student.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      
      <div className="d-grid">
        <button 
          type="button" 
          className="btn btn-lg btn-secondary"
          onClick={onBack}
        >
          Back to Check-In
        </button>
      </div>
    </div>
  );
};

export default DailyStatus;