import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Card, CardBody } from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';

export default function Pets() {
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPet, setEditingPet] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    species: '',
    breed: '',
    age: '',
    notes: ''
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadPets();
  }, []);

  const loadPets = async () => {
    try {
      const { data } = await api.get('/pets');
      setPets(data);
    } catch (error) {
      console.error('Error loading pets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      species: '',
      breed: '',
      age: '',
      notes: ''
    });
    setEditingPet(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      if (editingPet) {
        // Update existing pet
        await api.put(`/pets/${editingPet.id}`, formData);
        setMessage('Pet updated successfully!');
      } else {
        // Add new pet
        await api.post('/pets', formData);
        setMessage('Pet added successfully!');
      }
      
      resetForm();
      loadPets();
    } catch (error) {
      console.error('Error saving pet:', error);
      setMessage('Error saving pet. Please try again.');
    }
  };

  const handleEdit = (pet) => {
    setEditingPet(pet);
    setFormData({
      name: pet.name,
      species: pet.species,
      breed: pet.breed || '',
      age: pet.age || '',
      notes: pet.notes || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (petId) => {
    if (!window.confirm('Are you sure you want to delete this pet?')) {
      return;
    }

    try {
      await api.delete(`/pets/${petId}`);
      setMessage('Pet deleted successfully!');
      loadPets();
    } catch (error) {
      console.error('Error deleting pet:', error);
      setMessage('Error deleting pet. Please try again.');
    }
  };

  const getSpeciesIcon = (species) => {
    const speciesLower = species.toLowerCase();
    if (speciesLower.includes('dog')) {
      return '🐕';
    } else if (speciesLower.includes('cat')) {
      return '🐱';
    } else if (speciesLower.includes('bird')) {
      return '🐦';
    } else if (speciesLower.includes('rabbit') || speciesLower.includes('bunny')) {
      return '🐰';
    } else if (speciesLower.includes('fish')) {
      return '🐠';
    } else if (speciesLower.includes('hamster') || speciesLower.includes('mouse')) {
      return '🐹';
    } else {
      return '🐾';
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your pets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Pets</h1>
          <p className="text-gray-600 mt-2">Manage your beloved pets and their information</p>
        </div>
        <Button 
          onClick={() => setShowForm(true)}
          className="bg-brand-600 hover:bg-brand-700 text-white"
        >
          Add New Pet
        </Button>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.includes('Error') 
            ? 'bg-red-100 text-red-700 border border-red-200' 
            : 'bg-green-100 text-green-700 border border-green-200'
        }`}>
          {message}
        </div>
      )}

      {/* Add/Edit Pet Form */}
      {showForm && (
        <Card className="mb-8">
          <CardBody>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {editingPet ? 'Edit Pet' : 'Add New Pet'}
              </h2>
              <button
                onClick={resetForm}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Pet Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Buddy, Whiskers"
                  required
                />
                <Input
                  label="Species"
                  name="species"
                  value={formData.species}
                  onChange={handleInputChange}
                  placeholder="e.g., Dog, Cat, Bird"
                  required
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Breed (Optional)"
                  name="breed"
                  value={formData.breed}
                  onChange={handleInputChange}
                  placeholder="e.g., Golden Retriever, Persian"
                />
                <Input
                  label="Age (Optional)"
                  name="age"
                  type="number"
                  value={formData.age}
                  onChange={handleInputChange}
                  placeholder="Age in years"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Special Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Any special care instructions, medical conditions, or notes about your pet..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                  rows="3"
                />
              </div>
              
              <div className="flex gap-3">
                <Button type="submit" className="bg-brand-600 hover:bg-brand-700 text-white">
                  {editingPet ? 'Update Pet' : 'Add Pet'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Pets List */}
      {pets.length === 0 ? (
        <Card>
          <CardBody className="text-center py-12">
            <div className="text-6xl mb-4">🐾</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No pets yet</h3>
            <p className="text-gray-600 mb-6">
              Add your first pet to get started with booking appointments and services.
            </p>
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-brand-600 hover:bg-brand-700 text-white"
            >
              Add Your First Pet
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pets.map(pet => (
            <Card key={pet.id} className="hover:shadow-lg transition-shadow">
              <CardBody className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="text-4xl">{getSpeciesIcon(pet.species)}</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(pet)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(pet.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{pet.name}</h3>
                <div className="space-y-1 text-sm text-gray-600">
                  <p><span className="font-medium">Species:</span> {pet.species}</p>
                  {pet.breed && <p><span className="font-medium">Breed:</span> {pet.breed}</p>}
                  {pet.age && <p><span className="font-medium">Age:</span> {pet.age} years old</p>}
                </div>
                
                {pet.notes && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Notes:</span> {pet.notes}
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}








