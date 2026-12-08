import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  createAdminRoom,
  createAdminRoomBlock,
  deleteAdminRoom,
  deleteAdminRoomImage,
  fetchAdminRooms,
  removeAdminRoomBlock,
  updateAdminRoom,
  uploadAdminRoomImages
} from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { formatDisplayDate, formatINR, getTodayLocalISO, addDaysISO } from '../../utils/dateUtils';

export default function AdminRoomsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: fetchAdminRooms
  });

  const [editingRoom, setEditingRoom] = useState(null);
  const [blockModal, setBlockModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [blockForm, setBlockForm] = useState({
    room: '',
    startDate: getTodayLocalISO(),
    endDate: addDaysISO(getTodayLocalISO(), 1),
    blockType: 'maintenance',
    reason: ''
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });

  const saveRoomMut = useMutation({
    mutationFn: (payload) =>
      payload._id ? updateAdminRoom(payload._id, payload.body) : createAdminRoom(payload.body),
    onSuccess: () => {
      refresh();
      setEditingRoom(null);
      showToast('Room saved successfully.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const deleteRoomMut = useMutation({
    mutationFn: (id) => deleteAdminRoom(id, false),
    onSuccess: () => {
      refresh();
      setConfirmDelete(null);
      showToast('Room deactivated.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const createBlockMut = useMutation({
    mutationFn: createAdminRoomBlock,
    onSuccess: () => {
      refresh();
      setBlockModal(false);
      showToast('Maintenance block created.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const removeBlockMut = useMutation({
    mutationFn: removeAdminRoomBlock,
    onSuccess: () => {
      refresh();
      showToast('Room block removed.', 'success');
    }
  });

  const handleImageUpload = async (roomId, files) => {
    if (!files || files.length === 0) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('images', f));
    try {
      await uploadAdminRoomImages(roomId, fd);
      refresh();
      showToast('Room images uploaded.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const rooms = data?.rooms || [];
  const blocks = data?.activeBlocks || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A19]">
            Rooms & Inventory ({rooms.length})
          </h1>
          <p className="text-xs sm:text-sm text-[#777B77] mt-1">
            Configure all 9 rooms across Ground & First floors, set tariffs, and schedule maintenance blocks
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              setBlockForm((f) => ({ ...f, room: rooms[0]?._id || '' }));
              setBlockModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#E7E5DE] bg-white px-4 py-2.5 text-xs font-medium hover:border-[#171A19]"
          >
            <Ban className="w-3.5 h-3.5 text-[#C94B4B]" />
            Block Maintenance
          </button>
          <button
            type="button"
            onClick={() =>
              setEditingRoom({
                roomNumber: '',
                roomName: { en: '', ta: '' },
                floor: 'ground',
                categoryLabel: { en: '', ta: '' },
                isAC: true,
                maxGuests: 2,
                basePrice: 0,
                availabilityStatus: 'available',
                description: { en: '', ta: '' },
                facilities: ['Full AC', 'Wi-Fi', 'Parking']
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-[#151817] text-white px-5 py-2.5 text-xs font-medium"
          >
            <Plus className="w-4 h-4 text-[#B99A64]" />
            Add Room
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white/80 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {rooms.map((room) => (
            <div key={room._id} className="ios-card p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B99A64]">
                      #{room.roomNumber} • {room.floor === 'ground' ? 'Ground Floor' : 'First Floor'}
                    </p>
                    <h2 className="font-serif text-lg font-semibold text-[#171A19]">
                      {room.roomName?.en}
                    </h2>
                    <p className="text-xs text-[#777B77]">{room.categoryLabel?.en || 'Category unset'}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${
                      room.availabilityStatus === 'available'
                        ? 'bg-[#248A59]/12 text-[#248A59]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {room.availabilityStatus}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs bg-[#F8F7F3] rounded-xl px-3 py-2.5">
                  <span className="text-[#777B77]">Max {room.maxGuests} Guests • {room.isAC ? 'Full AC' : 'Non-AC'}</span>
                  <span className="font-semibold text-[#171A19]">
                    {room.pricingConfigured && room.basePrice > 0
                      ? `${formatINR(room.basePrice)}/night`
                      : 'Tariff Pending'}
                  </span>
                </div>

                {/* Image thumbnails + upload */}
                <div className="flex items-center gap-2 overflow-x-auto py-1">
                  {(room.images || []).map((img) => (
                    <div key={img._id || img.url} className="relative h-14 w-16 rounded-lg overflow-hidden shrink-0 border border-[#E7E5DE]">
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                      {img._id && img.publicId && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAdminRoomImage(room._id, img._id);
                            refresh();
                          }}
                          className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  <label className="h-14 w-16 rounded-lg border border-dashed border-[#B99A64]/60 flex flex-col items-center justify-center text-[10px] text-[#777B77] cursor-pointer hover:bg-[#F8F7F3] shrink-0">
                    <Upload className="w-3.5 h-3.5 text-[#B99A64]" />
                    <span>Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleImageUpload(room._id, e.target.files)}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E7E5DE]">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(room)}
                  className="p-2 rounded-full text-[#C94B4B] hover:bg-[#C94B4B]/10"
                  title="Deactivate Room"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRoom(room)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EEE8] hover:bg-[#151817] hover:text-white text-xs font-medium px-4 py-2 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Room
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Maintenance Blocks */}
      {blocks.length > 0 && (
        <div className="ios-card p-6 space-y-4">
          <h2 className="font-serif text-lg font-semibold">Active Maintenance Blocks</h2>
          <div className="space-y-2">
            {blocks.map((b) => (
              <div
                key={b._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F8F7F3] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold">Room #{b.room?.roomNumber}</span>
                  <span className="text-[#777B77] mx-2">•</span>
                  <span>
                    {formatDisplayDate(b.startDate)} → {formatDisplayDate(b.endDate)}
                  </span>
                  {b.reason && <span className="text-[#777B77] ml-2">({b.reason})</span>}
                </div>
                <button
                  type="button"
                  onClick={() => removeBlockMut.mutate(b._id)}
                  className="text-[#C94B4B] font-medium hover:underline"
                >
                  Release Block
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit / Create Room Modal */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveRoomMut.mutate({
                _id: editingRoom._id,
                body: {
                  roomNumber: editingRoom.roomNumber,
                  roomName: editingRoom.roomName,
                  floor: editingRoom.floor,
                  categoryLabel: editingRoom.categoryLabel,
                  isAC: Boolean(editingRoom.isAC),
                  maxGuests: Number(editingRoom.maxGuests),
                  basePrice: Number(editingRoom.basePrice),
                  pricingConfigured: Number(editingRoom.basePrice) > 0,
                  availabilityStatus: editingRoom.availabilityStatus,
                  description: editingRoom.description
                }
              });
            }}
            className="ios-card max-w-xl w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold">
                {editingRoom._id ? `Edit Room #${editingRoom.roomNumber}` : 'Create Room'}
              </h3>
              <button type="button" onClick={() => setEditingRoom(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs text-[#777B77]">Room Number</label>
                <input
                  required
                  value={editingRoom.roomNumber}
                  onChange={(e) => setEditingRoom({ ...editingRoom, roomNumber: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Floor</label>
                <select
                  value={editingRoom.floor}
                  onChange={(e) => setEditingRoom({ ...editingRoom, floor: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                >
                  <option value="ground">Ground Floor</option>
                  <option value="first">First Floor</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Room Name (EN)</label>
                <input
                  required
                  value={editingRoom.roomName?.en || ''}
                  onChange={(e) =>
                    setEditingRoom({
                      ...editingRoom,
                      roomName: { ...editingRoom.roomName, en: e.target.value }
                    })
                  }
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Room Name (TA)</label>
                <input
                  value={editingRoom.roomName?.ta || ''}
                  onChange={(e) =>
                    setEditingRoom({
                      ...editingRoom,
                      roomName: { ...editingRoom.roomName, ta: e.target.value }
                    })
                  }
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Category Label (EN)</label>
                <input
                  value={editingRoom.categoryLabel?.en || ''}
                  onChange={(e) =>
                    setEditingRoom({
                      ...editingRoom,
                      categoryLabel: { ...editingRoom.categoryLabel, en: e.target.value }
                    })
                  }
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Tariff / Night (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={editingRoom.basePrice}
                  onChange={(e) => setEditingRoom({ ...editingRoom, basePrice: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Max Guests</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={editingRoom.maxGuests}
                  onChange={(e) => setEditingRoom({ ...editingRoom, maxGuests: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#777B77]">Availability Status</label>
                <select
                  value={editingRoom.availabilityStatus}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, availabilityStatus: e.target.value })
                  }
                  className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
                >
                  <option value="available">Available</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-[#777B77]">Description (EN)</label>
              <textarea
                rows={2}
                value={editingRoom.description?.en || ''}
                onChange={(e) =>
                  setEditingRoom({
                    ...editingRoom,
                    description: { ...editingRoom.description, en: e.target.value }
                  })
                }
                className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="rounded-full border border-[#E7E5DE] px-5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveRoomMut.isPending}
                className="rounded-full bg-[#151817] text-white px-6 py-2 text-xs font-medium"
              >
                {saveRoomMut.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Maintenance Block Modal */}
      {blockModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createBlockMut.mutate(blockForm);
            }}
            className="ios-card max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-serif text-xl font-semibold">Schedule Maintenance Block</h3>
            <select
              value={blockForm.room}
              onChange={(e) => setBlockForm({ ...blockForm, room: e.target.value })}
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5 text-sm"
              required
            >
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  #{r.roomNumber} — {r.roomName?.en}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={blockForm.startDate}
                onChange={(e) => setBlockForm({ ...blockForm, startDate: e.target.value })}
                className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-sm"
                required
              />
              <input
                type="date"
                value={blockForm.endDate}
                onChange={(e) => setBlockForm({ ...blockForm, endDate: e.target.value })}
                className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-sm"
                required
              />
            </div>
            <input
              type="text"
              placeholder="Reason (e.g. AC servicing)"
              value={blockForm.reason}
              onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockModal(false)}
                className="rounded-full border border-[#E7E5DE] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#151817] text-white px-5 py-2 text-xs font-medium"
              >
                Save Block
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Destructive Action Confirmation Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="ios-card max-w-sm w-full p-6 space-y-4">
            <h3 className="font-serif text-lg font-semibold">Deactivate Room #{confirmDelete.roomNumber}?</h3>
            <p className="text-xs text-[#777B77]">
              This removes the room from public availability while preserving historical reservation records.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-full border border-[#E7E5DE] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteRoomMut.mutate(confirmDelete._id)}
                className="rounded-full bg-[#C94B4B] text-white px-5 py-2 text-xs font-medium"
              >
                Confirm Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
