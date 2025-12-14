import React, { useState } from 'react';

const CheckInOutForm = ({ student, onCheckInOut, onBack, loading }) => {
  const [checkedBy, setCheckedBy] = useState('');
  const [selectedParent, setSelectedParent] = useState(null);
  const [parentPin, setParentPin] = useState('');
  const [showPinEntry, setShowPinEntry] = useState(false);
  const [showParentSelection, setShowParentSelection] = useState(true);
  const [showCustomNameEntry, setShowCustomNameEntry] = useState(false);
  const [error, setError] = useState('');
  
  // Determine if this is a check-in or check-out
  const isCheckIn = !student.is_checked_in;

  const handleParentSelect = (parent) => {
    setSelectedParent(parent);
    
    if (isCheckIn) {
      // For check-in, set the selected parent name and allow submission
      setCheckedBy(parent.name);
      setShowParentSelection(false);
    } else {
      // For check-out, verify authorization and show PIN
      if (parent.is_authorized) {
        setShowPinEntry(true);
        setShowParentSelection(false);
      } else {
        setError('This person is not authorized for pickup');
      }
    }
  };

  const handleCustomEntry = () => {
    setShowParentSelection(false);
    setShowCustomNameEntry(true);
    setCheckedBy('');
  };

  const handleBackToOptions = () => {
    setShowParentSelection(true);
    setShowCustomNameEntry(false);
    setCheckedBy('');
  };

  const handlePinDigit = (digit) => {
    if (parentPin.length < 4) {
      setParentPin(prev => prev + digit);
    }
  };

  const clearPin = () => {
    setParentPin('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    // For check-in, validate the name is entered
    if (isCheckIn) {
      if (!checkedBy.trim()) {
        setError('Please enter name of person dropping off the child');
        return;
      }
      onCheckInOut(student.id, true, checkedBy);
      return;
    }
    
    // For check-out, validate parent selection and PIN
    if (!selectedParent) {
      setError('Please select who is picking up the child');
      return;
    }
    
    if (!selectedParent.is_authorized) {
      setError('This person is not authorized for pickup');
      return;
    }
    
    if (parentPin.length < 4) {
      setError('Please enter complete PIN');
      return;
    }
    
    // All validation passed, proceed with checkout
    onCheckInOut(
      student.id, 
      false, 
      selectedParent.name, // Use the parent's name as the "checked by" value
      {
        parentId: selectedParent.id,
        parentPhone: selectedParent.phone,
        parentPin: parentPin
      }
    );
  };

  return (
    <div className="check-in-out-form">
      <div className="text-center mb-4">
        <h3>{student.full_name}</h3>
        <p className="mb-0">
          Status: <span className={`badge ${student.is_checked_in ? 'bg-success' : 'bg-secondary'}`}>
            {student.is_checked_in ? 'Currently Checked In' : 'Currently Checked Out'}
          </span>
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        {/* Check-in options */}
        {isCheckIn && showParentSelection && (
          <div className="mb-4">
            <label className="form-label">Who is dropping off the child?</label>
            <div className="list-group mb-3">
              {student.parents && student.parents.map(parent => (
                <button
                  key={parent.id}
                  type="button"
                  className="list-group-item list-group-item-action"
                  onClick={() => handleParentSelect(parent)}
                >
                  <span>{parent.name}</span>
                </button>
              ))}
              <button
                type="button"
                className="list-group-item list-group-item-action"
                onClick={handleCustomEntry}
              >
                <span className="text-primary">Enter a different name...</span>
              </button>
            </div>
          </div>
        )}

        {/* Custom name entry for check-in */}
        {isCheckIn && showCustomNameEntry && (
          <div className="form-group mb-3">
            <label htmlFor="checkedByInput" className="form-label">
              Enter name of person dropping off:
            </label>
            <input
              type="text"
              className="form-control form-control-lg"
              id="checkedByInput"
              value={checkedBy}
              onChange={(e) => setCheckedBy(e.target.value)}
              placeholder="Enter name"
              required
              autoFocus
            />
            <button
              type="button"
              className="btn btn-link mt-2"
              onClick={handleBackToOptions}
            >
              &laquo; Back to options
            </button>
          </div>
        )}

        {/* Show the selected name for check-in */}
        {isCheckIn && !showParentSelection && !showCustomNameEntry && (
          <div className="alert alert-info mb-3">
            <strong>Selected: </strong> {checkedBy}
            <button
              type="button"
              className="btn btn-link"
              onClick={() => setShowParentSelection(true)}
            >
              Change
            </button>
          </div>
        )}

        {/* Parent selection for checkout */}
        {!isCheckIn && showParentSelection && (
          <div className="mb-4">
            <label className="form-label">Who is picking up the child?</label>
            <div className="list-group">
              {student.parents && student.parents.map(parent => (
                <button
                  key={parent.id}
                  type="button"
                  className="list-group-item list-group-item-action"
                  onClick={() => handleParentSelect(parent)}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <span>{parent.name}</span>
                    {!parent.is_authorized && (
                      <span className="badge bg-danger">Not Authorized</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PIN entry for checkout */}
        {!isCheckIn && showPinEntry && (
          <div className="mb-4">
            <div className="text-center mb-3">
              <p>Selected: <strong>{selectedParent.name}</strong></p>
              <label className="form-label">Enter PIN:</label>
              <input
                type="password"
                className="form-control form-control-lg text-center"
                value={parentPin}
                readOnly
                placeholder="• • • •"
              />
            </div>
            
            <div className="keypad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                <button
                  key={num}
                  type="button"
                  className="btn btn-outline-secondary keypad-btn"
                  onClick={() => handlePinDigit(num)}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-outline-danger keypad-btn"
                onClick={clearPin}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary keypad-btn"
                onClick={() => handlePinDigit(0)}
              >
                0
              </button>
              <button
                type="button"
                className="btn btn-outline-primary keypad-btn"
                onClick={() => {
                  setShowPinEntry(false);
                  setShowParentSelection(true);
                  setParentPin('');
                }}
              >
                Back
              </button>
            </div>
          </div>
        )}

        <div className="d-grid gap-2 mt-4">
          <button 
            type="submit" 
            className={`btn btn-lg ${isCheckIn ? 'btn-success' : 'btn-danger'}`}
            disabled={
              loading || 
              (isCheckIn && (!checkedBy || showParentSelection)) ||
              (!isCheckIn && (!selectedParent || (showPinEntry && !parentPin)))
            }
          >
            {loading ? (
              <span>
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span className="ms-2">Processing...</span>
              </span>
            ) : (
              <span>{isCheckIn ? 'Check In' : 'Check Out'}</span>
            )}
          </button>
          
          <button 
            type="button" 
            className="btn btn-lg btn-secondary"
            onClick={onBack}
            disabled={loading}
          >
            Back to Search
          </button>
        </div>
      </form>
    </div>
  );
};

export default CheckInOutForm;