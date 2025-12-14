import React, { useState } from 'react';
import axios from 'axios';
import SearchForm from './SearchForm';
import StudentList from './StudentList';
import CheckInOutForm from './CheckInOutForm';
import DailyStatus from './DailyStatus';

const KioskMain = () => {
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showDailyStatus, setShowDailyStatus] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get the API base URL
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // Search for students by name or phone
  const handleSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.get(`${API_BASE_URL}/api/search?term=${searchTerm}`);
      setSearchResults(response.data);
      
      // If there's exactly one result, don't auto-select it
      // Let the user explicitly choose the student from the list
      
    } catch (err) {
      setError('Error searching for students');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Select a student from search results
  const handleSelectStudent = (student) => {
    setSelectedStudent(student);
    setSearchResults([]); // Clear search results after selection
  };

  // Handle check-in or check-out
  const handleCheckInOut = async (studentId, isCheckIn, checkedBy, parentInfo = null) => {
    setLoading(true);
    setError('');

    try {
      const endpoint = isCheckIn ? 'check-in' : 'check-out';
      
      // Prepare request data
      const requestData = {
        student_id: studentId,
        checked_by: checkedBy
      };
      
      // Add parent verification data for check-out
      if (!isCheckIn && parentInfo) {
        requestData.parent_id = parentInfo.parentId;
        requestData.parent_phone = parentInfo.parentPhone;
        requestData.parent_pin = parentInfo.parentPin;
      }
      
      // Make API request
      await axios.post(`${API_BASE_URL}/api/${endpoint}`, requestData);

      // Update selected student's check-in status
      setSelectedStudent({
        ...selectedStudent,
        is_checked_in: isCheckIn
      });

      // Show success message
      alert(`${selectedStudent.full_name} has been successfully ${isCheckIn ? 'checked in' : 'checked out'}`);
      
      // Go back to search after successful check-in/out
      setSelectedStudent(null);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 
        err.response?.data?.error || 
        `Error ${isCheckIn ? 'checking in' : 'checking out'} student`;
      setError(errorMessage);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Clear selected student and go back to search
  const handleBack = () => {
    setSelectedStudent(null);
    setShowDailyStatus(false);
  };
  
  // Toggle between search and daily status view
  const toggleDailyStatus = () => {
    setShowDailyStatus(!showDailyStatus);
    setSelectedStudent(null);
  };

  // Check admin mode shortcut (enter "admin" in search)
  const handleAdminShortcut = (searchTerm) => {
    if (searchTerm.toLowerCase() === 'admin') {
      window.location.href = '/admin/login';
      return true;
    }
    return false;
  };

  return (
    <div className="kiosk-container">
      <div className="kiosk-card">
        <div className="card-header bg-primary text-white">
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="mb-0">Daycare Check In/Out</h2>
            <button 
              className="btn btn-outline-light" 
              onClick={toggleDailyStatus}
            >
              {showDailyStatus ? 'Search' : 'Today\'s Status'}
            </button>
          </div>
        </div>
        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}
          
          {selectedStudent ? (
            <CheckInOutForm 
              student={selectedStudent} 
              onCheckInOut={handleCheckInOut}
              onBack={handleBack}
              loading={loading}
            />
          ) : showDailyStatus ? (
            <DailyStatus onBack={handleBack} />
          ) : (
            <>
              <SearchForm 
                onSearch={handleSearch} 
                onAdminShortcut={handleAdminShortcut}
              />
              
              {loading ? (
                <div className="text-center mt-4">
                  <div className="spinner-border" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : (
                searchResults.length > 0 && (
                  <>
                    <h4 className="mt-4 mb-3">Select a Child:</h4>
                    <StudentList 
                      students={searchResults} 
                      onSelectStudent={handleSelectStudent} 
                    />
                  </>
                )
              )}
            </>
          )}
        </div>
        <div className="card-footer text-center text-muted">
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </div>
      </div>
    </div>
  );
};

export default KioskMain;