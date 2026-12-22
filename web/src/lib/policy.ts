// P9 — the permission matrix in ONE place. Default deny: an action not listed for a role is refused.
// Existing Owner/Admin accounts use the persistent manager key.
export const ROLES = ['worker', 'waiter', 'kitchen', 'cashier', 'manager'] as const;
export type Role = typeof ROLES[number];

const MATRIX = {
  'state.read': ['worker', 'waiter', 'kitchen', 'cashier', 'manager'],
  'order.create': ['worker', 'waiter', 'cashier', 'manager'],
  'order.discount': ['cashier', 'manager'],
  'order.addItems': ['worker', 'waiter', 'cashier', 'manager'],
  'order.review': ['worker', 'waiter', 'cashier', 'manager'], // accept / reject customer QR orders
  'order.kitchen': ['worker', 'kitchen', 'manager'], // new → preparing → ready, tick items
  'order.serve': ['worker', 'waiter', 'kitchen', 'cashier', 'manager'], // ready → served
  'order.settle': ['cashier', 'manager'],
  'order.cancel': ['manager'],
  'menu.avail': ['waiter', 'kitchen', 'cashier', 'manager'],
  'config.write': ['manager'],
  'staff.manage': ['manager'],
  'data.export': ['manager'],
  'data.erase': ['manager'],
  'audit.read': ['manager'],
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof MATRIX;

export function can(role: string, action: Action): boolean {
  return (MATRIX[action] as readonly string[]).includes(role);
}

export function permissionsFor(role: string): Action[] {
  return (Object.keys(MATRIX) as Action[]).filter((a) => can(role, a));
}
