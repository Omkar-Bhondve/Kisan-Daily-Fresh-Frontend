import React, { useState } from 'react';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import StarOutlinedIcon from '@mui/icons-material/StarOutlined';

export const TypeIcon = ({ type }) => {
  if (type === 'Work') return <WorkOutlineOutlinedIcon style={{ fontSize: 15 }} />;
  if (type === 'Other') return <LocationOnOutlinedIcon style={{ fontSize: 15 }} />;
  return <HomeOutlinedIcon style={{ fontSize: 15 }} />;
};

const AddressCard = ({ address, onEdit, onDelete, onMakeDefault }) => {
  const [expanded, setExpanded] = useState(false);

  const fullAddress = [address.address || address.street, address.city, address.state, address.pincode].filter(Boolean).join(', ');
  const isLong = fullAddress.length > 80;

  return (
  <div className="group relative flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 hover:border-primary-200 hover:shadow-md">
    {address.is_default && (
      <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-[10px] font-bold text-primary-600">
        <StarOutlinedIcon style={{ fontSize: 10 }} /> Default
      </div>
    )}

    <div className="mb-3 flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
        <TypeIcon type={address.address_type || address.type} />
      </span>
      <span className="text-sm font-bold text-gray-800">
        {address.address_type || address.type || 'Home'}
      </span>
    </div>

    <div className="mb-4 flex-1 space-y-1 text-sm text-gray-600">
      {address.name && <p className="font-semibold text-gray-900 break-words">{address.name}</p>}
      {(address.mobile || address.phone) && <p className="text-xs text-gray-500">{address.mobile || address.phone}</p>}
      {address.email && <p className="text-xs text-gray-400 break-all">{address.email}</p>}
      <div className="mt-1">
        <p className={`leading-relaxed break-words text-gray-600 transition-all duration-200 ${
          !expanded && isLong ? 'line-clamp-2' : ''
        }`}>
          {address.address || address.street}
        </p>
        <p className={`text-xs font-medium text-gray-500 break-words ${
          !expanded && isLong ? 'line-clamp-1' : ''
        }`}>
          {address.city}, {address.state} &mdash; {address.pincode}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="mt-1 text-[11px] font-bold text-primary-600 hover:underline"
          >
            {expanded ? 'View less' : 'View more'}
          </button>
        )}
      </div>
    </div>

    <div className="flex flex-wrap gap-2 border-t border-gray-50 pt-3">
      {!address.is_default && onMakeDefault && (
        <button
          onClick={() => onMakeDefault(address.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-50 py-2 text-xs font-semibold text-primary-600 transition hover:bg-primary-100"
        >
          <StarOutlinedIcon style={{ fontSize: 14 }} /> Make Default
        </button>
      )}
      <button
        onClick={() => onEdit(address)}
        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gray-50 py-2 text-xs font-semibold text-gray-600 transition hover:bg-primary-50 hover:text-primary-600"
      >
        <EditOutlinedIcon style={{ fontSize: 14 }} /> Edit
      </button>
      <button
        onClick={() => onDelete(address.id)}
        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gray-50 py-2 text-xs font-semibold text-gray-600 transition hover:bg-red-50 hover:text-red-500"
      >
        <DeleteOutlineOutlinedIcon style={{ fontSize: 14 }} /> Delete
      </button>
    </div>
  </div>
  );
};

export default AddressCard;
