import { lookup } from "node:dns";
import { BlockList, isIPv6, type LookupFunction } from "node:net";

const internal = new BlockList();
// IPv4 rules also match IPv4-mapped IPv6 addresses. Do not add ::ffff:0:0/96: it would match every IPv4 address.
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as const) internal.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 96], ["64:ff9b::", 96], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) internal.addSubnet(net, prefix, "ipv6");

export const isPublicAddress = (address: string) => !internal.check(address, isIPv6(address) ? "ipv6" : "ipv4");

/**
 * For requests to an address typed in by a user, which must never reach internal services.
 * The connection uses the same addresses that are checked here, so DNS cannot change in between.
 */
export const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new Error("address is not public"), "", 0);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0]!.address, addresses[0]!.family);
  });
};
