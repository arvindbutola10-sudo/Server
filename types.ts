
export type ProtocolType = 'JSON' | 'TEXT' | 'HEX' | 'PROTOBUF';

export interface DataPacket {
  id: string;
  timestamp: number;
  direction: 'TX' | 'RX';
  protocol: ProtocolType;
  payload: string;
  size: number; // bytes
  status: 'PENDING' | 'SUCCESS' | 'ERROR';
  analysis?: string;
}

export interface SystemStats {
  bandwidth: number;
  latency: number;
  packetLoss: number;
  uptime: number;
}
