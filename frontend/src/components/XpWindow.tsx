import React, { useRef } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { playClick } from '../utils/soundSynth';

interface XpWindowProps {
  id: string;
  title: string;
  isOpen: boolean;
  onClose: () => void;
  onMinimize?: () => void;
  activeWindowId: string;
  setActiveWindowId: (id: string) => void;
  defaultPosition?: { x: number; y: number };
  width?: string;
  height?: string;
  children: React.ReactNode;
}

export const XpWindow: React.FC<XpWindowProps> = ({
  id,
  title,
  isOpen,
  onClose,
  onMinimize,
  activeWindowId,
  setActiveWindowId,
  defaultPosition = { x: 80, y: 40 },
  width = '480px',
  height = 'auto',
  children
}) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const isActive = activeWindowId === id;
  const dragControls = useDragControls();

  if (!isOpen) return null;

  const handleWindowClick = () => {
    setActiveWindowId(id);
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    playClick();
    onClose();
  };

  const handleMin = (e: React.MouseEvent) => {
    e.stopPropagation();
    playClick();
    if (onMinimize) onMinimize();
  };

  return (
    <motion.div
      ref={windowRef}
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.9, x: defaultPosition.x, y: defaultPosition.y }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.15 }}
      onPointerDown={handleWindowClick}
      style={{
        width,
        height,
        zIndex: isActive ? 50 : 20,
        position: 'absolute'
      }}
      className={`xp-border-outset bg-[#d4d0c8] p-[3px] select-none flex flex-col shadow-xl font-tahoma`}
    >
      {/* Title Bar */}
      <div
        onPointerDown={(e) => dragControls.start(e)}
        className={`flex items-center justify-between p-[3px] h-[22px] cursor-move ${
          isActive ? 'xp-titlebar text-white font-bold' : 'bg-xp-silverDark text-[#d4d0c8]'
        }`}
      >
        <div className="flex items-center gap-1.5 pl-1 text-[11px] select-none truncate">
          {/* Mock Program Icon */}
          <span className="text-[12px]">💿</span>
          <span className="truncate">{title}</span>
        </div>

        {/* Title Bar Buttons */}
        <div className="flex items-center gap-[2px] pr-0.5" onPointerDown={e => e.stopPropagation()}>
          {/* Minimize */}
          <button
            onClick={handleMin}
            className="w-[16px] h-[14px] bg-[#d4d0c8] border border-b-[#404040] border-r-[#404040] border-t-white border-l-white flex items-end justify-center pb-[1px] hover:bg-[#e4e0d8] active:border-t-[#404040] active:border-l-[#404040] active:border-r-white active:border-b-white active:pb-0"
          >
            <span className="text-[9px] font-bold text-black select-none leading-3">_</span>
          </button>

          {/* Maximize */}
          <button
            className="w-[16px] h-[14px] bg-[#d4d0c8] border border-b-[#404040] border-r-[#404040] border-t-white border-l-white flex items-center justify-center hover:bg-[#e4e0d8] active:border-t-[#404040] active:border-l-[#404040] active:border-r-white active:border-b-white"
          >
            <div className="w-[8px] h-[7px] border border-black border-t-[2px]"></div>
          </button>

          {/* Close */}
          <button
            onClick={handleClose}
            className="w-[16px] h-[14px] bg-[#e81123] border border-b-[#404040] border-r-[#404040] border-t-white border-l-white flex items-center justify-center hover:bg-[#f1707a] active:border-t-[#404040] active:border-l-[#404040] active:border-r-white active:border-b-white cursor-pointer"
          >
            <span className="text-[10px] font-bold text-white leading-3">X</span>
          </button>
        </div>
      </div>

      {/* Menu Bar (Standard 2006 File Edit Help menus) */}
      <div className="flex gap-2.5 px-2 py-0.5 text-[11px] bg-[#d4d0c8] border-b border-[#808080] text-black">
        <span className="hover:bg-[#0a246a] hover:text-white px-1.5 py-[1px] cursor-pointer">File</span>
        <span className="hover:bg-[#0a246a] hover:text-white px-1.5 py-[1px] cursor-pointer">Edit</span>
        <span className="hover:bg-[#0a246a] hover:text-white px-1.5 py-[1px] cursor-pointer">View</span>
        <span className="hover:bg-[#0a246a] hover:text-white px-1.5 py-[1px] cursor-pointer">Help</span>
      </div>

      {/* Window Content Body */}
      <div className="flex-1 bg-[#ffffff] xp-border-inset overflow-auto text-black text-[12px] flex flex-col">
        {children}
      </div>
    </motion.div>
  );
};
