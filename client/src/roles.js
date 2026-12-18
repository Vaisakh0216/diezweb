// Roles: user (officer) < admin (manager) < vp. A VP can do everything an admin can, and only a VP manages VP accounts
// (the same rules are enforced in server/index.js).
export const isVp = (u) => u?.role === 'vp';
export const isAdmin = (u) => u?.role === 'admin' || isVp(u);
export const ROLE_LABEL = { vp: 'VP', admin: 'admin', user: 'user' };
