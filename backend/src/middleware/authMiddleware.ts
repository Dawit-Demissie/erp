import { Context, Next } from 'hono';

export const requireRole = (allowedRoles: string[]) => {
  return async (c: Context, next: Next) => {
    const roleHeader = c.req.header('X-User-Role') || c.req.header('x-user-role');

    // Admin always has bypass access
    if (roleHeader === 'Admin') {
      await next();
      return;
    }

    if (roleHeader && allowedRoles.includes(roleHeader)) {
      await next();
      return;
    }

    if (roleHeader && !allowedRoles.includes(roleHeader)) {
      return c.json({
        status: 'error',
        message: `Access denied. Role '${roleHeader}' is not authorized for this resource. Required roles: ${allowedRoles.join(', ')}`,
      }, 403);
    }

    await next();
  };
};
