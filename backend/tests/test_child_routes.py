import pytest
from datetime import datetime

def test_get_children(client, auth_headers):
    """Test getting all children."""
    response = client.get('/api/children', headers=auth_headers)
    assert response.status_code == 200
    assert isinstance(response.json, list)

def test_create_child(client, auth_headers):
    """Test creating a new child."""
    child_data = {
        'first_name': 'Jane',
        'last_name': 'Smith',
        'date_of_birth': '2021-01-01'
    }
    response = client.post('/api/children', 
                         json=child_data,
                         headers=auth_headers)
    assert response.status_code == 201
    data = response.json
    assert data['first_name'] == 'Jane'
    assert data['last_name'] == 'Smith'

def test_get_child(client, auth_headers, sample_child):
    """Test getting a specific child."""
    response = client.get(f'/api/children/{sample_child.id}', 
                         headers=auth_headers)
    assert response.status_code == 200
    data = response.json
    assert data['id'] == sample_child.id

def test_update_child(client, auth_headers, sample_child):
    """Test updating a child."""
    update_data = {
        'first_name': 'Johnny'
    }
    response = client.put(f'/api/children/{sample_child.id}',
                         json=update_data,
                         headers=auth_headers)
    assert response.status_code == 200
    data = response.json
    assert data['first_name'] == 'Johnny'

def test_delete_child(client, auth_headers, sample_child):
    """Test deleting a child."""
    response = client.delete(f'/api/children/{sample_child.id}',
                           headers=auth_headers)
    assert response.status_code == 204
    
    # Verify child is deleted
    response = client.get(f'/api/children/{sample_child.id}',
                         headers=auth_headers)
    assert response.status_code == 404 