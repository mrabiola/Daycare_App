import React from 'react';

const StudentList = ({ students, onSelectStudent }) => {
  if (!students.length) {
    return null;
  }

  return (
    <div className="student-list">
      <div className="list-group">
        {students.map((student) => (
          <button
            key={student.id}
            className="list-group-item list-group-item-action"
            onClick={() => onSelectStudent(student)}
          >
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-1">{student.full_name}</h5>
              <span className={`badge ${student.is_checked_in ? 'bg-success' : 'bg-secondary'}`}>
                {student.is_checked_in ? 'Checked In' : 'Checked Out'}
              </span>
            </div>
            {student.parents && student.parents.length > 0 && (
              <p className="mb-1">
                Parents: {student.parents.map(p => p.name).join(', ')}
              </p>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default StudentList;