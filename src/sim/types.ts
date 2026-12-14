export type DeviceKind = 'pc' | 'server' | 'router' | 'switch' | 'internet' | 'camera';
export const PROTOCOLS = ['icmp', 'http', 'https', 'ftp', 'ssh', 'dns'] as const;
export type Protocol = (typeof PROTOCOLS)[number];

export interface Interface {
  id: string;
  ip?: string;
  mask?: string;
  gateway?: string;
  dns?: string;
  metric?: number;
  dhcp?: boolean;
}

export interface StaticRoute {
  dest: string;
  mask: string;
  via: string;
  metric?: number;
}

export interface DhcpServerConfig {
  iface: string;
  poolStart: string;
  poolEnd: string;
  mask: string;
  gateway: string;
  dns?: string;
  fast?: boolean;
}

/** Interface ids on the same device. */
export interface NatConfig {
  inside: string[];
  outside: string;
}

export interface Service {
  protocol: Protocol;
  port: number;
}

export interface Device {
  id: string;
  kind: DeviceKind;
  interfaces: Interface[];
  routes?: StaticRoute[];
  /** Defaults to true for router and internet, false otherwise. */
  forwarding?: boolean;
  dhcpServer?: DhcpServerConfig;
  nat?: NatConfig;
  services?: Service[];
  /** A name such as 'shop.example', for devices reached by name. */
  hostname?: string;
  /** name → IPv4, on DNS servers */
  dnsRecords?: Record<string, string>;
}

export interface LinkEnd {
  device: string;
  iface: string;
}

export interface Link {
  a: LinkEnd;
  b: LinkEnd;
}

export interface Network {
  devices: Device[];
  links: Link[];
}

/** `to` is an IP address (hostnames arrive with DNS in chapter 4). */
export interface Flow {
  from: string;
  to: string;
  protocol: Protocol;
  port?: number;
}

export type Layer = 'L2' | 'L3' | 'L4' | 'L7';

export const FAILURE_CODES = [
  'NO_IP',
  'INVALID_IP',
  'INVALID_MASK',
  'NO_GATEWAY',
  'GATEWAY_NOT_IN_SUBNET',
  'GATEWAY_IS_SELF',
  'GATEWAY_NOT_ROUTER',
  /** the destination is on the same switch, but the mask is too narrow to count it as a neighbour */
  'MASK_SPLITS_NEIGHBOR',
  'HOST_UNREACHABLE',
  'IP_CONFLICT',
  'PRIVATE_IP_ON_INTERNET',
  'NAT_NO_MAPPING',
  'TTL_EXCEEDED',
  'PORT_CLOSED',
  'UNKNOWN_DESTINATION',
  'RESERVED_IP',
  'DEST_NO_IP',
  'NO_DNS',
  'DNS_UNREACHABLE',
  /** the DNS address is reached, but that device answers no DNS questions */
  'NOT_DNS_SERVER',
  'NAME_NOT_FOUND',
  /** the packet arrived, but at another device that has the same address */
  'ADDRESS_ELSEWHERE',
] as const;

export type FailureCode = (typeof FAILURE_CODES)[number];

export type SlotField = 'ip' | 'mask' | 'gateway' | 'dns' | 'dhcp';

export interface SlotRef {
  device: string;
  iface: string;
  field: SlotField;
}

export type Direction = 'request' | 'reply';

export interface Hop {
  device: string;
  inIface?: string;
  outIface?: string;
  src: string;
  dst: string;
  direction: Direction;
  event?: 'nat' | 'deliver';
}

export interface SimFailure {
  at: string;
  layer: Layer;
  reason: FailureCode;
  direction: Direction;
  slot?: SlotRef;
}

export interface SimResult {
  ok: boolean;
  trace: Hop[];
  failure?: SimFailure;
}
