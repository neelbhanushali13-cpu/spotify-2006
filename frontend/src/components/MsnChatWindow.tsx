import React, { useState, useEffect, useRef } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Send, Smile, Zap } from 'lucide-react';
import { playClick, playNudge } from '../utils/soundSynth';

interface ChatMessage {
  _id?: string;
  sender: string;
  receiver: string;
  text: string;
  isNudge?: boolean;
  timestamp: string;
}

interface MsnChatWindowProps {
  friendUsername: string;
  friendAvatarUrl?: string;
  currentUser: { username: string; avatarUrl?: string };
  messages: ChatMessage[];
  onSendMessage: (text: string, isNudge?: boolean) => void;
  isFriendTyping?: boolean;
  onClose: () => void;
}

const EMOJI_MAP: Record<string, string> = {
  ':)': '😊',
  ':D': '😀',
  ':P': '😛',
  ':p': '😛',
  '(H)': '😎',
  '(h)': '😎',
  '(Y)': '👍',
  '(y)': '👍',
  '(N)': '👎',
  '(n)': '👎',
  '(L)': '❤️',
  '(l)': '❤️',
  '(F)': '🌹',
  '(f)': '🌹',
  '(K)': '💋',
  '(k)': '💋',
  '(A)': '😇',
  '(a)': '😇',
  '(nudge)': '🚨'
};

export const MsnChatWindow: React.FC<MsnChatWindowProps> = ({
  friendUsername,
  friendAvatarUrl,
  currentUser,
  messages,
  onSendMessage,
  isFriendTyping = false,
  onClose
}) => {
  const [inputText, setInputText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Controls window shake animation
  const windowControls = useAnimation();

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isFriendTyping]);

  // Listen for incoming nudges to shake the window
  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      // If last message was a nudge and arrived in the last 2 seconds
      if (lastMsg.text.includes("[Sent you a Nudge!]") || lastMsg.isNudge) {
        const timeDiff = Date.now() - new Date(lastMsg.timestamp).getTime();
        if (timeDiff < 2000) {
          triggerShake();
        }
      }
    }
  }, [messages]);

  const triggerShake = async () => {
    playNudge();
    await windowControls.start({
      x: [0, -10, 10, -10, 10, -8, 8, -5, 5, 0],
      y: [0, 5, -5, 5, -5, 3, -3, 2, -2, 0],
      transition: { duration: 0.5, ease: "easeInOut" }
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    playClick();
    
    // Parse message emoticons
    let processedText = inputText;
    Object.entries(EMOJI_MAP).forEach(([key, val]) => {
      processedText = processedText.replaceAll(key, val);
    });

    onSendMessage(processedText, false);
    setInputText('');
  };

  const handleNudgeClick = () => {
    playClick();
    onSendMessage("[Sent you a Nudge!]", true);
    triggerShake();
  };

  const insertEmoji = (emojiShortcode: string) => {
    playClick();
    setInputText(prev => prev + " " + emojiShortcode);
    setShowEmojiPicker(false);
  };

  return (
    <motion.div
      animate={windowControls}
      className="w-[430px] h-[430px] xp-border-outset bg-msn-bg p-[3px] select-none flex flex-col font-tahoma shadow-2xl relative"
    >
      {/* Titlebar */}
      <div className="xp-titlebar flex justify-between items-center p-[3px] h-[22px] cursor-move text-white font-bold text-[11px]">
        <div className="flex items-center gap-1.5 pl-1 truncate">
          <span>💬</span>
          <span className="truncate">{friendUsername} - Conversation</span>
        </div>
        <button
          onClick={() => { playClick(); onClose(); }}
          className="w-[16px] h-[14px] bg-[#e81123] border border-b-[#404040] border-r-[#404040] border-t-white border-l-white flex items-center justify-center hover:bg-[#f1707a] active:border-[#404040]"
        >
          <span className="text-[10px] font-bold text-white leading-3">X</span>
        </button>
      </div>

      {/* Top Banner (MSN Style double cards info) */}
      <div className="bg-gradient-to-b from-[#b8d4f8] to-msn-bg p-2 border-b border-[#a4c2ec] flex justify-between items-center">
        <div className="text-[11px] leading-tight min-w-0">
          <span className="font-bold text-blue-900 block truncate">{friendUsername}</span>
          <span className="text-[9px] text-gray-500 italic block truncate">
            {isFriendTyping ? 'Writing a message...' : 'Online - Enjoying Spotify 2006'}
          </span>
        </div>
        <div className="flex gap-2">
          {/* Friend Avatar Card */}
          <div className="w-[36px] h-[36px] bg-white border border-[#9ab7e2] p-[1.5px] shadow-sm">
            <img src={friendAvatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${friendUsername}`} alt="" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>

      {/* Main Body Columns */}
      <div className="flex-1 flex min-h-0 bg-white">
        {/* Chat History Panel */}
        <div className="flex-1 flex flex-col min-w-0 p-1.5 border-r border-[#d3dfef]">
          {/* Scrollable message box */}
          <div className="flex-1 overflow-y-auto pr-1 border border-[#abc7ec] bg-white rounded xp-border-inset p-2 text-[11px] flex flex-col gap-1.5">
            <div className="text-gray-400 text-[9px] text-center border-b border-dashed border-gray-200 pb-1 mb-1">
              Conversation started on {new Date().toLocaleDateString()}
            </div>
            
            {messages.map((msg, index) => {
              const isMe = msg.sender === currentUser.username;
              const isNudgeMsg = msg.text.includes("[Sent you a Nudge!]") || msg.isNudge;
              const isSystem = msg.sender === "System" || msg.sender === "system";

              return (
                <div key={index} className="flex flex-col">
                  {isSystem ? (
                    <div className="text-gray-500 font-semibold italic my-1 text-center bg-gray-50 py-1 rounded border border-gray-200 text-[9.5px]">
                      {msg.text}
                    </div>
                  ) : isNudgeMsg ? (
                    <div className="text-[#e81123] font-bold italic my-1 text-center bg-red-50 py-0.5 rounded border border-red-100 flex items-center justify-center gap-1 text-[10px]">
                      <span>⚡</span> {isMe ? 'You sent a nudge.' : `${msg.sender} sent you a nudge!`}
                    </div>
                  ) : (
                    <div className="leading-normal">
                      <span className={`font-bold ${isMe ? 'text-blue-700' : 'text-gray-600'}`}>
                        {msg.sender} says:
                      </span>
                      <span className="text-gray-400 text-[8px] ml-1">
                        ({new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                      </span>
                      <p className={`pl-2 mt-0.5 whitespace-pre-wrap ${isMe ? 'text-black' : 'text-gray-800'}`}>
                        {msg.text}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
            
            {/* Friend Typing Indicator bubble */}
            {isFriendTyping && (
              <div className="text-gray-500 italic text-[10px] animate-pulse flex items-center gap-1.5 py-0.5 pl-1">
                <span>💬</span>
                <span>{friendUsername} is typing a message...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Action Toolbar */}
          <div className="flex gap-2.5 py-1 px-0.5 text-gray-600 items-center justify-between relative">
            <div className="flex gap-2">
              {/* Emojis button */}
              <button
                onClick={() => { playClick(); setShowEmojiPicker(!showEmojiPicker); }}
                className="p-0.5 hover:bg-blue-100 border border-transparent hover:border-[#a0c0f0] rounded cursor-pointer"
                title="Insert Emoticon"
              >
                <Smile size={14} className="text-blue-800" />
              </button>

              {/* Nudge button */}
              <button
                onClick={handleNudgeClick}
                className="flex items-center gap-0.5 px-1 py-0.5 hover:bg-red-50 border border-transparent hover:border-red-300 rounded cursor-pointer text-red-700 font-bold text-[10px]"
                title="Send a Nudge!"
              >
                <Zap size={12} className="fill-current text-red-600" />
                <span>NUDGE</span>
              </button>
            </div>

            {/* Emoji Picker Popover */}
            {showEmojiPicker && (
              <div className="absolute bottom-[24px] left-0 bg-white border border-[#85a3c9] p-1.5 shadow-md rounded grid grid-cols-5 gap-1.5 z-[60] w-[130px]">
                {Object.entries(EMOJI_MAP).map(([short, emoji]) => (
                  <button
                    key={short}
                    onClick={() => insertEmoji(short)}
                    className="text-[14px] hover:bg-blue-100 rounded text-center py-0.5"
                    title={short}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input text field & Send */}
          <form onSubmit={handleSend} className="flex gap-1.5 items-end">
            <textarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder="Type message here..."
              className="flex-1 h-[45px] p-1.5 border border-[#abc7ec] rounded text-[11px] bg-white outline-none resize-none xp-border-inset"
            />
            <button
              type="submit"
              className="h-[45px] px-3 bg-gradient-to-b from-[#e8f1fc] to-[#cbdcf4] border border-[#7a96b9] text-gray-800 rounded font-bold hover:from-white hover:to-[#cbdcf4] active:to-[#9cbce5] cursor-pointer flex flex-col justify-center items-center gap-0.5 text-[10px]"
            >
              <Send size={12} />
              <span>Send</span>
            </button>
          </form>
        </div>

        {/* Right Details Panel (My display picture) */}
        <div className="w-[90px] bg-[#eff4fc] p-2 flex flex-col items-center gap-6 pt-6">
          <div className="text-center font-bold text-[9px] text-[#555] truncate w-full">
            {currentUser.username}
          </div>
          
          {/* User Display Picture Card */}
          <div className="w-[64px] h-[64px] bg-white border border-[#9ab7e2] p-1 shadow-sm">
            <img src={currentUser.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${currentUser.username}`} alt="" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
