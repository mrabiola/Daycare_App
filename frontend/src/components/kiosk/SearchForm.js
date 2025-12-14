import React, { useState } from 'react';

const SearchForm = ({ onSearch, onAdminShortcut }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Check for admin shortcut
    if (onAdminShortcut && onAdminShortcut(searchTerm)) {
      return;
    }
    
    onSearch(searchTerm);
  };

  return (
    <div className="search-form mb-4">
      <form onSubmit={handleSubmit}>
        <div className="form-group mb-3">
          <label htmlFor="searchInput" className="form-label">
            <h4>Enter Child's Name or Parent's Phone Number</h4>
          </label>
          <input
            type="text"
            className="form-control form-control-lg text-center"
            id="searchInput"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Name or Phone Number"
            autoFocus
          />
        </div>
        <div className="d-grid">
          <button type="submit" className="btn btn-lg btn-primary">
            Search
          </button>
        </div>
      </form>
    </div>
  );
};

export default SearchForm;