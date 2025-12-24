
import React, { useEffect, useRef } from 'react';
import { DataPacket } from '../types';

interface TerminalProps {
  packets: DataPacket[];
}

const Terminal: React.FC<TerminalProps> = ({ packets }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [packets]);

  return (
    <div className="bg-black/80 font-mono text-sm border border-slate-700 rounded-lg p-4 h-[400px] overflow-y-auto shadow-inner">
      <div className="flex flex-col space-y-2">
        <div className="text-emerald-500 mb-2 border-b border-slate-800 pb-1">
          [SYSTEM INITIALIZED] NEXUS RELAY v1.0.4-BETA
        </div>
        {packets.map((p) => (
          <div key={p.id} className="border-l-2 border-slate-700 pl-3 py-1 hover:bg-white/5 transition-colors">
            <div className="flex items-center space-x-2">
              <span className="text-slate-500">[{new Date(p.timestamp).toLocaleTimeString()}]</span>
              <span className={`${p.direction === 'TX' ? 'text-blue-400' : 'text-purple-400'} font-bold`}>
                {p.direction}
              </span>
              <span className="text-slate-400">[{p.protocol}]</span>
              <span className="text-xs text-slate-600 bg-slate-800 px-1 rounded">{p.size}B</span>
            </div>
            <div className="mt-1 break-all overflow-hidden text-ellipsis whitespace-nowrap text-slate-300">
              {p.payload}
            </div>
            {p.analysis && (
              <div className="text-xs text-amber-500/80 mt-1 italic">
                <i className="fas fa-brain mr-1"></i> {p.analysis}
              </div>
            )}
          </div>
        ))}
        {packets.length === 0 && (
          <div className="text-slate-600 italic">Listening for incoming connections...</div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default Terminal;
