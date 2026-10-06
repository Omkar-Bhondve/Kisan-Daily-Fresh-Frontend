import React, { useEffect, useState } from 'react';
import useStore from '../../../store/useStore';
import toast from 'react-hot-toast';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AddressCard from './AddressesSection/AddressCard';
import AddressFormModal from './AddressesSection/AddressFormModal';
import { EMPTY_FORM } from './AddressesSection/addressValidation';

const AddressesSection = () => {
  const {
    user_addresses, addresses_loading, addresses_error,
    fetchUserAddresses, addAddress, updateAddress, deleteAddress, setDefaultAddress,
  } = useStore();
  const [mode, setMode] = useState(null);
  const [editTarget, setEditTarget] = useState(null);

  useEffect(() => { fetchUserAddresses(); }, [fetchUserAddresses]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try { await deleteAddress(id); toast.success('Address deleted'); }
    catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const handleEdit = (address) => { setEditTarget(address); setMode('edit'); };

  const handleMakeDefault = async (id) => {
    try { await setDefaultAddress(id); toast.success('Default address updated'); }
    catch (err) { toast.error(err.message || 'Failed to update default'); }
  };

  const handleAddSubmit = async (form) => {
    try { await addAddress(form); toast.success('Address saved!'); setMode(null); }
    catch (err) { toast.error(err.message || 'Failed to add address'); }
  };

  const handleEditSubmit = async (form) => {
    try {
      await updateAddress(editTarget.address_id ?? editTarget.id, form);
      toast.success('Address updated!');
      setMode(null); setEditTarget(null);
    } catch (err) { toast.error(err.message || 'Failed to update address'); }
  };

  const editInitial = editTarget ? {
    name:         editTarget.name         || '',
    mobile:       editTarget.mobile       || editTarget.phone || '',
    email:        editTarget.email        || '',
    address_type: editTarget.address_type || editTarget.type || 'Home',
    address:      editTarget.address      || editTarget.street || '',
    pincode:      editTarget.pincode      || '',
    city:         editTarget.city         || '',
    state:        editTarget.state        || '',
    latitude:     editTarget.latitude     ?? '',
    longitude:    editTarget.longitude    ?? '',
    is_default:   editTarget.is_default   || false,
  } : EMPTY_FORM;

  const defaultAddr = user_addresses.find((a) => a.is_default);
  const otherAddrs  = user_addresses.filter((a) => !a.is_default);

  return (
    <div className="pt-2">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">My Addresses</h1>
          <p className="mt-0.5 text-sm text-gray-400">Manage your saved delivery locations</p>
        </div>
        {/* Only show the top-right button when addresses already exist;
             the empty-state card has its own 'Add Address' button */}
        {user_addresses.length > 0 && (
          <button
            onClick={() => setMode('add')}
            className="flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-primary-600/25 transition hover:bg-primary-700 active:scale-95"
          >
            <AddOutlinedIcon style={{ fontSize: 16 }} /> Add New
          </button>
        )}
      </div>

      {/* Loading */}
      {addresses_loading && user_addresses.length === 0 && (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-primary-600" />
        </div>
      )}

      {/* Error */}
      {addresses_error && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {addresses_error}
        </div>
      )}

      {/* Empty state */}
      {!addresses_loading && !addresses_error && user_addresses.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/60 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-400">
            <LocationOnOutlinedIcon style={{ fontSize: 32 }} />
          </div>
          <p className="font-bold text-gray-700">No addresses yet</p>
          <p className="mt-1 text-sm text-gray-400">Add an address to speed up checkout</p>
          <button
            onClick={() => setMode('add')}
            className="mt-5 flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary-600/20 transition hover:bg-primary-700"
          >
            <AddOutlinedIcon style={{ fontSize: 16 }} /> Add Address
          </button>
        </div>
      )}

      {/* Default address */}
      {defaultAddr && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-400">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500" /> Default
          </p>
          <AddressCard address={defaultAddr} onEdit={handleEdit} onDelete={handleDelete} onMakeDefault={handleMakeDefault} />
        </div>
      )}

      {/* Other addresses */}
      {otherAddrs.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-400">
            <span className="h-1.5 w-1.5 rounded-full bg-gray-300" /> Other Addresses
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {otherAddrs.map((address) => (
              <AddressCard key={address.id} address={address} onEdit={handleEdit} onDelete={handleDelete} onMakeDefault={handleMakeDefault} />
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {mode === 'add' && (
        <AddressFormModal title="Add New Address" loading={addresses_loading}
          onSubmit={handleAddSubmit} onCancel={() => setMode(null)} />
      )}
      {mode === 'edit' && editTarget && (
        <AddressFormModal title="Edit Address" initial={editInitial} loading={addresses_loading}
          onSubmit={handleEditSubmit} onCancel={() => { setMode(null); setEditTarget(null); }} />
      )}
    </div>
  );
};

export default AddressesSection;
