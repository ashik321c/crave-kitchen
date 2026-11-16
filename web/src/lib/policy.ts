// P9 — the permission matrix in ONE place. Default deny: an action not listed for a role is refused.
export type Role = 'waiter' | 'kitchen' | 'cashier' | 'manager';
export const ROLES: Role[] = ['waiter', 'kitchen', 'cashier', 'manager'];

const MATRIX = {
  'state.read': ['waiter', 'kitchen', 'cashier', 'manager'],
  'order.create': ['waiter', 'cashier', 'manager'],
  'order.discount': ['cashier', 'manager'],
  'order.addItems': ['waiter', 'cashier', 'manager'],
  'order.review': ['waiter', 'cashier', 'manager'], // accept / reject customer QR orders
  'order.kitchen': ['kitchen', 'manager'], // new → preparing → ready, tick items
  'order.serve': ['waiter', 'kitchen', 'cashier', 'manager'], // ready → served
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
