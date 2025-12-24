
import React, { useMemo } from 'react';
import { DataPacket } from '../types';

interface IoTDashboardProps {
  packets: DataPacket[];
}

const IoTDashboard: React.FC<IoTDashboardProps> = ({ packets }) => {
  // Extract latest telemetry from packets
  const telemetry = useMemo(() => {
    const latestJson = [...packets].reverse().find(p => p.protocol === 'JSON' && p.direction === 'TX');
    if (!latestJson) return { temp: 0, humidity: 0, deviceId: 'WAITING...', status: 'waiting', timestamp: Date.now() };

    try {
      const data = JSON.parse(latestJson.payload);
      return {
        temp: data.temp ?? 0,
        humidity: data.humidity ?? 0,
        deviceId: data.device_id ?? 'UNKNOWN',
        status: 'active',
        timestamp: latestJson.timestamp
      };
    } catch (e) {
      return { temp: 0, humidity: 0, deviceId: 'ERR', status: 'error', timestamp: Date.now() };
    }
  }, [packets]);

  const isRecentlyUpdated = Date.now() - telemetry.timestamp < 1000;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 h-full overflow-y-auto pr-2 custom-scrollbar">
      {/* Primary Telemetry Card */}
      <div className={`lg:col-span-2 bg-slate-900/40 border ${isRecentlyUpdated ? 'border-emerald-500/50' : 'border-slate-800'} rounded-2xl p-6 backdrop-blur-md transition-all duration-300 relative overflow-hidden`}>
        {isRecentlyUpdated && (
           <div className="absolute top-0 right-0 p-4">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
           </div>
        )}

        <div className="mb-8">
           <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Telemetry Feed</h3>
           <div className="flex items-baseline gap-2">
             <h2 className="text-2xl font-bold text-white font-mono">{telemetry.deviceId}</h2>
             <span className={`text-[10px] font-bold ${telemetry.status === 'active' ? 'text-emerald-500' : 'text-slate-600'}`}>
                ● {telemetry.status.toUpperCase()}
             </span>
           </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-4">
          {/* Temperature Gauge */}
          <div className="flex flex-col items-center">
            <div className="relative w-40 h-40 flex items-center justify-center group">
              <svg className="w-full h-full -rotate-90">
                <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-800/50" />
                <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" 
                  strokeDasharray={452} strokeDashoffset={452 - (Math.min(100, Math.max(0, (telemetry.temp + 20) / 120)) * 452)}
                  strokeLinecap="round"
                  className="text-orange-500 transition-all duration-700 ease-out drop-shadow-[0_0_8px_rgba(249,115,22,0.4)]" 
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl font-bold text-white font-mono tracking-tighter">{telemetry.temp.toFixed(1)}°</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Celsius</div>
              </div>
            </div>
            <p className="mt-6 text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <i className="fas fa-thermometer-half text-orange-500"></i> Thermal Probe
            </p>
          </div>

          {/* Humidity Gauge */}
          <div className="flex flex-col items-center">
            <div className="relative w-40 h-40 flex items-center justify-center group">
              <svg className="w-full h-full -rotate-90">
                <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-800/50" />
                <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" 
                  strokeDasharray={452} strokeDashoffset={452 - (telemetry.humidity / 100) * 452}
                  strokeLinecap="round"
                  className="text-blue-500 transition-all duration-700 ease-out drop-shadow-[0_0_8px_rgba(59,130,246,0.4)]" 
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl font-bold text-white font-mono tracking-tighter">{telemetry.humidity.toFixed(0)}%</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Humidity</div>
              </div>
            </div>
            <p className="mt-6 text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <i className="fas fa-tint text-blue-500"></i> Moisture Level
            </p>
          </div>
        </div>
      </div>

      {/* Fleet Overview */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
        <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-6 flex items-center justify-between">
          Device Fleet
          <span className="text-emerald-500">4 ONLINE</span>
        </h3>
        <div className="space-y-3">
          {['TH-9000', 'HVAC-PRIME', 'SENSOR-X2', 'DRONE-07'].map((id) => (
            <div key={id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${id === telemetry.deviceId ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-black/20 border-white/5 opacity-60'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${id === telemetry.deviceId ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-slate-700'}`}></div>
                <span className="text-xs font-mono font-bold text-slate-200">{id}</span>
              </div>
              <div className="text-[9px] font-bold text-slate-500">
                {id === telemetry.deviceId ? (
                  <span className="text-emerald-500 flex items-center gap-1">
                    <i className="fas fa-sync-alt animate-spin-slow"></i> LIVE
                  </span>
                ) : 'STANDBY'}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/50">
           <div className="flex justify-between items-center mb-2">
             <span className="text-[10px] font-bold text-slate-500 uppercase">Signal Strength</span>
             <span className="text-[10px] font-bold text-blue-400 font-mono">98%</span>
           </div>
           <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
             <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 w-[98%] rounded-full"></div>
           </div>
        </div>
      </div>

      {/* Global Connection Visualization */}
      <div className="lg:col-span-3 bg-slate-900/40 border border-slate-800 rounded-2xl p-6 h-56 relative overflow-hidden flex flex-col justify-end">
        <div className="absolute inset-0 z-0">
          <svg className="w-full h-full opacity-30" viewBox="0 0 800 400" preserveAspectRatio="none">
             {/* Dynamic background lines */}
             <path d="M0 200 Q 200 100 400 200 T 800 200" stroke="#10b981" strokeWidth="0.5" fill="none" className="animate-[pulse_4s_infinite]" />
             <path d="M0 250 Q 200 150 400 250 T 800 250" stroke="#3b82f6" strokeWidth="0.5" fill="none" className="animate-[pulse_6s_infinite]" />
             
             {/* Connection Nodes */}
             <circle cx="100" cy="150" r="3" fill="#3b82f6" className="animate-pulse" />
             <circle cx="400" cy="250" r="3" fill="#10b981" className="animate-pulse" />
             <circle cx="700" cy="120" r="3" fill="#3b82f6" className="animate-pulse" />
             
             {/* Data packets moving along paths */}
             <circle r="2" fill="#fff" className="animate-[data-move_8s_linear_infinite]">
                <animateMotion path="M100 150 Q 400 250 700 120" dur="5s" repeatCount="indefinite" />
             </circle>
          </svg>
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-end gap-4">
           <div>
              <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-2">Network Routing Topology</h3>
              <p className="text-[10px] text-slate-500 font-mono max-w-sm">Encrypted traffic flowing between local edge node and relay primary. Secure handshake verified.</p>
           </div>
           <div className="flex gap-4">
              <div className="text-right">
                <div className="text-[9px] text-slate-600 font-bold uppercase">Uplink</div>
                <div className="text-xs font-bold text-emerald-500 font-mono">Stable</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] text-slate-600 font-bold uppercase">Integrity</div>
                <div className="text-xs font-bold text-blue-500 font-mono">100%</div>
              </div>
           </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes animate-spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes data-move {
          0% { opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}} />
    </div>
  );
};

export default IoTDashboard;
