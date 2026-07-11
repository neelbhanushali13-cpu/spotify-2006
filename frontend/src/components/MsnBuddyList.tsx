import React, { useState } from 'react';
import { UserPlus, ChevronDown, ChevronRight, MessageSquare } from 'lucide-react';
import { playClick } from '../utils/soundSynth';

export interface Buddy {
  username: string;
  status: 'Online' | 'Offline' | 'Away' | 'Busy';
  customStatus?: string;
  avatarUrl?: string;
}

interface MsnBuddyListProps {
  currentUser: { username: string; status: string; customStatus?: string; avatarUrl?: string };
  buddies: Buddy[];
  onStatusChange: (status: 'Online' | 'Offline' | 'Away' | 'Busy', customStatus: string) => void;
  onAddFriend: (username: string) => void;
  onOpenChat: (username: string) => void;
  onListenAlong?: (songQuery: string) => void;
}

export const MsnBuddyList: React.FC<MsnBuddyListProps> = ({
  currentUser,
  buddies,
  onStatusChange,
  onAddFriend,
  onOpenChat,
  onListenAlong
}) => {
  const [newFriendName, setNewFriendName] = useState('');
  const [onlineExpanded, setOnlineExpanded] = useState(true);
  const [offlineExpanded, setOfflineExpanded] = useState(true);
  const [isEditingCustom, setIsEditingCustom] = useState(false);
  const [customStatusInput, setCustomStatusInput] = useState(currentUser.customStatus || '');

  const onlineBuddies = Array.isArray(buddies) ? buddies.filter(b => b.status !== 'Offline') : [];
  const offlineBuddies = Array.isArray(buddies) ? buddies.filter(b => b.status === 'Offline') : [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    onAddFriend(newFriendName.trim());
    setNewFriendName('');
  };

  const handleStatusSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onStatusChange(e.target.value as any, currentUser.customStatus || '');
  };

  const handleCustomStatusSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onStatusChange(currentUser.status as any, customStatusInput);
      setIsEditingCustom(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Online': return '#3c812d'; // Green
      case 'Busy': return '#e81123'; // Red
      case 'Away': return '#ff8a00'; // Orange
      default: return '#808080'; // Gray
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-msn-bg font-tahoma text-[11px] select-none text-black">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-b from-msn-header to-msn-lightBlue p-2.5 border-b border-[#a0c0f0] flex items-center gap-2">
        {/* User Card Frame */}
        <div
          className="w-[42px] h-[42px] bg-white p-[2px] rounded border shadow-sm relative"
          style={{ borderColor: getStatusColor(currentUser.status) }}
        >
          <img
            src={currentUser.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${currentUser.username}`}
            alt="My avatar"
            className="w-full h-full object-cover bg-blue-100"
          />
          {/* Small Status Orb */}
          <div
            className="absolute bottom-[-2px] right-[-2px] w-[10px] h-[10px] rounded-full border border-white"
            style={{ backgroundColor: getStatusColor(currentUser.status) }}
          />
        </div>

        {/* User Details */}
        <div className="flex-1 min-w-0">
          <div className="font-bold flex items-center gap-1">
            <span className="truncate">{currentUser.username}</span>
            <span className="font-normal text-[10px] text-gray-500">({currentUser.status})</span>
          </div>

          {/* Click to Edit Custom Status / Song */}
          <div className="text-[10px] text-blue-900 truncate">
            {isEditingCustom ? (
              <input
                type="text"
                value={customStatusInput}
                onChange={e => setCustomStatusInput(e.target.value)}
                onKeyDown={handleCustomStatusSubmit}
                onBlur={() => setIsEditingCustom(false)}
                className="w-full px-1 border border-blue-400 rounded text-[9px] bg-white outline-none"
                autoFocus
                placeholder="What's on your mind? (Press Enter)"
              />
            ) : (
              <span
                onClick={() => { playClick(); setIsEditingCustom(true); }}
                className="hover:underline cursor-pointer italic"
              >
                ✏️ {currentUser.customStatus || "Share what you're listening to..."}
              </span>
            )}
          </div>

          {/* Status Dropdown selector */}
          <select
            value={currentUser.status}
            onChange={handleStatusSelect}
            className="mt-1 bg-white border border-[#a0b0d0] rounded text-[9px] px-1 py-[1px] outline-none text-gray-700 cursor-pointer"
          >
            <option value="Online">Online</option>
            <option value="Busy">Busy</option>
            <option value="Away">Away</option>
            <option value="Offline">Appear Offline</option>
          </select>
        </div>
      </div>

      {/* Add Friend Form */}
      <form onSubmit={handleAdd} className="p-1.5 border-b border-[#a0c0f0] bg-white flex gap-1 items-center">
        <input
          type="text"
          value={newFriendName}
          onChange={e => setNewFriendName(e.target.value)}
          placeholder="Add buddy by username..."
          className="flex-1 px-1.5 py-0.5 border border-[#ccc] rounded text-[10px] bg-[#fdfdfd] outline-none xp-border-inset"
        />
        <button
          type="submit"
          className="p-1 rounded bg-[#d4d0c8] border border-[#808080] hover:bg-[#e4e0d8] flex items-center justify-center cursor-pointer shadow-sm active:translate-y-[1px]"
        >
          <UserPlus size={12} className="text-gray-700" />
        </button>
      </form>

      {/* Buddy List Scroll Area */}
      <div className="flex-1 overflow-y-auto bg-white p-1">
        {/* ONLINE SECTION */}
        <div className="mb-2">
          <div
            onClick={() => { playClick(); setOnlineExpanded(!onlineExpanded); }}
            className="flex items-center gap-1 font-bold text-blue-900 border-b border-[#eee] py-0.5 cursor-pointer hover:bg-blue-50"
          >
            {onlineExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span>Online ({onlineBuddies.length})</span>
          </div>

          {onlineExpanded && (
            <div className="mt-1 pl-2 flex flex-col gap-1.5">
              {onlineBuddies.length === 0 ? (
                <div className="text-gray-400 italic text-[10px] py-1">No buddies online.</div>
              ) : (
                onlineBuddies.map(buddy => (
                  <div
                    key={buddy.username}
                    onDoubleClick={() => onOpenChat(buddy.username)}
                    className="flex items-center justify-between p-1 hover:bg-[#e9f2ff] rounded border border-transparent hover:border-[#b0cde8] cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Avatar */}
                      <div
                        className="w-[24px] h-[24px] rounded border bg-white flex-shrink-0 flex items-center justify-center overflow-hidden"
                        style={{ borderColor: getStatusColor(buddy.status) }}
                      >
                        <img
                          src={buddy.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${buddy.username}`}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      {/* Name & Status */}
                      <div className="flex flex-col min-w-0 leading-tight">
                        <span className="font-bold truncate">{buddy.username}</span>
                        {buddy.customStatus && (
                          <div className="flex items-center gap-1 min-w-0">
                            <span 
                              className={`text-[9px] truncate italic max-w-[130px] ${
                                buddy.customStatus.includes('🎵') ? 'text-blue-700 font-semibold' : 'text-[#006600]'
                              }`}
                            >
                              {buddy.customStatus.startsWith('🎵') ? buddy.customStatus : `🎵 ${buddy.customStatus}`}
                            </span>
                            {buddy.customStatus.includes('🎵') && onListenAlong && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playClick();
                                  const query = buddy.customStatus!
                                    .replace('🎵 Listening to:', '')
                                    .replace('🎵', '')
                                    .trim();
                                  onListenAlong(query);
                                }}
                                className="px-1 bg-[#39ff14] text-black font-bold border border-black rounded-[2.5px] text-[7.5px] hover:bg-white active:bg-black leading-none"
                                style={{ height: '12px' }}
                                title="Listen Along"
                              >
                                Join
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenChat(buddy.username)}
                      className="p-1 text-gray-500 hover:text-blue-700"
                      title="Send Message"
                    >
                      <MessageSquare size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* OFFLINE SECTION */}
        <div>
          <div
            onClick={() => { playClick(); setOfflineExpanded(!offlineExpanded); }}
            className="flex items-center gap-1 font-bold text-gray-500 border-b border-[#eee] py-0.5 cursor-pointer hover:bg-gray-50"
          >
            {offlineExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span>Offline ({offlineBuddies.length})</span>
          </div>

          {offlineExpanded && (
            <div className="mt-1 pl-2 flex flex-col gap-1.5">
              {offlineBuddies.length === 0 ? (
                <div className="text-gray-400 italic text-[10px] py-1">No offline buddies.</div>
              ) : (
                offlineBuddies.map(buddy => (
                  <div
                    key={buddy.username}
                    onDoubleClick={() => onOpenChat(buddy.username)}
                    className="flex items-center justify-between p-1 hover:bg-[#f3f3f3] rounded border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0 opacity-50">
                      <div className="w-[24px] h-[24px] rounded border border-gray-400 bg-white flex-shrink-0 flex items-center justify-center overflow-hidden">
                        <img
                          src={buddy.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${buddy.username}`}
                          alt=""
                          className="w-full h-full object-cover grayscale"
                        />
                      </div>
                      <span className="font-semibold truncate">{buddy.username}</span>
                    </div>

                    <button
                      onClick={() => onOpenChat(buddy.username)}
                      className="p-1 text-gray-400 hover:text-gray-700"
                      title="Send Message"
                    >
                      <MessageSquare size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
