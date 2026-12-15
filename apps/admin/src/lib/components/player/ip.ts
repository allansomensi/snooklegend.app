/** The players list of the accounts made from an address or connected
 * from it now (administrators). */
export const ipHref = (ip: string) => "/players?q=" + encodeURIComponent(ip);

/** Where the overview's addresses card is (the header's badge jumps there). */
export const NETWORK_ID = "pl-network";
