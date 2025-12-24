
import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { DataPacket, ProtocolType, SystemStats } from './types';
import { analyzeAndProcessPacket } from './services/geminiService';
import Terminal from './components/Terminal';
import PacketChart from './components/PacketChart';
import IoTDashboard from './components/IoTDashboard';

const TEMPLATES: Record<string, { protocol: ProtocolType; payload: string }> = {
  'Sensor Data': { protocol: 'JSON', payload: '{\n  "device_id": "TH-9000",\n  "temp": 24.5,\n  "humidity": 42,\n  "status": "active"\n}' },
  'System Log': { protocol: 'TEXT', payload: 'CRITICAL: Memory threshold exceeded on Node-7. Initiating dump.' },
  'Binary Frame': { protocol: 'HEX', payload: '48 65 6c 6c 6f 20 4e 65 78 75 73 20 52 65 6c 61 79' },
};

const App: React.FC = () => {
  const [packets, setPackets] = useState<DataPacket[]>([]);
  const [inputPayload, setInputPayload] = useState('');
  const [protocol, setProtocol] = useState<ProtocolType>('JSON');
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [activeView, setActiveView] = useState<'TERMINAL' | 'DASHBOARD'>('DASHBOARD');
  const [isStreaming, setIsStreaming] = useState(false);
  
  // Remote Endpoint State
  const [remoteUrl, setRemoteUrl] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [enableForwarding, setEnableForwarding] = useState(false);
  
  // Sensor Controller State
  const [sensorTemp, setSensorTemp] = useState(24.5);
  const [sensorHumidity, setSensorHumidity] = useState(45);
  
  const [chartData, setChartData] = useState<{ time: string; value: number }[]>([]);
  const [stats, setStats] = useState<SystemStats>({
    bandwidth: 0,
    latency: 12,
    packetLoss: 0,
    uptime: 0
  });

  // Autopilot Streamer
  useEffect(() => {
    let interval: any;
    if (isStreaming) {
      interval = setInterval(() => {
        const driftedTemp = sensorTemp + (Math.random() - 0.5) * 2;
        const driftedHum = sensorHumidity + (Math.random() - 0.5) * 5;
        
        const payload = JSON.stringify({
          device_id: "TH-9000",
          temp: parseFloat(driftedTemp.toFixed(1)),
          humidity: Math.min(100, Math.max(0, parseFloat(driftedHum.toFixed(1)))),
          status: "active",
          ts: Date.now()
        }, null, 2);
        
        transmitData(payload, 'JSON');
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [isStreaming, isTransmitting, sensorTemp, sensorHumidity]);

  useEffect(() => {
    const timer = setInterval(() => {
      setStats(prev => ({ ...prev, uptime: prev.uptime + 1 }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setChartData(prev => {
        const newData = [...prev, { 
          time: new Date().toLocaleTimeString(), 
          value: Math.floor(Math.random() * 40) + (isTransmitting ? 50 : 10)
        }];
        return newData.slice(-30);
      });
      
      setStats(prev => ({
        ...prev,
        bandwidth: Math.floor(Math.random() * 50) + (isTransmitting ? 400 : 20),
        latency: 10 + Math.floor(Math.random() * 5),
      }));
    }, 2000);
    return () => clearInterval(timer);
  }, [isTransmitting]);

  const transmitData = async (payload: string, proto: ProtocolType) => {
    if (isTransmitting) return;
    
    setIsTransmitting(true);
    const txPacket: DataPacket = {
      id: uuidv4(),
      timestamp: Date.now(),
      direction: 'TX',
      protocol: proto,
      payload: payload,
      size: new TextEncoder().encode(payload).length,
      status: 'SUCCESS'
    };

    setPackets(prev => [...prev, txPacket]);

    // Handle Remote Forwarding if enabled
    let remoteStatus = "";
    if (enableForwarding && remoteUrl) {
      try {
        const response = await fetch(remoteUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
          },
          body: payload
        });
        remoteStatus = `Remote Status: ${response.status} ${response.statusText}`;
      } catch (err) {
        remoteStatus = `Remote Error: ${err instanceof Error ? err.message : 'Connection Failed'}`;
      }
    }

    try {
      const analysisResult = await analyzeAndProcessPacket(txPacket, 'ANALYZE');
      const finalAnalysis = remoteStatus ? `${analysisResult} | ${remoteStatus}` : analysisResult;
      
      setPackets(prev => prev.map(p => p.id === txPacket.id ? { ...p, analysis: finalAnalysis } : p));

      const responsePayload = await analyzeAndProcessPacket(txPacket, 'TRANSFORM');
      
      const rxPacket: DataPacket = {
        id: uuidv4(),
        timestamp: Date.now(),
        direction: 'RX',
        protocol: proto,
        payload: responsePayload,
        size: new TextEncoder().encode(responsePayload).length,
        status: 'SUCCESS'
      };

      setPackets(prev => [...prev, rxPacket]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTransmitting(false);
    }
  };

  const handlePushTelemetry = () => {
    const payload = JSON.stringify({
      device_id: "TH-9000",
      temp: sensorTemp,
      humidity: sensorHumidity,
      status: "active",
      ts: Date.now()
    }, null, 2);
    transmitData(payload, 'JSON');
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-screen max-w-7xl mx-auto px-4 py-6 gap-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-blue-500 bg-clip-text text-transparent">
            NEXUS DATA RELAY
          </h1>
          <p className="text-slate-400 text-sm">IoT Gateway & External Integration Hub</p>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
             <span className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Fleet Autopilot</span>
             <button 
                onClick={() => setIsStreaming(!isStreaming)}
                className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold transition-all border ${
                  isStreaming ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-slate-800 border-slate-700 text-slate-500'
                }`}
             >
               <span className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`}></span>
               {isStreaming ? 'BROADCASTING' : 'OFFLINE'}
             </button>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs text-slate-500 uppercase tracking-widest">Uptime</div>
            <div className="text-slate-200 font-mono text-lg">{formatTime(stats.uptime)}</div>
          </div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
        {/* Left Column: Controllers & Remote Setup */}
        <div className="lg:col-span-4 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          
          {/* Remote Endpoint Config */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-xl border-t-blue-500/50 border-t-2">
            <div className="flex justify-between items-center mb-4">
               <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 uppercase tracking-tight">
                 <i className="fas fa-link text-blue-500"></i> Remote Integration
               </h3>
               <label className="relative inline-flex items-center cursor-pointer">
                 <input type="checkbox" checked={enableForwarding} onChange={(e) => setEnableForwarding(e.target.checked)} className="sr-only peer" />
                 <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
               </label>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Endpoint URL</label>
                <input 
                  type="text" 
                  value={remoteUrl}
                  onChange={(e) => setRemoteUrl(e.target.value)}
                  placeholder="https://api.your-dashboard.com/hook"
                  className="w-full bg-black border border-slate-700 rounded p-2 text-xs font-mono text-blue-400 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Authorization Bearer (Optional)</label>
                <input 
                  type="password" 
                  value={authToken}
                  onChange={(e) => setAuthToken(e.target.value)}
                  placeholder="Bearer Token..."
                  className="w-full bg-black border border-slate-700 rounded p-2 text-xs font-mono text-slate-300 focus:border-blue-500 outline-none"
                />
              </div>
              {enableForwarding && !remoteUrl && (
                <div className="text-[10px] text-amber-500 italic mt-1">
                  <i className="fas fa-exclamation-triangle mr-1"></i> Forwarding enabled but no URL defined.
                </div>
              )}
            </div>
          </div>

          {/* Sensor Injection Controller */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-xl border-l-emerald-500/50 border-l-4">
            <h3 className="text-sm font-bold text-slate-100 mb-5 flex items-center gap-2 uppercase tracking-tight">
              <i className="fas fa-sliders-h text-emerald-500"></i> Telemetry Injector
            </h3>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-slate-400">TEMP</span>
                  <span className="text-orange-400 font-bold">{sensorTemp}°C</span>
                </div>
                <input 
                  type="range" min="-20" max="100" step="0.5" 
                  value={sensorTemp}
                  onChange={(e) => setSensorTemp(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-slate-400">HUMIDITY</span>
                  <span className="text-blue-400 font-bold">{sensorHumidity}%</span>
                </div>
                <input 
                  type="range" min="0" max="100" step="1" 
                  value={sensorHumidity}
                  onChange={(e) => setSensorHumidity(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <button
                onClick={handlePushTelemetry}
                disabled={isTransmitting}
                className={`w-full py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-all shadow-lg text-xs ${
                  isTransmitting 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
                }`}
              >
                <i className={`fas ${isTransmitting ? 'fa-sync-alt animate-spin' : 'fa-satellite-dish'}`}></i>
                {isTransmitting ? 'FORWARDING...' : 'DISPATCH DATA'}
              </button>
            </div>
          </div>

          {/* Manual Payload Override */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-xl border-t-purple-500/30 border-t-2 opacity-90 hover:opacity-100 transition-opacity">
            <h3 className="text-sm font-bold text-slate-100 mb-4 flex items-center gap-2 uppercase tracking-tight">
              <i className="fas fa-keyboard text-purple-500"></i> Manual Buffer
            </h3>
            <textarea
              value={inputPayload}
              onChange={(e) => setInputPayload(e.target.value)}
              placeholder="Enter raw JSON to transmit..."
              className="w-full h-24 bg-black border border-slate-700 rounded p-3 text-xs font-mono text-purple-400 focus:border-purple-500 outline-none resize-none mb-3"
            />
            <button
              onClick={() => { transmitData(inputPayload, protocol); setInputPayload(''); }}
              disabled={isTransmitting || !inputPayload.trim()}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-bold transition-all border border-slate-700 uppercase"
            >
              Flush Buffer
            </button>
          </div>
        </div>

        {/* Right Column: Dashboard & Logs */}
        <div className="lg:col-span-8 flex flex-col gap-4 overflow-hidden relative">
          <div className="flex items-center gap-1 p-1 bg-slate-900/80 rounded-xl border border-slate-800 w-fit">
             <button 
                onClick={() => setActiveView('DASHBOARD')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                  activeView === 'DASHBOARD' ? 'bg-slate-800 text-white shadow-inner border border-white/5' : 'text-slate-500 hover:text-slate-300'
                }`}
             >
               <i className="fas fa-tachometer-alt"></i> DASHBOARD
             </button>
             <button 
                onClick={() => setActiveView('TERMINAL')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                  activeView === 'TERMINAL' ? 'bg-slate-800 text-white shadow-inner border border-white/5' : 'text-slate-500 hover:text-slate-300'
                }`}
             >
               <i className="fas fa-terminal"></i> LOGS
             </button>
          </div>
          
          <div className={`flex-1 overflow-hidden relative rounded-2xl border border-slate-800 bg-slate-900/20 shadow-2xl transition-all duration-500 ${isTransmitting ? 'ring-2 ring-blue-500/20' : ''}`}>
             {activeView === 'TERMINAL' ? (
                <Terminal packets={packets} />
             ) : (
                <div className="p-6 h-full">
                  <IoTDashboard packets={packets} />
                </div>
             )}
             
             {isTransmitting && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl z-20">
                  <div className="h-40 w-full bg-gradient-to-b from-blue-500/10 via-blue-500/5 to-transparent absolute top-0 left-0 animate-[scan_1s_linear_infinite]"></div>
                </div>
             )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
            {[
              { label: 'Remote Link', value: enableForwarding ? 'ENABLED' : 'DISABLED', icon: 'fa-globe', color: enableForwarding ? 'text-emerald-500' : 'text-slate-500' },
              { label: 'Signal', value: `${stats.latency}ms`, icon: 'fa-broadcast-tower', color: 'text-blue-500' },
              { label: 'Throughput', value: `${stats.bandwidth}kbps`, icon: 'fa-bolt', color: 'text-amber-500' },
              { label: 'Packets', value: packets.length, icon: 'fa-exchange-alt', color: 'text-purple-500' },
            ].map((metric, i) => (
              <div key={i} className="bg-slate-900/50 border border-slate-800 p-3 rounded-xl flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center ${metric.color}`}>
                  <i className={`fas ${metric.icon} text-xs`}></i>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500 uppercase font-bold">{metric.label}</div>
                  <div className="text-sm font-bold text-slate-100">{metric.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="bg-slate-950 px-4 py-2 border-t border-slate-900 flex items-center justify-between text-[10px] text-slate-600 font-mono uppercase tracking-widest">
        <div className="flex gap-4">
          <span>Relay: <span className="text-emerald-500 font-bold">STABLE</span></span>
          <span className="hidden sm:inline">External Forwarding: <span className={enableForwarding ? "text-blue-400" : "text-slate-600"}>{enableForwarding ? "ACTIVE" : "INACTIVE"}</span></span>
        </div>
        <div>NEXUS OS v1.2.0</div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes scan {
          from { transform: translateY(-100%); opacity: 0; }
          50% { opacity: 1; }
          to { transform: translateY(300%); opacity: 0; }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
      `}} />
    </div>
  );
};

export default App;
